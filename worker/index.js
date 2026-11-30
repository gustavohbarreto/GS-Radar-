import { appOrigin, getSession, handleOAuth, logout } from "./auth.js";
import { reconcileCopart, startCopart } from "./apify.js";
import { dayDistance, hour } from "../src/domain.js";
import { sendBudgetNotice } from "./notifications.js";
import { authorizedHttpSources, probeSource } from "./source-probe.js";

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

async function catalog(db, user) {
  const admin = user.role === "admin";
  const fetchLots = admin
    ? db.prepare("SELECT * FROM vehicles ORDER BY last_seen DESC LIMIT 300")
    : db
        .prepare(
          `SELECT * FROM vehicles WHERE discarded=0 AND (
      status='eligible' OR id IN (SELECT vehicle_id FROM favorites WHERE user_id=?)
    ) ORDER BY last_seen DESC LIMIT 300`,
        )
        .bind(user.id);
  const [groups, lots, favorites, integrations, runs, budget] =
    await Promise.all([
      db
        .prepare(
          `SELECT id,brand,model,year_min AS yearMin,year_max AS yearMax,include_next_year AS includeNextYear,image_url AS image
      FROM monitored_groups ORDER BY brand,model,year_min`,
        )
        .all(),
      fetchLots.all(),
      db
        .prepare(
          "SELECT vehicle_id FROM favorites WHERE user_id=? ORDER BY saved_at DESC LIMIT 300",
        )
        .bind(user.id)
        .all(),
      admin
        ? db
            .prepare(
              "SELECT source,status,synced_at AS syncedAt,paused FROM integrations",
            )
            .all()
        : { results: [] },
      admin
        ? db
            .prepare(
              "SELECT id,source,state,started_at AS startedAt,results FROM sync_runs ORDER BY started_at DESC LIMIT 25",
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
    ]);
  const recent = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  return {
    session: { name: user.name, role: user.role },
    groups: groups.results,
    favoriteIds: favorites.results.map((r) => r.vehicle_id),
    vehicles: lots.results.map((r) => {
      const record = JSON.parse(r.payload);
      const end = Date.parse(record.auctionEnd);
      const past = Number.isFinite(end)
        ? end <= Date.now()
        : dayDistance(r.auction_at) < 0;
      return {
        ...record,
        id: r.id,
        source: r.source,
        externalId: r.external_id,
        status: r.status === "eligible" && past ? "closed" : r.status,
        auctionAt: r.auction_at,
        priceCents: r.price_cents,
        observedAt: r.price_observed_at,
        discarded: r.discarded === 1,
        discardReason: r.discard_reason,
        isNew: r.first_seen >= recent,
      };
    }),
    integrations: integrations.results,
    runs: runs.results,
    budget,
  };
}

async function favorite(db, user, body) {
  if (!idOk(body.id) || typeof body.favorite !== "boolean")
    return problem("Favorito inválido.", 400);
  if (body.favorite) {
    const row = await db
      .prepare("SELECT status,discarded FROM vehicles WHERE id=?")
      .bind(body.id)
      .first();
    if (
      !row ||
      row.discarded ||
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
    const id = crypto.randomUUID();
    await db.batch([
      db
        .prepare(
          "INSERT INTO monitored_groups(id,brand,model,year_min,year_max) VALUES (?,?,?,?,?)",
        )
        .bind(id, brand, model, body.yearMin, body.yearMax),
      audit("group_create", id),
    ]);
    return json({ message: "Categoria cadastrada." }, 201);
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
    await db.batch([
      db
        .prepare("UPDATE vehicles SET discarded=?,discard_reason=? WHERE id=?")
        .bind(
          +body.discarded,
          body.discarded ? body.reason.trim() : null,
          body.id,
        ),
      audit(body.discarded ? "vehicle_discard" : "vehicle_restore", body.id),
    ]);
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
    if (body.source !== "copart" || typeof body.paused !== "boolean")
      return problem("Integração indisponível.", 400);
    await db.batch([
      db
        .prepare("UPDATE integrations SET paused=? WHERE source='copart'")
        .bind(+body.paused),
      audit(body.paused ? "integration_pause" : "integration_resume", "copart"),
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
  if (
    request.method === "POST" &&
    (!appOrigin(env) ||
      request.headers.get("origin") !== appOrigin(env) ||
      new URL(request.url).origin !== appOrigin(env))
  )
    return problem("Origem da solicitação inválida.", 403);
  const user = await getSession(request, env);
  if (!user) return problem("Entre para continuar.", 401);
  if (path.startsWith("/api/admin/") && user.role !== "admin")
    return problem("Acesso administrativo necessário.", 403);
  if (request.method === "GET" && path === "/api/data") {
    const data = await catalog(env.DB, user);
    if (user.role === "admin")
      data.httpDiagnostics = authorizedHttpSources(env.HTTP_AUTHORIZED_SOURCES);
    return json(data);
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
      "SELECT status,discarded FROM vehicles WHERE id=?",
    )
      .bind(id)
      .first();
    if (
      !row ||
      (user.role !== "admin" &&
        (row.discarded ||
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
  if (path === "/api/favorites") return favorite(env.DB, user, body);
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
      env.APIFY_SCHEDULE_ENABLED !== "true"
    )
      return;
    if (
      event.cron === "0 10 * * *" &&
      hour(new Date(event.scheduledTime)) === "07:00"
    ) {
      await startCopart(env, null, new Date(event.scheduledTime));
    } else if (event.cron === "*/15 * * * *") {
      await reconcileCopart(env);
      await sendBudgetNotice(env);
    }
  },
};
