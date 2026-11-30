import { appOrigin, getSession, handleOAuth, logout } from "./auth.js";
import { reconcileCopart, startCopart, webhookSecret } from "./apify.js";
import { approvedBudgetMicros } from "./budget.js";
import { active, belongs, dayDistance, hour, sources } from "../src/domain.js";
import { sendBudgetNotice } from "./notifications.js";
import { authorizedHttpSources, probeSource } from "./source-probe.js";
import { selectionContext, setExclusion } from "./selection.js";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}
const problem = (error, status) => json({ error }, status);
const now = () => new Date().toISOString();
const idOk = (id) =>
  typeof id === "string" && /^[A-Za-z0-9:_-]{1,80}$/.test(id);
const mail = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

async function limitedJson(request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    throw new Error("invalid_type");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing_body");
  let length = 0,
    text = "";
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 4096) {
        await reader.cancel();
        throw new Error("body_limit");
      }
      text += decoder.decode(value, { stream: true });
    }
    const body = JSON.parse(text + decoder.decode());
    if (!body || Array.isArray(body) || typeof body !== "object")
      throw new Error("invalid_body");
    return body;
  } finally {
    reader.releaseLock();
  }
}

async function catalog(db, user, context) {
  const admin = user.role === "admin";
  const fetchLots = db
    .prepare(
      `SELECT v.*, COALESCE(s.excluded,0) AS excluded,
    s.reason AS exclusion_reason,s.changed_at AS exclusion_at,u.name AS exclusion_actor,
    b.completed_at IS NOT NULL AND v.first_seen>b.completed_at AND n.user_id IS NULL AS unseen
    FROM vehicles v LEFT JOIN selection_exclusions s ON s.vehicle_id=v.id AND s.context_id=?
    LEFT JOIN source_baselines b ON b.source=v.source
    LEFT JOIN news_seen n ON n.vehicle_id=v.id AND n.user_id=?
    LEFT JOIN users u ON u.id=s.actor_id
    WHERE ?=1 OR (COALESCE(s.excluded,0)=0 AND (v.status='eligible' OR v.id IN (
      SELECT vehicle_id FROM favorites WHERE user_id=?
    ))) ORDER BY v.last_seen DESC`,
    )
    .bind(context, user.id, +admin, user.id);
  const [groups, lots, favorites, integrations, runs, budget, policy] =
    await Promise.all([
      db
        .prepare(
          `SELECT id,brand,model,year_min AS yearMin,year_max AS yearMax,include_next_year AS includeNextYear,
      image_url AS image,display_name AS displayName,enabled,sort_order AS sortOrder,sources
      FROM monitored_groups WHERE enabled=1 OR ?=1 ORDER BY sort_order,brand,model,year_min`,
        )
        .bind(+admin)
        .all(),
      fetchLots.all(),
      db
        .prepare(
          "SELECT vehicle_id FROM favorites WHERE user_id=? ORDER BY saved_at DESC",
        )
        .bind(user.id)
        .all(),
      admin
        ? db
            .prepare(
              "SELECT source,status,synced_at AS syncedAt,attempted_at AS attemptedAt,paused FROM integrations",
            )
            .all()
        : { results: [] },
      admin
        ? db
            .prepare(
              `SELECT id,source,state,started_at AS startedAt,results,coverage,issue,scope,spent_micros AS spent,
                import_offset AS imported,COALESCE(collection_max_items,expected_items) AS limitItems
               FROM sync_runs ORDER BY started_at DESC LIMIT 25`,
            )
            .all()
        : { results: [] },
      admin
        ? db
            .prepare(
              "SELECT used_micros AS used,included_micros AS included,observed_at AS observedAt FROM account_usage WHERE source='copart'",
            )
            .first()
        : null,
      admin
        ? db
            .prepare(
              "SELECT apify_budget_micros AS configured FROM collection_policy WHERE id=1",
            )
            .first()
        : null,
    ]);
  const categories = groups.results.map((group) => ({
    ...group,
    sources: JSON.parse(group.sources),
  }));
  return {
    session: { name: user.name, role: user.role, canExclude: Boolean(context) },
    groups: categories,
    favoriteIds: favorites.results.map((r) => r.vehicle_id),
    vehicles: lots.results.map((r) => {
      const record = JSON.parse(r.payload);
      const end = Date.parse(record.auctionEnd);
      const past = Number.isFinite(end)
        ? end <= Date.now()
        : dayDistance(r.auction_at) < 0;
      const disabled =
        record.brand &&
        record.model &&
        Number.isInteger(record.yearModel) &&
        !categories.some((group) =>
          belongs({ ...record, source: r.source }, group),
        );
      const vehicle = {
        ...record,
        id: r.id,
        source: r.source,
        externalId: r.external_id,
        status:
          r.status === "eligible"
            ? past
              ? "closed"
              : disabled
                ? "excluded"
                : "eligible"
            : r.status,
        auctionAt: r.auction_at,
        priceCents: r.price_cents,
        observedAt: r.price_observed_at,
        firstSeen: r.first_seen,
        discarded: r.excluded === 1,
        discardReason: r.exclusion_reason,
        excludedAt: r.excluded ? r.exclusion_at : null,
        excludedBy: r.excluded ? r.exclusion_actor : null,
      };
      return { ...vehicle, isNew: Boolean(r.unseen) && active(vehicle) };
    }),
    integrations: integrations.results,
    runs: runs.results.map((run) => ({ ...run, scope: JSON.parse(run.scope) })),
    budget,
    policy: policy && { ...policy, approved: approvedBudgetMicros },
  };
}

