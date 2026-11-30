import { saoPauloDay } from "../src/domain.js";
import {
  approvedBudgetMicros,
  evaluateBudget,
  itemMicros,
  startMicros,
  usdMicros,
} from "./budget.js";
import { normalizeAuction } from "./normalize.js";
import { recordBudgetAlert } from "./notifications.js";

const version = "0.2.23";
const actor = "allanmxr~brazil-vehicle-auctions-scraper";
const origin = "https://api.apify.com/v2";
const pageSize = 10;
const allowedId = (value) =>
  typeof value === "string" && /^[A-Za-z0-9_-]{4,100}$/.test(value);

async function groupsFor(db) {
  const { results } = await db
    .prepare(
      `SELECT brand,model,year_min AS yearMin,year_max AS yearMax,
    include_next_year AS includeNextYear,sources FROM monitored_groups WHERE enabled=1`,
    )
    .all();
  return results.map((group) => ({
    ...group,
    sources: JSON.parse(group.sources),
  }));
}

export function webhookSecret(env) {
  const secret = env.APIFY_WEBHOOK_SECRET;
  return typeof secret === "string" && /^[A-Za-z0-9_-]{32,128}$/.test(secret)
    ? secret
    : null;
}

async function call(env, path, body) {
  const response = await fetch(origin + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: {
      authorization: `Bearer ${env.APIFY_API_TOKEN}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok)
    throw new Error("A API da Apify recusou ou não concluiu a solicitação.");
  if (Number(response.headers.get("Content-Length")) > 512_000)
    throw new Error("Resposta da Apify acima do limite da prova.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Resposta da Apify indisponível.");
  const decoder = new TextDecoder();
  let length = 0,
    json = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 512_000) {
        await reader.cancel();
        throw new Error("Resposta da Apify acima do limite.");
      }
      json += decoder.decode(value, { stream: true });
    }
    return JSON.parse(json + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

const blocked = (message) => ({ status: 409, body: { error: message } });
const enabled = (env) =>
  env.COPART_AUTHORIZED === "true" &&
  typeof env.APIFY_API_TOKEN === "string" &&
  env.APIFY_API_TOKEN.length > 10;

export async function startCopart(env, actorId, now = new Date()) {
  if (!enabled(env))
    return blocked(
      "Copart aguarda autorização, credenciais e confirmação da franquia.",
    );
  if (
    (
      await env.DB.prepare(
        "SELECT paused FROM integrations WHERE source='copart'",
      ).first()
    )?.paused
  ) {
    return blocked("A integração Copart está pausada.");
  }
  if (
    await env.DB.prepare(
      "SELECT id FROM sync_runs WHERE state IN ('reserving','running','importing','unknown') LIMIT 1",
    ).first()
  ) {
    return blocked("Há uma execução em andamento ou aguardando conferência.");
  }

  let limits;
  try {
    limits = (await call(env, "/users/me/limits")).data;
  } catch {
    return blocked("Não foi possível confirmar a franquia da conta Apify.");
  }
  const policy = await env.DB.prepare(
    "SELECT apify_budget_micros AS amount FROM collection_policy WHERE id=1",
  ).first();
  const confirmedFree = Number(env.APIFY_FREE_BUDGET_MICROS);
  const amount = Math.min(
    approvedBudgetMicros,
    confirmedFree,
    policy?.amount ?? 0,
  );
  const maxItems = env.APIFY_MAX_RESULTS ? Number(env.APIFY_MAX_RESULTS) : null;
  const cycle = limits?.monthlyUsageCycle;
  const start = Date.parse(cycle?.startAt),
    end = Date.parse(cycle?.endAt);
  const used = usdMicros(limits?.current?.monthlyUsageUsd);
  const accountLimit = usdMicros(limits?.limits?.maxMonthlyUsageUsd);
  if (
    !(start <= +now && +now < end) ||
    used === null ||
    accountLimit === null ||
    limits?.current?.activeActorJobCount !== 0 ||
    !(amount > 0 && amount <= accountLimit)
  ) {
    return blocked(
      "Ciclo, saldo ou concorrência da Apify aguardam conferência.",
    );
  }
  if (Number.isSafeInteger(amount) && amount > 0) {
    await env.DB.prepare(
      `INSERT INTO account_usage VALUES ('copart',?,?,?)
      ON CONFLICT(source) DO UPDATE SET used_micros=excluded.used_micros,
      included_micros=excluded.included_micros, observed_at=excluded.observed_at
      WHERE excluded.observed_at >= account_usage.observed_at`,
    )
      .bind(used, amount, now.toISOString())
      .run();
  }
  if (Number.isSafeInteger(amount) && amount > 0) {
    await recordBudgetAlert(
      env.DB,
      used,
      amount,
      startMicros + (maxItems || 1) * itemMicros,
      new Date(start).toISOString(),
      now.toISOString(),
    );
  }
  const previous = await env.DB.prepare(
    "SELECT started_at FROM sync_runs WHERE source='copart' ORDER BY started_at DESC LIMIT 1",
  ).first();
  const decision = evaluateBudget({
    amount,
    used,
    maxItems,
    remainingDays: Math.max(1, Math.ceil((end - +now) / 86400000)),
    lastRun: previous?.started_at,
    now: +now,
  });
  if (!decision.allowed) return blocked(decision.reason);
  const scope = ["copart"];
  if (
    decision.usage < 0.7 &&
    env.SODRE_AUTHORIZED === "true" &&
    !(
      await env.DB.prepare(
        "SELECT paused FROM integrations WHERE source='sodre'",
      ).first()
    )?.paused
  )
    scope.push("sodre");
  const groups = (await groupsFor(env.DB)).filter(
    (g) =>
      !g.sources.length || g.sources.some((source) => scope.includes(source)),
  );
  if (!groups.length)
    return blocked("Nenhum modelo ativo para as fontes da coleta.");

  const id = crypto.randomUUID(),
    clock = now.toISOString(),
    cutoff = new Date(
      +now - decision.intervalHours * 3600 * 1000,
    ).toISOString();
  try {
    const saved = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO sync_runs(id,source,state,started_at,budget_cycle,budget_micros,reserved_micros,expected_items,collection_max_items,scope)
        SELECT ?,'copart','reserving',?,?,?,?,?,?,?
        WHERE (SELECT paused FROM integrations WHERE source='copart')=0
        AND NOT EXISTS (SELECT 1 FROM sync_runs WHERE source='copart' AND started_at>?)`,
      ).bind(
        id,
        clock,
        new Date(start).toISOString(),
        amount,
        decision.cap,
        Math.min(20, decision.resultLimit),
        decision.resultLimit,
        JSON.stringify(scope),
        cutoff,
      ),
      env.DB.prepare(
        `INSERT INTO audit_log(actor_id,action,subject,created_at)
        SELECT ?,'apify_reserve',?,? WHERE EXISTS (SELECT 1 FROM sync_runs WHERE id=?)`,
      ).bind(actorId, id, clock, id),
      env.DB.prepare(
        `UPDATE integrations SET attempted_at=?,status='Coleta iniciada'
        WHERE source IN (SELECT value FROM json_each(?)) AND EXISTS (SELECT 1 FROM sync_runs WHERE id=?)`,
      ).bind(clock, JSON.stringify(scope), id),
    ]);
    if (!saved[0]?.meta?.changes)
      return blocked(
        "A integração foi pausada ou já tem uma execução neste intervalo.",
      );
  } catch {
    return blocked("Outra execução adquiriu a reserva de sincronização.");
  }

  try {
    const params = new URLSearchParams({
      build: version,
      maxTotalChargeUsd: (decision.cap / 1e6).toFixed(6),
      restartOnError: "false",
    });
    const secret = webhookSecret(env);
    if (secret && env.APP_ORIGIN)
      params.set(
        "webhooks",
        btoa(
          JSON.stringify([
            {
              eventTypes: [
                "ACTOR.RUN.SUCCEEDED",
                "ACTOR.RUN.FAILED",
                "ACTOR.RUN.TIMED_OUT",
                "ACTOR.RUN.ABORTED",
              ],
              requestUrl: new URL("/api/collect/apify", env.APP_ORIGIN).href,
              headersTemplate: JSON.stringify({
                authorization: `Bearer ${secret}`,
              }),
              payloadTemplate: '{"runId":{{eventData.actorRunId}}}',
            },
          ]),
        ),
      );
    const run = (
      await call(env, `/acts/${actor}/runs?${params}`, {
        sources: scope,
        brands: [...new Set(groups.map((g) => g.brand.toUpperCase()))],
        searchTerms: [
          ...new Set(groups.map((g) => `${g.brand} ${g.model}`.toLowerCase())),
        ],
        vehicleType: "car",
        maxItems: decision.resultLimit,
        includeLotDetails: true,
        includeFipe: false,
        damage: "all",
        auctionDateFrom: saoPauloDay(now),
      })
    ).data;
    if (!allowedId(run?.id))
      throw new Error("Execução sem identificador confirmado.");
    await env.DB.prepare(
      "UPDATE sync_runs SET state='running', external_run_id=? WHERE id=?",
    )
      .bind(run.id, id)
      .run();
    return {
      status: 202,
      body: { message: "Descoberta Copart iniciada com teto financeiro.", id },
    };
  } catch {
    await env.DB.prepare(
      "UPDATE sync_runs SET state='unknown',issue='start_unconfirmed' WHERE id=?",
    )
      .bind(id)
      .run();
    return blocked(
      "A inicialização da Apify precisa de conferência. A reserva foi mantida.",
    );
  }
}

