import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import worker from "../worker/index.js";

function database() {
  const sql = new DatabaseSync(":memory:");
  for (const migration of ["0001_core.sql", "0002_round02.sql"])
    sql.exec(
      readFileSync(
        new URL(`../migrations/${migration}`, import.meta.url),
        "utf8",
      ),
    );
  function prepare(query, args = []) {
    const statement = sql.prepare(query);
    return {
      bind: (...bound) => prepare(query, bound),
      first: async () => statement.get(...args) ?? null,
      all: async () => ({ results: statement.all(...args) }),
      execute: () => ({
        meta: { changes: Number(statement.run(...args).changes) },
      }),
      run: async () => ({
        meta: { changes: Number(statement.run(...args).changes) },
      }),
    };
  }
  return {
    sql,
    prepare,
    async batch(statements) {
      sql.exec("BEGIN");
      try {
        const results = statements.map((s) => s.execute());
        sql.exec("COMMIT");
        return results;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

const app = "https://radar.example.test";
const session = {
  admin: "a".repeat(43),
  viewer: "b".repeat(43),
  other: "c".repeat(43),
};
function request(path, role, body, origin = app) {
  return new Request(app + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(role ? { cookie: `__Host-gs-session=${session[role]}` } : {}),
      ...(body === undefined
        ? {}
        : { "content-type": "application/json", origin }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
function fixture() {
  const DB = database();
  for (const [id, token] of Object.entries(session)) {
    DB.sql
      .prepare("INSERT INTO users VALUES (?,?,?,?,1,?)")
      .run(
        id,
        `${id}@example.test`,
        id,
        id === "admin" ? "admin" : "viewer",
        "2026-01-01",
      );
    DB.sql
      .prepare("INSERT INTO sessions VALUES (?,?,?)")
      .run(
        createHash("sha256").update(token).digest("base64url"),
        id,
        "2099-01-01",
      );
  }
  const stamp = new Date(Date.now() + 86400000).toISOString();
  DB.sql
    .prepare(
      `INSERT INTO vehicles(id,source,external_id,status,auction_at,price_cents,first_seen,last_seen,payload)
    VALUES ('copart:1','copart','1','eligible',?,2500,?,?,?)`,
    )
    .run(
      stamp,
      stamp,
      stamp,
      '{"title":"Honda Fit","brand":"Honda","model":"Fit"}',
    );
  return {
    DB,
    APP_ORIGIN: app,
    BOOTSTRAP_ADMIN_EMAIL: "admin@example.test",
    SHARED_MEMBER_EMAIL: "viewer@example.test",
  };
}

test("API distingue visitante, usuário e administrador", async () => {
  const env = fixture();
  assert.equal((await worker.fetch(request("/api/data"), env)).status, 401);
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "viewer", {}), env)).status,
    403,
  );
  const viewer = await (
    await worker.fetch(request("/api/data", "viewer"), env)
  ).json();
  assert.equal(viewer.session.role, "viewer");
  assert.equal(viewer.integrations.length, 0);
  const admin = await (
    await worker.fetch(request("/api/data", "admin"), env)
  ).json();
  assert.equal(admin.integrations.length, 16);
  assert.equal(admin.groups.length, 2);
});

test("favoritos são idempotentes e isolados por sessão", async () => {
  const env = fixture();
  for (let i = 0; i < 2; i++)
    assert.equal(
      (
        await worker.fetch(
          request("/api/favorites", "viewer", {
            id: "copart:1",
            favorite: true,
          }),
          env,
        )
      ).status,
      200,
    );
  assert.deepEqual(
    (await (await worker.fetch(request("/api/data", "viewer"), env)).json())
      .favoriteIds,
    ["copart:1"],
  );
  assert.deepEqual(
    (await (await worker.fetch(request("/api/data", "other"), env)).json())
      .favoriteIds,
    [],
  );
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM favorites").get().n,
    1,
  );
  assert.equal(
    (
      await worker.fetch(
        request(
          "/api/favorites",
          "viewer",
          { id: "copart:1", favorite: false },
          "https://other.test",
        ),
        env,
      )
    ).status,
    403,
  );
});

test("alteração administrativa exige motivo e preserva o veículo", async () => {
  const env = fixture();
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/discard", "admin", {
          id: "copart:1",
          discarded: true,
          reason: "",
        }),
        env,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/discard", "admin", {
          id: "copart:1",
          discarded: true,
          reason: "Verificado",
        }),
        env,
      )
    ).status,
    200,
  );
  assert.equal(
    (await (await worker.fetch(request("/api/data", "viewer"), env)).json())
      .vehicles.length,
    0,
  );
  assert.equal(
    (await (await worker.fetch(request("/api/data", "admin"), env)).json())
      .vehicles[0].discarded,
    true,
  );
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/discard", "admin", {
          id: "copart:1",
          discarded: false,
          reason: "",
        }),
        env,
      )
    ).status,
    200,
  );
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM audit_log").get().n,
    2,
  );
});

