import test from "node:test";
import assert from "node:assert/strict";
import {
  active,
  auctionEvents,
  belongs,
  dayDistance,
  saoPauloDay,
  shortDayLabel,
  withinPeriod,
} from "../src/domain.js";
import { evaluateBudget } from "../worker/budget.js";
import { normalizeCopart } from "../worker/normalize.js";
import { lotUrl } from "../src/lot-url.js";

const groups = [
  { brand: "Honda", model: "Fit", yearMin: 2004, yearMax: 2012 },
  { brand: "Honda", model: "Fit", yearMin: 2013, yearMax: null },
];
const observedAt = "2026-11-30T12:09:00Z";
const historical = {
  source: "copart",
  lotId: "1192440",
  brand: "Honda",
  model: "Fit",
  title: "Honda Fit LXL 1.4",
  version: "LXL 1.4",
  yearManufacture: 2008,
  yearModel: 2008,
  damageSeverity: "medium",
  damageSeverityText: "Média monta",
  documentType: "recoverable",
  documentTypeText: "Recuperável",
  chassisCondition: "Normal",
  drivability: "Motor dá partida e engrena",
  seller: "Tokio Marine",
  condition: "colisao",
  city: "Itaquaquecetuba",
  state: "SP",
  currentBid: 11600,
  auctionStart: "2026-11-30T10:00:00-03:00",
  url: "https://copart.com.br/lot/1192440",
};

test("datas e agrupamentos usam o dia civil de Brasília e ano-modelo", () => {
  const reference = "2026-11-30T01:00:00Z";
  assert.equal(saoPauloDay(reference), "2026-11-29");
  assert.equal(dayDistance(historical.auctionStart, reference), 1);
  assert.equal(shortDayLabel(0, true, reference), "29/11 · Domingo");
  assert.equal(shortDayLabel(7, false, reference), "06/12");
  const lot = normalizeCopart(
    { ...historical, yearManufacture: 2012, yearModel: 2013 },
    groups,
    observedAt,
  );
  assert.equal(belongs(lot, groups[0]), false);
  assert.equal(belongs(lot, groups[1]), true);
  assert.equal(withinPeriod(lot, "1", reference), true);
  assert.equal(withinPeriod(lot, "0", reference), false);
});

test("regressão da ficha preserva campos disponíveis sem inventar foto, FIPE ou venda", () => {
  const lot = normalizeCopart(historical, groups, observedAt);
  assert.equal(lot.id, "copart:1192440");
  assert.equal(lot.priceCents, 1_160_000);
  assert.equal(lot.status, "eligible");
  assert.equal(lot.damage, "Média monta");
  assert.equal(lot.document, "Recuperável");
  assert.equal(lot.drivability, "Motor dá partida e engrena");
  assert.equal(lot.eventId, null);
  assert.equal(lot.sourceFipeCents, null);
  assert.equal(lot.result, undefined);
  assert.deepEqual(lot.images, []);
  assert.equal(active(lot, "2026-11-30T14:00:00Z"), true);
});

test("a ficha mantém o endereço individual armazenado e rejeita links impróprios", () => {
  const url = "https://www.copart.com.br/lot/1192440?origem=busca";
  assert.equal(normalizeCopart({ ...historical, url }, groups, observedAt).url, url);
  assert.equal(lotUrl(url, "copart"), url);
  const sodre = "https://www.sodresantoro.com.br/lote/1234/";
  assert.equal(lotUrl(sodre, "sodre"), sodre);
  for (const bad of [
    null,
    "javascript:alert(1)",
    "/lot/1192440",
    "http://www.copart.com.br/lot/1192440",
    "https://www.copart.com.br/",
    "https://www.copart.com.br/lotSearchResults/?query=Fit",
    "https://www.copart.com.br:8443/lot/1192440",
    "https://a:b@www.copart.com.br/lot/1192440",
    "https://www.copart.com.br.example.test/lot/1192440",
    sodre,
  ]) {
    assert.equal(lotUrl(bad, "copart"), null);
  }
});

test("venda futura e monta pendente ficam fora das oportunidades", () => {
  assert.equal(
    normalizeCopart({ ...historical, auctionStart: null }, groups, observedAt)
      .pendingReason,
    "Aguardando agendamento",
  );
  assert.equal(
    normalizeCopart(
      {
        ...historical,
        damageSeverity: null,
        damageSeverityText: null,
        isSalvage: true,
      },
      groups,
      observedAt,
    ).status,
    "pending",
  );
  assert.equal(
    normalizeCopart(
      { ...historical, documentType: "scrap" },
      groups,
      observedAt,
    ).status,
    "excluded",
  );
  assert.equal(
    normalizeCopart(
      { ...historical, damageSeverity: "large" },
      groups,
      observedAt,
    ).status,
    "excluded",
  );
  assert.equal(
    normalizeCopart({ ...historical, yearModel: null }, groups, observedAt)
      .status,
    "pending",
  );
  assert.equal(
    normalizeCopart(
      { ...historical, imageUrl: "javascript:alert(1)" },
      groups,
      observedAt,
    ).images.length,
    0,
  );
});

test("orçamento usa teto por execução, intervalo de 24 h e prioridade para Copart", () => {
  const now = Date.parse("2026-11-30T10:00:00Z"),
    base = { amount: 5_000_000, maxItems: 5, now };
  assert.equal(evaluateBudget({ ...base, used: 1_000_000 }).cap, 15_200);
  assert.equal(
    evaluateBudget({
      ...base,
      used: 2_500_000,
      lastRun: "2026-11-29T10:00:00Z",
    }).intervalHours,
    24,
  );
  assert.equal(
    evaluateBudget({
      ...base,
      used: 2_500_000,
      lastRun: "2026-11-29T10:00:00Z",
    }).allowed,
    true,
  );
  assert.equal(
    evaluateBudget({ ...base, used: 3_500_000, source: "sodre" }).allowed,
    false,
  );
  assert.equal(evaluateBudget({ ...base, used: 3_990_000 }).allowed, false);
  assert.equal(evaluateBudget({ ...base, used: 4_000_000 }).allowed, false);
  assert.equal(evaluateBudget({ ...base, used: null }).allowed, false);
});

test("eventos usam identidade oficial por fonte e contagens da seleção ativa", () => {
  const reference = "2026-11-30T10:00:00-03:00";
  const base = {
    status: "eligible",
    auctionAt: "2026-11-30T11:00:00-03:00",
    source: "copart",
    eventId: "a",
    city: "São Paulo",
  };
  const lots = [
    { ...base, id: "1" },
    { ...base, id: "2" },
    { ...base, id: "3", eventId: "b", city: "Betim" },
    { ...base, id: "4", source: "freitas" },
    { ...base, id: "5", discarded: true },
    { ...base, id: "6", eventId: null },
  ];
  const events = auctionEvents(lots, ["1", "3", "5"], reference);
  assert.deepEqual(
    events.map((event) => [event.id, event.vehicles.length, event.favorites]),
    [
      ["copart:a", 2, 1],
      ["copart:b", 1, 1],
      ["freitas:a", 1, 0],
    ],
  );
});

test("saldo diário usa os dias restantes, sem teto fixo de 50 registros", () => {
  const result = evaluateBudget({
    amount: 5_000_000,
    used: 0,
    remainingDays: 10,
    now: Date.now(),
  });
  assert.equal(result.resultLimit, 133);
  assert.ok(result.cap <= 400_000);
  assert.equal(
    evaluateBudget({ amount: 5_000_000, used: 4_000_000, now: Date.now() })
      .allowed,
    false,
  );
});