export async function reconcileCopart(env, expectedRunId) {
  if (!enabled(env))
    return blocked("A integração está aguardando configuração.");
  const job = await env.DB.prepare(
    "SELECT * FROM sync_runs WHERE state IN ('reserving','running','importing','unknown') LIMIT 1",
  ).first();
  if (!job)
    return {
      status: 200,
      body: { message: "Nenhuma execução para verificar." },
    };
  if (
    expectedRunId &&
    job.external_run_id &&
    job.external_run_id !== expectedRunId
  )
    return {
      status: 200,
      body: { message: "Notificação de execução já encerrada." },
    };
  if (!allowedId(job.external_run_id))
    return blocked(
      "Confira a execução diretamente na Apify. A reserva continua ativa.",
    );
  let run;
  try {
    run = (await call(env, `/actor-runs/${job.external_run_id}`)).data;
  } catch {
    return blocked("A Apify ainda não confirmou o estado da execução.");
  }
  if (!run || run.id !== job.external_run_id)
    return blocked("A Apify não devolveu o estado da execução.");
  const now = new Date().toISOString();
  if (["FAILED", "TIMED-OUT", "ABORTED"].includes(run.status)) {
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE integrations SET status='Falha na última tentativa'
        WHERE source IN (SELECT value FROM json_each(?)) AND EXISTS
          (SELECT 1 FROM sync_runs WHERE id=? AND state IN ('running','importing'))`,
      ).bind(job.scope === "[]" ? '["copart"]' : job.scope, job.id),
      env.DB.prepare(
        `UPDATE sync_runs SET state='failed',finished_at=?,spent_micros=?,issue=?,coverage='failed'
        WHERE id=? AND state IN ('running','importing')`,
      ).bind(now, usdMicros(run.usageTotalUsd), run.status, job.id),
    ]);
    return {
      status: 200,
      body: { message: "A execução foi encerrada pela Apify sem sucesso." },
    };
  }
  if (run.status !== "SUCCEEDED")
    return {
      status: 202,
      body: { message: "A execução ainda está em andamento." },
    };
  if (!allowedId(run.defaultDatasetId))
    return blocked("O dataset da execução não foi confirmado.");
  const maxItems = job.collection_max_items ?? job.expected_items;
  const limit = Math.min(pageSize, maxItems - job.import_offset);
  if (limit < 1)
    return blocked("O limite da importação precisa de conferência.");
  let records;
  try {
    records = await call(
      env,
      `/datasets/${run.defaultDatasetId}/items?clean=true&limit=${limit}&offset=${job.import_offset}`,
    );
  } catch {
    return blocked(
      "Os resultados não puderam ser importados. Tente verificar novamente.",
    );
  }
  if (!Array.isArray(records) || records.length > limit)
    return blocked("A Apify retornou um formato de dataset não reconhecido.");

  const groups = await groupsFor(env.DB);
  const scope = job.scope === "[]" ? ["copart"] : JSON.parse(job.scope);
  const observedAt = Number.isFinite(Date.parse(run.finishedAt))
    ? new Date(run.finishedAt).toISOString()
    : now;
  const vehicles = [
    ...new Map(
      records
        .map((record) => normalizeAuction(record, groups, observedAt, scope))
        .filter(Boolean)
        .map((v) => [v.id, v]),
    ).values(),
  ];
  const offset = job.import_offset + records.length;
  const capped = offset >= maxItems;
  const done = records.length < limit || capped;
  const allowed =
    "EXISTS (SELECT 1 FROM sync_runs WHERE id=? AND import_offset=? AND state IN ('running','importing'))";
  const page = JSON.stringify(vehicles);
  const statements = [
    env.DB.prepare(
      `INSERT INTO vehicles(id,source,external_id,status,auction_at,price_cents,price_observed_at,first_seen,last_seen,payload)
      SELECT json_extract(value,'$.id'),json_extract(value,'$.source'),json_extract(value,'$.externalId'),
        json_extract(value,'$.status'),json_extract(value,'$.auctionAt'),json_extract(value,'$.priceCents'),
        CASE WHEN json_extract(value,'$.priceCents') IS NOT NULL THEN json_extract(value,'$.observedAt') END,?,?,value
      FROM json_each(?) WHERE ${allowed} ON CONFLICT(id) DO UPDATE SET
        status=excluded.status,auction_at=excluded.auction_at,
        price_cents=COALESCE(excluded.price_cents,vehicles.price_cents),
        price_observed_at=COALESCE(excluded.price_observed_at,vehicles.price_observed_at),
        last_seen=excluded.last_seen,payload=excluded.payload WHERE vehicles.last_seen<=excluded.last_seen`,
    ).bind(now, observedAt, page, job.id, job.import_offset),
    env.DB.prepare(
      `INSERT INTO vehicle_observations(vehicle_id,run_id,observed_at,payload)
      SELECT json_extract(value,'$.id'),?,?,value FROM json_each(?) WHERE ${allowed}
      ON CONFLICT(vehicle_id,run_id) DO NOTHING`,
    ).bind(job.id, observedAt, page, job.id, job.import_offset),
    env.DB.prepare(
      `INSERT INTO price_observations(vehicle_id,run_id,price_cents,observed_at)
      SELECT v.id,?,v.price_cents,v.price_observed_at FROM json_each(?) p
        JOIN vehicles v ON v.id=json_extract(p.value,'$.id')
      WHERE json_extract(p.value,'$.priceCents') IS NOT NULL AND v.last_seen=?
        AND NOT EXISTS (SELECT 1 FROM price_observations h WHERE h.vehicle_id=v.id AND h.price_cents=v.price_cents
          AND h.run_id=(SELECT run_id FROM price_observations WHERE vehicle_id=v.id ORDER BY observed_at DESC LIMIT 1))
        AND ${allowed} ON CONFLICT(vehicle_id,run_id) DO NOTHING`,
    ).bind(job.id, page, observedAt, job.id, job.import_offset),
  ];
  let coverage = capped ? "limit" : done ? "actor_dataset" : "importing";
  let issue = capped ? "result_limit" : null;
  if (done) {
    let sources;
    if (allowedId(run.defaultKeyValueStoreId)) {
      try {
        sources = (
          await call(
            env,
            `/key-value-stores/${run.defaultKeyValueStoreId}/records/RUN_SUMMARY`,
          )
        )?.sources;
      } catch {
        /* A importação continua separada da cobertura informada. */
      }
    }
    const statusFor = (source) =>
      Array.isArray(sources)
        ? sources.find((item) => (item?.source ?? item?.key) === source)?.status
        : sources?.[source]?.status;
    const failed = scope.filter((source) => statusFor(source) === "failed");
    if (failed.length) {
      if (!capped) coverage = "source_failed";
      issue = [issue, ...failed].filter(Boolean).join(",");
    }
    const observed = `EXISTS (SELECT 1 FROM vehicle_observations o JOIN vehicles v
      ON v.id=o.vehicle_id WHERE o.run_id=? AND v.source=?)`;
    for (const source of scope) {
      const sourceFailed = failed.includes(source);
      const sourceConfirmed = Number(statusFor(source) === "ok");
      const status = sourceFailed
        ? "Falha de fonte no Actor"
        : capped
          ? "Coleta parcial · limite de registros"
          : "Dataset processado";
      statements.push(
        env.DB.prepare(
          `UPDATE integrations SET
        synced_at=CASE WHEN ?=0 AND (?=1 OR ${observed}) THEN ? ELSE synced_at END,
        status=? WHERE source=? AND ${allowed}`,
        ).bind(
          +sourceFailed,
          sourceConfirmed,
          job.id,
          source,
          now,
          status,
          source,
          job.id,
          job.import_offset,
        ),
      );
      if (sourceFailed) continue;
      statements.push(
        env.DB.prepare(
          `INSERT INTO source_baselines SELECT ?,? WHERE (?=1 OR ${observed}) AND ${allowed}
        ON CONFLICT(source) DO NOTHING`,
        ).bind(
          source,
          now,
          sourceConfirmed,
          job.id,
          source,
          job.id,
          job.import_offset,
        ),
      );
    }
  }
  statements.push(
    env.DB.prepare(
      `UPDATE sync_runs SET state=?,import_offset=?,results=COALESCE(results,0)+?,finished_at=?,spent_micros=?,coverage=?,issue=?
      WHERE id=? AND import_offset=? AND state IN ('running','importing')`,
    ).bind(
      done ? "done" : "importing",
      offset,
      vehicles.length,
      done ? now : null,
      usdMicros(run.usageTotalUsd),
      coverage,
      issue,
      job.id,
      job.import_offset,
    ),
  );
  const result = await env.DB.batch(statements);
  const accepted = result.at(-1)?.meta?.changes > 0;
  return {
    status: done ? 200 : 202,
    body: {
      message: !accepted
        ? "A página já foi processada."
        : done
          ? capped
            ? "Importação parcial. O teto de resultados foi atingido."
            : coverage === "source_failed"
              ? "Dataset importado com falha em fonte."
              : "Importação do dataset concluída."
          : "Página importada. Verifique novamente para continuar.",
    },
  };
}