test("prova de execução Apify respeita configuração, custo, atualização e deduplicação", async (t) => {
  const env = fixture();
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
    409,
  );
  Object.assign(env, {
    COPART_AUTHORIZED: "true",
    APIFY_API_TOKEN: "credencial-de-teste",
    APIFY_FREE_BUDGET_MICROS: "5000000",
    APIFY_MAX_RESULTS: "1",
  });
  let starts = 0;
  const asJson = (body) => Response.json(body);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const path = new URL(url);
    if (path.pathname.endsWith("/limits"))
      return asJson({
        data: {
          monthlyUsageCycle: { startAt: "2025-01-01", endAt: "2099-01-01" },
          current: { monthlyUsageUsd: 0.2, activeActorJobCount: 0 },
          limits: { maxMonthlyUsageUsd: 5 },
        },
      });
    if (path.pathname.endsWith("/runs") && options.method === "POST") {
      starts++;
      assert.equal(path.searchParams.get("build"), "0.2.23");
      assert.equal(path.searchParams.get("maxTotalChargeUsd"), "0.003200");
      const input = JSON.parse(options.body);
      assert.deepEqual(input.sources, ["copart"]);
      assert.deepEqual(input.brands, ["HONDA"]);
      assert.deepEqual(input.searchTerms, ["honda fit"]);
      assert.equal(input.maxItems, 1);
      assert.equal(input.includeLotDetails, true);
      return asJson({ data: { id: "testRun01" } });
    }
    if (path.pathname.endsWith("/testRun01"))
      return asJson({
        data: {
          id: "testRun01",
          status: "SUCCEEDED",
          defaultDatasetId: "dataset01",
          usageTotalUsd: 0.0032,
        },
      });
    if (path.pathname.endsWith("/items"))
      return asJson([
        {
          source: "copart",
          lotId: "2",
          brand: "HONDA",
          model: "FIT",
          yearModel: 2009,
          damageSeverity: "medium",
          auctionEventId: "copart-exemplo",
          auctionStart: "2030-11-30T12:00:00-03:00",
          url: "https://www.copart.com.br/lot/2",
          imageUrls: ["https://images.example.test/copart/2.jpg"],
          currentBid: 12500,
        },
      ]);
    throw new Error("Fetch imprevisto");
  });
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
    202,
  );
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
    409,
  );
  assert.equal(
    (await worker.fetch(request("/api/admin/sync/reconcile", "admin", {}), env))
      .status,
    200,
  );
  assert.equal(
    (await worker.fetch(request("/api/admin/sync/reconcile", "admin", {}), env))
      .status,
    200,
  );
  assert.equal(starts, 1);
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM price_observations").get().n,
    1,
  );
  assert.equal(
    env.DB.sql.prepare("SELECT status FROM vehicles WHERE id='copart:2'").get()
      .status,
    "eligible",
  );
  const catalog = await (
    await worker.fetch(request("/api/data", "viewer"), env)
  ).json();
  const lot = catalog.vehicles.find(({ id }) => id === "copart:2");
  assert.equal(lot.url, "https://www.copart.com.br/lot/2");
  assert.equal(lot.eventId, "copart-exemplo");
  assert.deepEqual(lot.images, ["https://images.example.test/copart/2.jpg"]);
  const detail = await (
    await worker.fetch(request("/api/vehicles/copart%3A2", "viewer"), env)
  ).json();
  assert.equal(detail.priceHistory[0].cents, 1_250_000);
});