async function favorite(db, user, context, body) {
  if (!idOk(body.id) || typeof body.favorite !== "boolean")
    return problem("Favorito inválido.", 400);
  if (body.favorite) {
    const row = await db
      .prepare(
        `SELECT v.status,s.excluded FROM vehicles v LEFT JOIN selection_exclusions s
        ON s.vehicle_id=v.id AND s.context_id=? WHERE v.id=?`,
      )
      .bind(context, body.id)
      .first();
    if (
      !row ||
      row.excluded ||
      (user.role !== "admin" && row.status !== "eligible")
    )
      return problem("Veículo indisponível.", 404);
    await db
      .prepare(
        "INSERT INTO favorites VALUES (?,?,?) ON CONFLICT(user_id,vehicle_id) DO NOTHING",
      )
      .bind(user.id, body.id, now())
      .run();
  } else {
    await db
      .prepare("DELETE FROM favorites WHERE user_id=? AND vehicle_id=?")
      .bind(user.id, body.id)
      .run();
  }
  return json({
    message: body.favorite
      ? "Veículo favoritado."
      : "Veículo removido dos favoritos.",
  });
}

async function adminAction(path, env, user, body) {
  const db = env.DB,
    time = now();
  const audit = (action, subject) =>
    db
      .prepare(
        "INSERT INTO audit_log(actor_id,action,subject,created_at) VALUES (?,?,?,?)",
      )
      .bind(user.id, action, subject, time);
  if (path === "/api/admin/groups") {
    const brand = typeof body.brand === "string" && body.brand.trim(),
      model = typeof body.model === "string" && body.model.trim();
    const validYear = (year) =>
      Number.isInteger(year) && year >= 1900 && year <= 2100;
    if (
      !brand ||
      !model ||
      brand.length > 50 ||
      model.length > 50 ||
      !validYear(body.yearMin) ||
      (body.yearMax !== null &&
        (!validYear(body.yearMax) || body.yearMax < body.yearMin))
    )
      return problem("Verifique marca, modelo e anos da categoria.", 400);
    const id = body.id ?? crypto.randomUUID();
    const displayName = body.displayName ?? "";
    const image = body.image ?? "";
    const order = body.sortOrder ?? 0;
    const groupSources = body.sources ?? [];
    if (
      !idOk(id) ||
      typeof displayName !== "string" ||
      displayName.length > 80 ||
      typeof image !== "string" ||
      image.length > 1500 ||
      (image && !/^https:\/\/[^\s]+$|^\/assets\/[\w.-]+$/.test(image)) ||
      !Number.isInteger(order) ||
      order < 0 ||
      order > 9999 ||
      (body.enabled !== undefined && typeof body.enabled !== "boolean") ||
      !Array.isArray(groupSources) ||
      groupSources.length > Object.keys(sources).length ||
      groupSources.some((source) => !Object.hasOwn(sources, source))
    )
      return problem(
        "Revise o nome, a imagem, a ordem e as fontes da categoria.",
        400,
      );
    await db.batch([
      db
        .prepare(
          `INSERT INTO monitored_groups(id,brand,model,year_min,year_max,display_name,image_url,enabled,sort_order,sources,include_next_year)
          VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET brand=excluded.brand,model=excluded.model,
          year_min=excluded.year_min,year_max=excluded.year_max,display_name=excluded.display_name,
          image_url=excluded.image_url,enabled=excluded.enabled,sort_order=excluded.sort_order,
          sources=excluded.sources,include_next_year=excluded.include_next_year`,
        )
        .bind(
          id,
          brand,
          model,
          body.yearMin,
          body.yearMax,
          displayName.trim() || null,
          image || null,
          +(body.enabled ?? true),
          order,
          JSON.stringify([...new Set(groupSources)]),
          +(body.includeNextYear === true),
        ),
      audit(body.id ? "group_update" : "group_create", id),
    ]);
    return json({ message: "Categoria salva." }, body.id ? 200 : 201);
  }
  if (path === "/api/admin/users") {
    if (!mail(body.email) || typeof body.enabled !== "boolean")
      return problem("Informe um e-mail válido e o estado do acesso.", 400);
    const email = body.email.toLowerCase();
    if (email === env.BOOTSTRAP_ADMIN_EMAIL?.toLowerCase())
      return problem("O acesso do titular é configurado no ambiente.", 409);
    await db.batch([
      db
        .prepare(
          "INSERT INTO allowed_users VALUES (?,?) ON CONFLICT(email) DO UPDATE SET active=excluded.active",
        )
        .bind(email, +body.enabled),
      db
        .prepare("UPDATE users SET active=? WHERE email=? AND role='viewer'")
        .bind(+body.enabled, email),
      ...(!body.enabled
        ? [
            db
              .prepare(
                `DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email=? AND role='viewer')`,
              )
              .bind(email),
          ]
        : []),
      audit(body.enabled ? "user_allow" : "user_disable", email),
    ]);
    return json({ message: "Acesso atualizado." });
  }
  if (path === "/api/admin/budget") {
    if (
      !Number.isSafeInteger(body.amountMicros) ||
      body.amountMicros < 1 ||
      body.amountMicros > approvedBudgetMicros
    )
      return problem(
        "O limite atual precisa estar dentro dos US$ 5 da franquia gratuita.",
        400,
      );
    await db.batch([
      db
        .prepare(
          "UPDATE collection_policy SET apify_budget_micros=? WHERE id=1",
        )
        .bind(body.amountMicros),
      audit("budget_configure", String(body.amountMicros)),
    ]);
    return json({ message: "Limite operacional salvo." });
  }
  if (path === "/api/admin/discard") {
    if (
      !idOk(body.id) ||
      typeof body.discarded !== "boolean" ||
      typeof body.reason !== "string" ||
      body.reason.length > 300 ||
      (body.discarded && !body.reason.trim())
    )
      return problem("Informe o motivo do descarte.", 400);
    if (
      !(await db
        .prepare("SELECT 1 FROM vehicles WHERE id=?")
        .bind(body.id)
        .first())
    )
      return problem("Veículo indisponível.", 404);
    await setExclusion(
      db,
      "primary",
      user.id,
      body.id,
      body.discarded,
      body.reason.trim(),
      time,
    );
    return json({
      message: body.discarded ? "Veículo descartado." : "Veículo restaurado.",
    });
  }
  if (path === "/api/admin/diagnostics") {
    if (
      !authorizedHttpSources(env.HTTP_AUTHORIZED_SOURCES).includes(body.source)
    ) {
      return problem(
        "Diagnóstico depende de autorização e configuração da fonte.",
        409,
      );
    }
    const result = await probeSource(body.source);
    if (!result.body.ok)
      return problem(
        `O diagnóstico da fonte falhou (${result.body.upstreamStatus ?? "sem resposta HTTP"}).`,
        502,
      );
    return json({
      message: `Consulta diagnóstica concluída. ${result.body.candidatesOnPage} candidatos na página.`,
      diagnostic: result.body,
    });
  }
  if (path === "/api/admin/integrations/pause") {
    if (
      !["copart", "sodre"].includes(body.source) ||
      typeof body.paused !== "boolean"
    )
      return problem("Integração indisponível.", 400);
    await db.batch([
      db
        .prepare("UPDATE integrations SET paused=? WHERE source=?")
        .bind(+body.paused, body.source),
      audit(
        body.paused ? "integration_pause" : "integration_resume",
        body.source,
      ),
    ]);
    return json({
      message: body.paused
        ? "Integração pausada."
        : "Pausa administrativa removida.",
    });
  }
  if (path === "/api/admin/sync" || path === "/api/admin/sync/reconcile") {
    const result = path.endsWith("/reconcile")
      ? await reconcileCopart(env)
      : await startCopart(env, user.id);
    return json(result.body, result.status);
  }
  return problem("Endpoint indisponível.", 404);
}

