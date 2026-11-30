import { belongs, normalized } from "../src/domain.js";

const text = (value, max = 300) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
const year = (value) =>
  Number.isInteger(Number(value)) &&
  Number(value) >= 1900 &&
  Number(value) <= 2100
    ? +value
    : null;
const integer = (value) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
const cents = (value) =>
  typeof value === "number" &&
  Number.isSafeInteger(Math.round(value * 100)) &&
  value >= 0
    ? Math.round(value * 100)
    : null;
function timestamp(value) {
  return typeof value === "string" &&
    /T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value) &&
    Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString()
    : null;
}
export function httpsUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
function copartUrl(value) {
  const safe = httpsUrl(value);
  return safe &&
    ["copart.com.br", "www.copart.com.br"].includes(new URL(safe).hostname)
    ? safe
    : null;
}

export function classify(record, groups) {
  if (
    record.damageSeverity === "large" ||
    record.documentType === "scrap" ||
    /\bgrande monta\b|\bsucata\b/.test(normalized(record.damage)) ||
    /\bsucata\b|\birrecuperavel\b/.test(normalized(record.document))
  ) {
    return { status: "excluded", pendingReason: null };
  }
  if (!record.auctionAt)
    return { status: "pending", pendingReason: "Aguardando agendamento" };
  if (!record.yearModel)
    return { status: "pending", pendingReason: "Ano-modelo não confirmado" };
  if (!groups.some((g) => belongs(record, g)))
    return { status: "excluded", pendingReason: null };
  if (
    record.damageSeverity === "pending" ||
    record.documentType === "pending"
  ) {
    return {
      status: "pending",
      pendingReason: "Classificação ou documento pendente na fonte",
    };
  }
  if (
    ["small", "medium"].includes(record.damageSeverity) ||
    /\b(pequena|media) monta\b/.test(normalized(record.damage)) ||
    /\b(financeira|financiamento)\b/.test(normalized(record.origin))
  )
    return { status: "eligible", pendingReason: null };
  return {
    status: "pending",
    pendingReason: "Origem ou classificação de monta em conferência",
  };
}

export function normalizeCopart(raw, groups, observedAt) {
  if (raw?.source !== "copart") return null;
  const externalId = text(String(raw.lotId ?? ""), 60);
  if (
    !externalId ||
    !/^\d+$/.test(externalId) ||
    normalized(raw.brand) !== "honda" ||
    normalized(raw.model) !== "fit"
  )
    return null;
  const brand = text(raw.brand),
    model = text(raw.model);
  const image = httpsUrl(raw.imageUrl);
  const gallery = Array.isArray(raw.imageUrls)
    ? raw.imageUrls.slice(0, 30).map(httpsUrl).filter(Boolean)
    : [];
  const record = {
    id: `copart:${externalId}`,
    externalId,
    source: "copart",
    title:
      text(raw.title) ||
      [brand, model, text(raw.version)].filter(Boolean).join(" "),
    brand,
    model,
    version: text(raw.version),
    yearManufacture: year(raw.yearManufacture),
    yearModel: year(raw.yearModel),
    city: text(raw.city),
    state: text(raw.state),
    url: copartUrl(raw.url),
    auctionAt: timestamp(raw.auctionStart) ?? timestamp(raw.auctionEnd),
    auctionEnd: timestamp(raw.auctionEnd),
    observedAt: timestamp(raw.scrapedAt) ?? observedAt,
    priceCents: cents(raw.currentBid),
    startingPriceCents: cents(raw.startingPrice),
    externalFipeCents: cents(raw.fipePrice),
    fipeMinCents: cents(raw.fipePriceMin),
    fipeMaxCents: cents(raw.fipePriceMax),
    sourceFipeCents: cents(raw.sourceFipePrice),
    condition: text(raw.condition),
    damageSeverity: text(raw.damageSeverity),
    damage: text(raw.damageSeverityText) || null,
    documentType: text(raw.documentType),
    document: text(raw.documentTypeText),
    drivability: text(raw.drivability),
    chassis: text(raw.chassisCondition),
    seller: text(raw.seller),
    origin: text(raw.origin),
    eventId: text(String(raw.auctionEventId ?? ""), 100),
    lotPosition: text(raw.lotPosition) ?? text(raw.yardRow),
    description:
      typeof raw.lotDescription === "string" && raw.lotDescription.trim()
        ? raw.lotDescription
        : null,
    mileageKm: integer(raw.mileageKm),
    fuel: text(raw.fuel),
    transmission: text(raw.transmission),
    engine: text(raw.engine),
    color: text(raw.color),
    keys:
      typeof raw.keys === "boolean"
        ? raw.keys
          ? "Sim"
          : "Não"
        : text(raw.keys),
    images: [...new Set([image, ...gallery].filter(Boolean))],
  };
  return { ...record, ...classify(record, groups) };
}