test("início OAuth usa state, PKCE, nonce e cookie de sessão transitório", async () => {
  const env = fixture();
  Object.assign(env, {
    GOOGLE_CLIENT_ID: "test-client.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "test-only",
  });
  const start = await worker.fetch(request("/auth/google"), env);
  assert.equal(start.status, 303);
  const target = new URL(start.headers.get("location"));
  assert.equal(target.origin, "https://accounts.google.com");
  assert.equal(target.searchParams.get("code_challenge_method"), "S256");
  assert.equal(
    target.searchParams.get("redirect_uri"),
    app + "/auth/google/callback",
  );
  const cookie = start.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(cookie.includes(target.searchParams.get("state")));
  const denied = await worker.fetch(
    request("/auth/google/callback?state=malformed&code=demo"),
    env,
  );
  assert.equal(denied.headers.get("location"), "/?acesso=1");
});

test("pausa e revogação bloqueiam os fluxos correspondentes", async () => {
  const env = fixture();
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/integrations/pause", "admin", {
          source: "copart",
          paused: true,
        }),
        env,
      )
    ).status,
    200,
  );
  Object.assign(env, {
    COPART_AUTHORIZED: "true",
    APIFY_API_TOKEN: "credencial-de-teste",
  });
  const paused = await (
    await worker.fetch(request("/api/admin/sync", "admin", {}), env)
  ).json();
  assert.match(paused.error, /pausada/);
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/users", "admin", {
          email: "viewer@example.test",
          enabled: false,
        }),
        env,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/users", "admin", {
          email: "viewer@example.test",
          enabled: true,
        }),
        env,
      )
    ).status,
    200,
  );
  assert.equal(
    (await worker.fetch(request("/api/data", "viewer"), env)).status,
    401,
  );
});

test("erro ambíguo no início mantém a reserva e impede nova cobrança", async (t) => {
  const env = fixture();
  Object.assign(env, {
    COPART_AUTHORIZED: "true",
    APIFY_API_TOKEN: "credencial-de-teste",
    APIFY_FREE_BUDGET_MICROS: "5000000",
    APIFY_MAX_RESULTS: "1",
  });
  let starts = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (options.method === "POST") {
      starts++;
      throw new Error("Timeout");
    }
    assert.ok(url.endsWith("/limits"));
    return Response.json({
      data: {
        monthlyUsageCycle: { startAt: "2025-01-01", endAt: "2099-01-01" },
        current: { monthlyUsageUsd: 0, activeActorJobCount: 0 },
        limits: { maxMonthlyUsageUsd: 5 },
      },
    });
  });
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
    409,
  );
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
    409,
  );
  assert.equal(starts, 1);
  assert.equal(
    env.DB.sql.prepare("SELECT state FROM sync_runs").get().state,
    "unknown",
  );
});