async function handleApi(request, path, env) {
  if (!env.DB)
    return problem("O banco de dados está aguardando configuração.", 503);
  if (request.method !== "GET" && request.method !== "POST")
    return problem("Método não permitido.", 405);
  if (path === "/api/collect/apify" && request.method === "POST") {
    const secret = webhookSecret(env);
    const given = request.headers.get("authorization") || "";
    const expected = `Bearer ${secret}`;
    let difference = given.length ^ expected.length;
    for (let i = 0; i < expected.length; i++)
      difference |= (given.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
    if (!secret || difference)
      return problem("Notificação não autorizada.", 403);
    let body;
    try {
      body = await limitedJson(request);
    } catch {
      return problem("Notificação inválida.", 400);
    }
    if (
      typeof body.runId !== "string" ||
      !/^[A-Za-z0-9_-]{4,100}$/.test(body.runId)
    )
      return problem("Execução inválida.", 400);
    for (let page = 0; page < 4; page++) {
      const result = await reconcileCopart(env, body.runId);
      if (result.status === 200) return json(result.body);
      if (result.status !== 202) break;
    }
    return problem("Importação aguardando recuperação.", 503);
  }
  if (
    request.method === "POST" &&
    (!appOrigin(env) ||
      request.headers.get("origin") !== appOrigin(env) ||
      new URL(request.url).origin !== appOrigin(env))
  )
    return problem("Origem da solicitação inválida.", 403);
  const user = await getSession(request, env);
  if (!user) return problem("Entre para continuar.", 401);
  const context = selectionContext(user, env);
  if (path.startsWith("/api/admin/") && user.role !== "admin")
    return problem("Acesso administrativo necessário.", 403);
  if (request.method === "GET" && path === "/api/data") {
    const data = await catalog(env.DB, user, context);
    if (user.role === "admin")
      data.httpDiagnostics = authorizedHttpSources(env.HTTP_AUTHORIZED_SOURCES);
    return json(data);
  }
  if (request.method === "GET" && path === "/api/admin/exclusions") {
    const { results } = await env.DB.prepare(
      `SELECT a.id,a.action,a.subject AS vehicleId,
      a.created_at AS changedAt,u.name AS actor,v.external_id AS externalId,v.source,
      json_extract(v.payload,'$.title') AS title,json_extract(v.payload,'$.eventId') AS eventId,
      COALESCE(s.excluded,0) AS excluded FROM audit_log a JOIN vehicles v ON v.id=a.subject
      LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN selection_exclusions s
      ON s.vehicle_id=v.id AND s.context_id=a.context_id WHERE a.context_id='primary'
      AND a.action IN ('vehicle_discard','vehicle_restore') ORDER BY a.id DESC LIMIT 200`,
    ).all();
    return json({ history: results });
  }
  if (request.method === "GET" && path === "/api/admin/budget-alerts") {
    const { results } = await env.DB.prepare(
      `SELECT id,threshold,message,state,created_at AS createdAt
      FROM budget_alerts ORDER BY created_at DESC, threshold DESC LIMIT 10`,
    ).all();
    return json({ alerts: results });
  }
  if (request.method === "GET" && path.startsWith("/api/vehicles/")) {
    let id;
    try {
      id = decodeURIComponent(path.slice("/api/vehicles/".length));
    } catch {
      return problem("Veículo inválido.", 400);
    }
    if (!idOk(id)) return problem("Veículo inválido.", 400);
    const row = await env.DB.prepare(
      `SELECT v.status,s.excluded FROM vehicles v LEFT JOIN selection_exclusions s
        ON s.vehicle_id=v.id AND s.context_id=? WHERE v.id=?`,
    )
      .bind(context, id)
      .first();
    if (
      !row ||
      (user.role !== "admin" &&
        (row.excluded ||
          (row.status !== "eligible" &&
            !(await env.DB.prepare(
              "SELECT 1 FROM favorites WHERE user_id=? AND vehicle_id=?",
            )
              .bind(user.id, id)
              .first()))))
    ) {
      return problem("Veículo indisponível.", 404);
    }
    const { results } = await env.DB.prepare(
      `SELECT price_cents AS cents,observed_at AS observedAt FROM price_observations
      WHERE vehicle_id=? ORDER BY observed_at DESC LIMIT 60`,
    )
      .bind(id)
      .all();
    return json({ priceHistory: results });
  }
  if (request.method !== "POST") return problem("Endpoint indisponível.", 404);
  if (path === "/api/logout") return logout(request, env);
  let body;
  try {
    body = await limitedJson(request);
  } catch {
    return problem("O conteúdo da solicitação é inválido.", 400);
  }
  if (path === "/api/favorites") return favorite(env.DB, user, context, body);
  if (path === "/api/selection/exclude") {
    if (!context)
      return problem(
        "Seleção compartilhada indisponível para esta conta.",
        403,
      );
    if (!idOk(body.id)) return problem("Veículo inválido.", 400);
    const row = await env.DB.prepare(
      "SELECT status,auction_at,json_extract(payload,'$.auctionEnd') AS auction_end FROM vehicles WHERE id=?",
    )
      .bind(body.id)
      .first();
    if (
      !row ||
      !active({
        status: row.status,
        auctionAt: row.auction_at,
        auctionEnd: row.auction_end,
      })
    )
      return problem("O veículo não está na seleção ativa.", 404);
    await setExclusion(env.DB, context, user.id, body.id, true, null, now());
    return json({ message: "Veículo excluído da seleção compartilhada." });
  }
  if (path === "/api/news/seen") {
    if (!idOk(body.id)) return problem("Veículo inválido.", 400);
    await env.DB.prepare(
      `INSERT INTO news_seen(user_id,vehicle_id,seen_at)
      SELECT ?,v.id,? FROM vehicles v JOIN source_baselines b ON b.source=v.source
      LEFT JOIN selection_exclusions s ON s.vehicle_id=v.id AND s.context_id=?
      WHERE v.id=? AND v.status='eligible' AND v.first_seen>b.completed_at AND COALESCE(s.excluded,0)=0
      ON CONFLICT(user_id,vehicle_id) DO NOTHING`,
    )
      .bind(user.id, now(), context, body.id)
      .run();
    return json({ seen: true });
  }
  if (path.startsWith("/api/admin/")) return adminAction(path, env, user, body);
  return problem("Endpoint indisponível.", 404);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    try {
      if (path.startsWith("/api/")) return await handleApi(request, path, env);
      if (path.startsWith("/auth/"))
        return request.method === "GET"
          ? await handleOAuth(request, env)
          : problem("Método não permitido.", 405);
      return env.ASSETS
        ? env.ASSETS.fetch(request)
        : problem("Arquivos estáticos indisponíveis.", 503);
    } catch {
      return problem("Não foi possível concluir a solicitação.", 500);
    }
  },
  async scheduled(event, env) {
    if (
      !env.DB ||
      env.COPART_AUTHORIZED !== "true" ||
      env.APIFY_SCHEDULE_ENABLED !== "true" ||
      !webhookSecret(env)
    )
      return;
    if (
      event.cron === "0 10 * * *" &&
      hour(new Date(event.scheduledTime)) === "07:00"
    ) {
      await reconcileCopart(env);
      await startCopart(env, null, new Date(event.scheduledTime));
      await sendBudgetNotice(env);
    }
  },
};
