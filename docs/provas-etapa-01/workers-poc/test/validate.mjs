import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";

const live = process.argv.includes("--live");
const token = "local-smoke-test";
const fixtures = {
  "www.freitasleiloeiro.com.br": {
    name: "freitas.html",
    type: "text/html; charset=utf-8",
    method: "GET",
    path: "/Leiloes/PesquisarLotes",
    query: { Nome: "FIT", Categoria: "1", PageNumber: "1", TopRows: "2" },
  },
  "www.palaciodosleiloes.com.br": {
    name: "palacio.html",
    type: "text/html; charset=ISO-8859-1",
    method: "POST",
    path: "/site/camada_ajax/coluna_esquerda_m_home.php",
    form: { opcao: "listar_lote", txt_pesquisa_lote: "FIT", paginacao: "0" },
  },
  "offer-query.superbid.net": {
    name: "superbid.json",
    type: "application/json",
    method: "GET",
    path: "/seo/offers/",
    query: { keyword: "fit", pageNumber: "1", pageSize: "10", searchType: "opened" },
  },
};

const phase01 = process.env.GS_RADAR_PHASE01_EVIDENCE;
const original = {
  "freitas.html": "freitas_page_control_1.body",
  "palacio.html": "pal_fit_short_1.body",
  "superbid.json": "sb_api_car_fit_1.body",
};
let outboundCount = 0;
let scenario = "success";

async function fixtureService(request) {
  outboundCount += 1;
  const url = new URL(request.url);
  const fixture = fixtures[url.hostname];
  assert(fixture);
  assert.equal(request.method, fixture.method);
  assert.equal(url.pathname, fixture.path);
  for (const [name, value] of Object.entries(fixture.query ?? {})) {
    assert.equal(url.searchParams.get(name), value);
  }
  if (fixture.form) {
    const body = new URLSearchParams(await request.text());
    for (const [name, value] of Object.entries(fixture.form)) {
      assert.equal(body.get(name), value);
    }
  }
  if (scenario === "block") return new Response("Forbidden", { status: 403 });
  if (scenario === "redirect") return Response.redirect("https://example.com/");
  if (scenario === "challenge") {
    return new Response("<html>Desafio</html>", { headers: { "content-type": fixture.type } });
  }
  if (scenario === "oversized") {
    return new Response(new Uint8Array(128 * 1024 + 1), { headers: { "content-type": fixture.type } });
  }
  const body = await readFile(phase01 ? `${phase01}/${original[fixture.name]}` :
    new URL(`./fixtures/${fixture.name}`, import.meta.url));
  return new Response(body, { headers: { "content-type": fixture.type } });
}

const runtime = new Miniflare({
  cf: false,
  modules: true,
  scriptPath: fileURLToPath(new URL("../src/worker.mjs", import.meta.url)),
  compatibilityDate: "2026-07-30",
  bindings: { GS_RADAR_PROBE_TOKEN: token },
  ...(live ? {} : { outboundService: fixtureService }),
});

async function probe(source, authorization = `Bearer ${token}`) {
  const response = await runtime.dispatchFetch(`http://localhost/probe/${source}`, {
    headers: { authorization },
  });
  return { status: response.status, result: await response.json() };
}

try {
  if (!live) {
    assert.equal((await probe("freitas", "")).status, 401);
    assert.equal((await probe("copart")).status, 404);
    assert.equal(outboundCount, 0);
  }
  const results = {};
  for (const source of ["freitas", "palacio", "superbid"]) results[source] = await probe(source);
  console.log(JSON.stringify({
    mode: live ? "local-workerd-live" : phase01 ? "local-workerd-original" : "local-workerd-fixture",
    results,
  }, null, 2));

  if (live) {
    process.exitCode = Object.values(results).every(({ status }) => status === 200) ? 0 : 1;
  } else {
    const expected = { freitas: 2, palacio: 8, superbid: 1 };
    for (const [source, { status, result }] of Object.entries(results)) {
      assert.equal(status, 200, JSON.stringify({ source, result }));
      assert.equal(result.upstreamRequests, 1);
      assert.equal(result.candidatesOnPage, expected[source]);
    }
    assert.equal(outboundCount, 3);
    assert.equal(results.palacio.result.candidatesTotal, 19);
    assert.equal(results.superbid.result.hondaFitTitlesOnPage, 0);

    for (const [name, error] of [
      ["block", "upstream_status"],
      ["redirect", "upstream_status"],
      ["challenge", "upstream_format"],
      ["oversized", "upstream_body_limit"],
    ]) {
      scenario = name;
      const result = await probe("freitas");
      assert.equal(result.status, 502);
      assert.equal(result.result.error, error);
    }
    assert.equal(outboundCount, 7);
    console.log("Bloqueio, desafio HTML, redirecionamento e limite do corpo verificados.");
  }
} finally {
  await runtime.dispose();
}