test("falha confirmada do Actor mantém o intervalo também na coleta manual", async (t) => {
  const env = fixture();
  Object.assign(env, {
    COPART_AUTHORIZED: "true",
    APIFY_API_TOKEN: "credencial-de-teste",
    APIFY_FREE_BUDGET_MICROS: "5000000",
  });
  const started = new Date().toISOString();
  env.DB.sql
    .prepare(
      `INSERT INTO sync_runs(id,source,state,started_at,budget_cycle,budget_micros,reserved_micros,expected_items,spent_micros)
     VALUES ('failed-run','copart','failed',?,'test-cycle',5000000,3200,1,3200)`,
    )
    .run(started);

  let starts = 0;
  t.mock.method(globalThis, "fetch", async (url, { method }) => {
    if (method === "POST") {
      starts++;
      return Response.json({ data: { id: "testRun02" } });
    }
    assert.ok(url.endsWith("/limits"));
    return Response.json({
      data: {
        monthlyUsageCycle: { startAt: "2025-01-01", endAt: "2099-01-01" },
        current: { monthlyUsageUsd: 2.7, activeActorJobCount: 0 },
        limits: { maxMonthlyUsageUsd: 5 },
      },
    });
  });

  const response = await worker.fetch(
    request("/api/admin/sync", "admin", {}),
    env,
  );
  assert.equal(response.status, 409);
  assert.match((await response.json()).error, /intervalo de 24 h/);
  assert.equal(starts, 0);

  const priorDay = new Date(
    Date.parse(started) - 25 * 3600 * 1000,
  ).toISOString();
  env.DB.sql
    .prepare("UPDATE sync_runs SET started_at=? WHERE id='failed-run'")
    .run(priorDay);
  assert.equal(
    (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
    202,
  );
  assert.equal(starts, 1);
});

test("execução bloqueia antes de 80%, registra alerta único e nunca inicia o Actor", async (t) => {
  const env = fixture();
  Object.assign(env, {
    COPART_AUTHORIZED: "true",
    APIFY_API_TOKEN: "credencial-de-teste",
    APIFY_FREE_BUDGET_MICROS: "5000000",
    APIFY_MAX_RESULTS: "5",
  });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.method, "GET");
    assert.ok(url.endsWith("/limits"));
    return Response.json({
      data: {
        monthlyUsageCycle: { startAt: "2025-01-01", endAt: "2099-01-01" },
        current: { monthlyUsageUsd: 3.99, activeActorJobCount: 0 },
        limits: { maxMonthlyUsageUsd: 5 },
      },
    });
  });
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await worker.fetch(request("/api/admin/sync", "admin", {}), env)).status,
      409,
    );
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM sync_runs").get().n,
    0,
  );
  assert.equal(
    env.DB.sql
      .prepare("SELECT COUNT(*) AS n FROM budget_alerts WHERE state='queued'")
      .get().n,
    1,
  );
  const admin = await (
    await worker.fetch(request("/api/admin/budget-alerts", "admin"), env)
  ).json();
  assert.equal(admin.alerts[0].threshold, 80);
});

test("diagnóstico HTTP exige autorização por fonte e não altera o catálogo", async (t) => {
  const env = fixture();
  const route = "/api/admin/diagnostics";
  assert.equal(
    (await worker.fetch(request(route, "admin", { source: "superbid" }), env))
      .status,
    409,
  );
  env.HTTP_AUTHORIZED_SOURCES = "superbid, loop";
  assert.equal(
    (await worker.fetch(request(route, "admin", { source: "loop" }), env))
      .status,
    409,
  );
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(new URL(url).hostname, "offer-query.superbid.net");
    return Response.json({
      total: 1,
      offers: [{ id: 12345, product: { shortDesc: "Honda Fit" } }],
    });
  });
  const response = await worker.fetch(
    request(route, "admin", { source: "superbid" }),
    env,
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).diagnostic.candidatesOnPage, 1);
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM vehicles").get().n,
    1,
  );
});

