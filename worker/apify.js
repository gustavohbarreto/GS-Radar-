import { saoPauloDay } from "../src/domain.js";
import {
  evaluateBudget,
  itemMicros,
  startMicros,
  usdMicros,
} from "./budget.js";
import { normalizeCopart } from "./normalize.js";
import { recordBudgetAlert } from "./notifications.js";

const version = "0.2.23";
const actor = "allanmxr~brazil-vehicle-auctions-scraper";
const origin = "https://api.apify.com/v2";
const pageSize = 10;
const allowedId = (value) =>
  typeof value === "string" && /^[A-Za-z0-9_-]{4,100}$/.test(value);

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
  const amount = Number(env.APIFY_FREE_BUDGET_MICROS);
  const maxItems = Number(env.APIFY_MAX_RESULTS || 5);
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
    amount > accountLimit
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
  if (
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    Number.isSafeInteger(maxItems) &&
    maxItems >= 1 &&
    maxItems <= 20
  ) {
    await recordBudgetAlert(
      env.DB,
      used,
      amount,
      startMicros + maxItems * itemMicros,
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
    lastRun: previous?.started_at,
    now: +now,
  });
  if (!decision.allowed) return blocked(decision.reason);

  const id = crypto.randomUUID(),
    clock = now.toISOString(),
    cutoff = new Date(
      +now - decision.intervalHours * 3600 * 1000,
    ).toISOString();
  try {
    const saved = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO sync_runs(id,source,state,started_at,budget_cycle,budget_micros,reserved_micros,expected_items)
        SELECT ?,'copart','reserving',?,?,?,?,?
        WHERE (SELECT paused FROM integrations WHERE source='copart')=0
        AND NOT EXISTS (SELECT 1 FROM sync_runs WHERE source='copart' AND started_at>?)`,
      ).bind(
        id,
        clock,
        new Date(start).toISOString(),
        amount,
        decision.cap,
        maxItems,
        cutoff,
      ),
      env.DB.prepare(
        `INSERT INTO audit_log(actor_id,action,subject,created_at)
        SELECT ?,'apify_reserve',?,? WHERE EXISTS (SELECT 1 FROM sync_runs WHERE id=?)`,
      ).bind(actorId, id, clock, id),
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
    const run = (
      await call(env, `/acts/${actor}/runs?${params}`, {
        sources: ["copart"],
        brands: ["HONDA"],
        searchTerms: ["honda fit"],
        vehicleType: "car",
        maxItems,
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

export async function reconcileCopart(env) {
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
    await env.DB.prepare(
      "UPDATE sync_runs SET state='failed', finished_at=?, spent_micros=?, issue=? WHERE id=? AND state IN ('running','importing')",
    )
      .bind(now, usdMicros(run.usageTotalUsd), run.status, job.id)
      .run();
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
  const limit = Math.min(pageSize, job.expected_items - job.import_offset);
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

  const { results: groups } = await env.DB.prepare(
    `SELECT brand,model,year_min AS yearMin,year_max AS yearMax,include_next_year AS includeNextYear FROM monitored_groups`,
  ).all();
  const observedAt = Number.isFinite(Date.parse(run.finishedAt))
    ? new Date(run.finishedAt).toISOString()
    : now;
  const vehicles = [
    ...new Map(
      records
        .map((record) => normalizeCopart(record, groups, observedAt))
        .filter(Boolean)
        .map((v) => [v.id, v]),
    ).values(),
  ];
  const offset = job.import_offset + records.length;
  const done = records.length < limit || offset >= job.expected_items;
  const statements = [];
  for (const vehicle of vehicles) {
    const {
      status,
      auctionAt,
      priceCents,
      id,
      source,
      externalId,
      observedAt: timestamp,
    } = vehicle;
    statements.push(
      env.DB.prepare(
        `INSERT INTO vehicles(id,source,external_id,status,auction_at,price_cents,price_observed_at,first_seen,last_seen,payload)
      SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS (
        SELECT 1 FROM sync_runs WHERE id=? AND import_offset=? AND state IN ('running','importing')
      ) ON CONFLICT(id) DO UPDATE SET
      status=excluded.status,auction_at=excluded.auction_at,
      price_cents=COALESCE(excluded.price_cents,vehicles.price_cents),
      price_observed_at=COALESCE(excluded.price_observed_at,vehicles.price_observed_at),
      last_seen=excluded.last_seen,payload=excluded.payload
      WHERE vehicles.last_seen <= excluded.last_seen`,
      ).bind(
        id,
        source,
        externalId,
        status,
        auctionAt,
        priceCents,
        priceCents === null ? null : timestamp,
        now,
        observedAt,
        JSON.stringify(vehicle),
        job.id,
        job.import_offset,
      ),
    );
    statements.push(
      env.DB.prepare(
        `INSERT INTO vehicle_observations(vehicle_id,run_id,observed_at,payload)
      SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM sync_runs WHERE id=? AND import_offset=? AND state IN ('running','importing'))
      ON CONFLICT(vehicle_id,run_id) DO NOTHING`,
      ).bind(
        id,
        job.id,
        observedAt,
        JSON.stringify(vehicle),
        job.id,
        job.import_offset,
      ),
    );
    if (priceCents !== null)
      statements.push(
        env.DB.prepare(
          `INSERT INTO price_observations(vehicle_id,run_id,price_cents,observed_at)
      SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM sync_runs WHERE id=? AND import_offset=? AND state IN ('running','importing'))
      ON CONFLICT(vehicle_id,run_id) DO NOTHING`,
        ).bind(id, job.id, priceCents, timestamp, job.id, job.import_offset),
      );
  }
  if (done)
    statements.push(
      env.DB.prepare(
        `UPDATE integrations SET synced_at=?,status='Última coleta concluída'
    WHERE source='copart' AND EXISTS (SELECT 1 FROM sync_runs WHERE id=? AND import_offset=? AND state IN ('running','importing'))`,
      ).bind(now, job.id, job.import_offset),
    );
  statements.push(
    env.DB.prepare(
      `UPDATE sync_runs SET state=?,import_offset=?,results=COALESCE(results,0)+?,finished_at=?,spent_micros=?
    WHERE id=? AND import_offset=? AND state IN ('running','importing')`,
    ).bind(
      done ? "done" : "importing",
      offset,
      vehicles.length,
      done ? now : null,
      usdMicros(run.usageTotalUsd),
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
          ? "Importação concluída."
          : "Página importada. Verifique novamente para continuar.",
    },
  };
}
