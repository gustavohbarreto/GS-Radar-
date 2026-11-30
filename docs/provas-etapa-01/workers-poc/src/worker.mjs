const BODY_LIMIT = 128 * 1024;
const TIMEOUT_MS = 10_000;
const USER_AGENT = "GS-Radar-Technical-PoC/1.0";

const superBidUrl = new URL("https://offer-query.superbid.net/seo/offers/");
superBidUrl.search = new URLSearchParams({
  locale: "pt_BR",
  portalId: "[2,15]",
  requestOrigin: "marketplace",
  timeZoneId: "America/Sao_Paulo",
  preOrderBy: "orderByFirstOpenedOffersAndSecondHasPhoto",
  filter: "",
  orderBy: "score:desc",
  pageNumber: "1",
  pageSize: "10",
  searchType: "opened",
  urlSeo: "https://www.superbid.net/categorias/carros-motos/carros",
  keyword: "fit",
});

const sources = {
  freitas: {
    url: "https://www.freitasleiloeiro.com.br/Leiloes/PesquisarLotes?Nome=FIT&Categoria=1&PageNumber=1&TopRows=2",
    method: "GET",
    mediaType: "text/html",
    encoding: "utf-8",
    inspect: inspectFreitas,
  },
  palacio: {
    url: "https://www.palaciodosleiloes.com.br/site/camada_ajax/coluna_esquerda_m_home.php",
    method: "POST",
    body: new URLSearchParams({
      opcao: "listar_lote",
      txt_pesquisa_lote: "FIT",
      tipo_exibicao: "0",
      paginacao: "0",
      total_paginas: "0",
      somente_pesquisa: "0",
    }),
    mediaType: "text/html",
    encoding: "windows-1252",
    inspect: inspectPalacio,
  },
  superbid: {
    url: superBidUrl.href,
    method: "GET",
    mediaType: "application/json",
    encoding: "utf-8",
    inspect: inspectSuperbid,
  },
};

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

async function readBounded(response) {
  if (Number(response.headers.get("content-length")) > BODY_LIMIT) {
    await response.body?.cancel();
    return null;
  }

  const buffer = new Uint8Array(BODY_LIMIT);
  let bytes = 0;
  const reader = response.body?.getReader();
  if (!reader) return buffer.subarray(0, 0);

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return buffer.subarray(0, bytes);
      if (bytes + value.byteLength > BODY_LIMIT) {
        await reader.cancel();
        return null;
      }
      buffer.set(value, bytes);
      bytes += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
}

async function inspectFreitas(html) {
  const ids = new Set();
  const rewriter = new HTMLRewriter().on('a[href*="/Leiloes/LoteDetalhes"]', {
    element(element) {
      const link = element.getAttribute("href").replaceAll("&amp;", "&");
      const href = new URL(link, sources.freitas.url);
      const event = href.searchParams.get("leilaoId");
      const lot = href.searchParams.get("loteNumero");
      if (/^\d+$/.test(event ?? "") && /^\d+$/.test(lot ?? "")) {
        ids.add(`${event}/${lot}`);
      }
    },
  });
  await rewriter.transform(new Response(html)).arrayBuffer();
  if (ids.size === 0 && !html.includes("Nenhum lote localizado")) return null;
  return { candidatesOnPage: ids.size, sampleIds: [...ids].slice(0, 3) };
}

async function inspectPalacio(html) {
  let total = null;
  const ids = new Set();
  const rewriter = new HTMLRewriter()
    .on("#total_lotes", {
      element(element) {
        const value = element.getAttribute("value");
        if (/^\d+$/.test(value ?? "")) total = Number(value);
      },
    })
    .on('.resultado-lote-coluna [onclick^="exibir_lote("], .resultado-lote-linha [onclick^="exibir_lote("]', {
      element(element) {
        const match = /^exibir_lote\((\d+),\s*(\d+)\)/.exec(element.getAttribute("onclick"));
        if (match) ids.add(`${match[2]}/${match[1]}`);
      },
    });
  await rewriter.transform(new Response(html)).arrayBuffer();
  if (total === null || (total > 0 && ids.size === 0)) return null;
  return { candidatesTotal: total, candidatesOnPage: ids.size, sampleIds: [...ids].slice(0, 3) };
}

function inspectSuperbid(raw) {
  const data = JSON.parse(raw);
  if (!data || !Number.isInteger(data.total) || !Array.isArray(data.offers)) return null;
  if (data.offers.some((offer) => !Number.isInteger(offer?.id))) return null;
  return {
    candidatesTotal: data.total,
    candidatesOnPage: data.offers.length,
    sampleIds: data.offers.slice(0, 3).map((offer) => offer.id),
    hondaFitTitlesOnPage: data.offers.filter((offer) =>
      /\bhonda\s*[/.-]?\s*fit\b/i.test(offer.product?.shortDesc ?? "")
    ).length,
  };
}

export default {
  async fetch(request, env) {
    const match = /^\/probe\/(freitas|palacio|superbid)$/.exec(new URL(request.url).pathname);
    if (!match) return json({ error: "route_not_found" }, 404);
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
    if (!env.GS_RADAR_PROBE_TOKEN || request.headers.get("authorization") !== `Bearer ${env.GS_RADAR_PROBE_TOKEN}`) {
      return json({ error: "unauthorized" }, 401);
    }
    const source = match[1];
    const probe = sources[source];
    let upstreamStatus = null;
    let bytes = null;
    const start = Date.now();
    const respond = (detail, status) => json({
      source,
      upstreamStatus,
      upstreamRequests: 1,
      bytes,
      elapsedMs: Date.now() - start,
      ...detail,
    }, status);

    try {
      const upstream = await fetch(probe.url, {
        method: probe.method,
        body: probe.body,
        headers: { "user-agent": USER_AGENT, accept: probe.mediaType },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: "manual",
      });
      upstreamStatus = upstream.status;
      if (!upstream.ok) {
        await upstream.body?.cancel();
        return respond({ ok: false, error: "upstream_status" }, 502);
      }
      if (upstream.headers.get("content-type")?.split(";")[0].trim() !== probe.mediaType) {
        await upstream.body?.cancel();
        return respond({ ok: false, error: "upstream_media_type" }, 502);
      }
      const data = await readBounded(upstream);
      if (!data) return respond({ ok: false, error: "upstream_body_limit" }, 502);
      bytes = data.byteLength;

      const decoded = new TextDecoder(probe.encoding).decode(data);
      const result = await probe.inspect(decoded);
      if (!result) return respond({ ok: false, error: "upstream_format" }, 502);
      return respond({ ok: true, ...result }, 200);
    } catch (error) {
      const code = upstreamStatus === null ? "upstream_connection" :
        error instanceof SyntaxError ? "upstream_format" : "upstream_read";
      return respond({ ok: false, error: code }, 502);
    }
  },
};