test("descarte compartilhado é auditado, idempotente e restaurável sem compartilhar favoritos", async () => {
  const env = fixture();
  const get = async (role) =>
    await (await worker.fetch(request("/api/data", role), env)).json();
  const exclude = (role) =>
    worker.fetch(
      request("/api/selection/exclude", role, {
        id: "copart:1",
        actorId: "admin",
      }),
      env,
    );
  await worker.fetch(
    request("/api/favorites", "viewer", { id: "copart:1", favorite: true }),
    env,
  );
  assert.equal((await exclude("other")).status, 403);
  assert.equal((await exclude("viewer")).status, 200);
  assert.equal((await exclude("viewer")).status, 200);
  assert.equal((await get("viewer")).vehicles.length, 0);
  assert.equal((await get("admin")).vehicles[0].discarded, true);
  assert.equal((await get("admin")).vehicles[0].excludedBy, "viewer");
  assert.equal((await get("other")).vehicles.length, 1);
  assert.equal(
    (
      await worker.fetch(
        request("/api/admin/discard", "viewer", {
          id: "copart:1",
          discarded: false,
          reason: "",
        }),
        env,
      )
    ).status,
    403,
  );
  const restore = () =>
    worker.fetch(
      request("/api/admin/discard", "admin", {
        id: "copart:1",
        discarded: false,
        reason: "",
      }),
      env,
    );
  assert.equal((await restore()).status, 200);
  assert.equal((await get("viewer")).vehicles.length, 1);
  assert.deepEqual((await get("viewer")).favoriteIds, ["copart:1"]);
  assert.deepEqual((await get("admin")).favoriteIds, []);
  assert.equal((await exclude("admin")).status, 200);
  assert.equal((await get("viewer")).vehicles.length, 0);
  assert.equal((await restore()).status, 200);
  const { history } = await (
    await worker.fetch(request("/api/admin/exclusions", "admin"), env)
  ).json();
  assert.deepEqual(
    history.map((event) => [event.action, event.actor]),
    [
      ["vehicle_restore", "admin"],
      ["vehicle_discard", "admin"],
      ["vehicle_restore", "admin"],
      ["vehicle_discard", "viewer"],
    ],
  );
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM vehicles").get().n,
    1,
  );
});

test("base inicial silenciosa e leitura de novidades independente por conta", async () => {
  const env = fixture();
  const first = () =>
    env.DB.sql
      .prepare("SELECT first_seen FROM vehicles WHERE id='copart:1'")
      .get().first_seen;
  const fresh = async (role) =>
    (await (await worker.fetch(request("/api/data", role), env)).json())
      .vehicles[0].isNew;
  assert.equal(await fresh("viewer"), false);
  env.DB.sql
    .prepare("INSERT INTO source_baselines VALUES ('copart',?)")
    .run(first());
  assert.equal(await fresh("viewer"), false);
  env.DB.sql
    .prepare("UPDATE source_baselines SET completed_at=?")
    .run("2020-01-01");
  assert.equal(await fresh("viewer"), true);
  assert.equal(
    (
      await worker.fetch(
        request("/api/news/seen", "viewer", { id: "copart:1" }),
        env,
      )
    ).status,
    200,
  );
  assert.equal(await fresh("viewer"), false);
  assert.equal(await fresh("admin"), true);
  env.DB.sql.prepare("UPDATE vehicles SET price_cents=price_cents+500").run();
  assert.equal(await fresh("viewer"), false);
});

test("política rejeita orçamento pago e callback sem autenticação", async () => {
  const env = fixture();
  const budget = (amountMicros) =>
    worker.fetch(request("/api/admin/budget", "admin", { amountMicros }), env);
  assert.equal((await budget(20_000_000)).status, 400);
  assert.equal((await budget(10_000_000)).status, 400);
  assert.equal((await budget(5_000_000)).status, 200);
  assert.equal(
    (
      await worker.fetch(
        request("/api/collect/apify", "admin", { runId: "test123" }),
        env,
      )
    ).status,
    403,
  );
});

test("coleta diária e callback recuperam a página pendente sem nova execução", async (t) => {
  const env = Object.assign(fixture(), {
    COPART_AUTHORIZED: "true",
    SODRE_AUTHORIZED: "true",
    APIFY_API_TOKEN: "credencial-ficticia",
    APIFY_FREE_BUDGET_MICROS: "5000000",
    APIFY_MAX_RESULTS: "21",
    APIFY_SCHEDULE_ENABLED: "true",
    APIFY_WEBHOOK_SECRET: "s".repeat(40),
  });
  assert.equal(
    (
      await worker.fetch(
        request("/api/selection/exclude", "viewer", { id: "copart:1" }),
        env,
      )
    ).status,
    200,
  );
  let starts = 0,
    interrupt = true;
  const offsets = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const target = new URL(url);
    if (target.pathname.endsWith("/limits"))
      return Response.json({
        data: {
          monthlyUsageCycle: {
            startAt: "2026-11-01",
            endAt: "2026-12-01T12:00:00Z",
          },
          current: { monthlyUsageUsd: 0, activeActorJobCount: 0 },
          limits: { maxMonthlyUsageUsd: 5 },
        },
      });
    if (options.method === "POST") {
      starts++;
      const body = JSON.parse(options.body);
      assert.deepEqual(body.sources, ["copart", "sodre"]);
      assert.equal(body.maxItems, 21);
      const [hook] = JSON.parse(atob(target.searchParams.get("webhooks")));
      assert.equal(hook.requestUrl, app + "/api/collect/apify");
      assert.match(hook.headersTemplate, /Bearer/);
      return Response.json({ data: { id: "round02job" } });
    }
    if (target.pathname.endsWith("/round02job"))
      return Response.json({
        data: {
          id: "round02job",
          status: "SUCCEEDED",
          defaultDatasetId: "round02data",
          defaultKeyValueStoreId: "round02store",
          usageTotalUsd: 0.0632,
        },
      });
    if (target.pathname.endsWith("/RUN_SUMMARY"))
      return Response.json({
        sources: { copart: { status: "ok" }, sodre: { status: "failed" } },
      });
    const offset = Number(target.searchParams.get("offset"));
    offsets.push(offset);
    if (offset === 10 && interrupt) return new Response(null, { status: 503 });
    return Response.json(
      Array.from(
        { length: Number(target.searchParams.get("limit")) },
        (_, index) => ({
          source: "copart",
          lotId: String(1 + offset + index),
          brand: "HONDA",
          model: "FIT",
          yearModel: 2009,
          documentType: "recoverable",
          damageSeverity: "small",
          auctionStart: "2035-01-01T14:00:00Z",
        }),
      ),
    );
  });
  const time = Date.parse("2026-11-30T10:00:00Z");
  await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: time }, env);
  assert.equal(starts, 0);
  await worker.scheduled({ cron: "0 10 * * *", scheduledTime: time }, env);
  await worker.scheduled(
    { cron: "0 10 * * *", scheduledTime: time + 1000 },
    env,
  );
  assert.equal(starts, 1);
  const callback = () =>
    new Request(app + "/api/collect/apify", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.APIFY_WEBHOOK_SECRET}`,
      },
      body: JSON.stringify({ runId: "round02job" }),
    });
  assert.equal((await worker.fetch(callback(), env)).status, 503);
  assert.equal(
    env.DB.sql.prepare("SELECT import_offset FROM sync_runs").get()
      .import_offset,
    10,
  );
  interrupt = false;
  assert.equal((await worker.fetch(callback(), env)).status, 200);
  assert.equal((await worker.fetch(callback(), env)).status, 200);
  assert.deepEqual(offsets, [0, 10, 10, 20]);
  assert.equal(starts, 1);
  assert.deepEqual(
    {
      ...env.DB.sql
        .prepare("SELECT state,coverage,results,issue FROM sync_runs")
        .get(),
    },
    {
      state: "done",
      coverage: "limit",
      results: 21,
      issue: "result_limit,sodre",
    },
  );
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM vehicles").get().n,
    21,
  );
  assert.equal(
    env.DB.sql.prepare("SELECT COUNT(*) AS n FROM source_baselines").get().n,
    1,
  );
  assert.equal(
    env.DB.sql
      .prepare("SELECT synced_at FROM integrations WHERE source='sodre'")
      .get().synced_at,
    null,
  );
  assert.equal(
    env.DB.sql
      .prepare(
        "SELECT excluded FROM selection_exclusions WHERE vehicle_id='copart:1'",
      )
      .get().excluded,
    1,
  );
});
