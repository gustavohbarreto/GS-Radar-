export const zone = "America/Sao_Paulo";
export const sources = {
  copart: "Copart",
  freitas: "Freitas Leiloeiro",
  superbid: "Superbid",
  palacio: "Palácio dos Leilões",
  sodre: "Sodré Santoro",
  loop: "Loop Leilões",
  vip: "VIP Leilões",
  sumare: "Sumaré Leilões / Detran-SP",
  leilo: "Grupo Leilo",
  pestana: "Pestana Leilões",
  guariglia: "Guariglia Leilões",
  milan: "Milan Leilões",
  pacto: "Pacto Leilões",
  sato: "Sato Leilões",
  win: "Win Leilões",
  leiloespb: "Leilões PB",
};
export const periods = [
  "Hoje",
  "Amanhã",
  "Daqui a 2 dias",
  "Daqui a 3 dias",
  "Daqui a 4 dias",
  "Daqui a 5 dias",
  "Daqui a 6 dias",
  "Daqui a 7 dias ou mais",
];
const dateKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat("pt-BR");
const weekday = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
});

export function saoPauloDay(value = new Date()) {
  const date = new Date(value);
  if (!Number.isFinite(+date)) return null;
  return dateKey.format(date);
}

export function dayDistance(value, reference = new Date()) {
  if (!value) return null;
  const date = saoPauloDay(value);
  const today = saoPauloDay(reference);
  return date && today
    ? (Date.parse(date) - Date.parse(today)) / 86400000
    : null;
}

export function dayLabel(offset, reference = new Date()) {
  const time = Date.parse(saoPauloDay(reference)) + offset * 86400000;
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    weekday: "long",
  }).format(time);
}

export function shortDayLabel(
  offset,
  withWeekday = true,
  reference = new Date(),
) {
  const time = Date.parse(saoPauloDay(reference)) + offset * 86400000;
  const [, month, day] = new Date(time).toISOString().slice(0, 10).split("-");
  if (!withWeekday) return `${day}/${month}`;
  const name = weekday.format(time);
  return `${day}/${month} · ${name[0].toUpperCase()}${name.slice(1)}`;
}

export function fullDate(value) {
  if (!value) return "Aguardando agendamento";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: zone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function hour(value) {
  return value
    ? new Intl.DateTimeFormat("pt-BR", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "—";
}

export function formatMoney(value) {
  return Number.isInteger(value)
    ? currency.format(value / 100)
    : "Indisponível";
}

export function compactNumber(value) {
  return number.format(value);
}

export function normalized(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

export function categoryLabel(group) {
  if (group.yearMax) return `${group.yearMin} a ${group.yearMax}`;
  if (group.includeNextYear)
    return `${group.yearMin} a ${Number(saoPauloDay().slice(0, 4)) + 1}`;
  return `${group.yearMin} em diante`;
}

export function belongs(vehicle, category) {
  const ceiling =
    category.yearMax ||
    (category.includeNextYear
      ? Number(saoPauloDay().slice(0, 4)) + 1
      : Infinity);
  return (
    category.enabled !== 0 &&
    category.enabled !== false &&
    (!category.sources?.length || category.sources.includes(vehicle.source)) &&
    normalized(vehicle.brand) === normalized(category.brand) &&
    normalized(vehicle.model) === normalized(category.model) &&
    Number.isInteger(vehicle.yearModel) &&
    vehicle.yearModel >= category.yearMin &&
    vehicle.yearModel <= ceiling
  );
}

export function active(vehicle, reference = new Date()) {
  const days = dayDistance(vehicle.auctionAt, reference);
  return (
    vehicle.status === "eligible" &&
    !vehicle.discarded &&
    days !== null &&
    days >= 0 &&
    (!vehicle.auctionEnd ||
      Date.parse(vehicle.auctionEnd) > +new Date(reference))
  );
}

export function withinPeriod(vehicle, period, reference = new Date()) {
  if (period === "all") return true;
  const days = dayDistance(vehicle.auctionAt, reference);
  return (
    days !== null && (period === "7" ? days >= 7 : days === Number(period))
  );
}

export function auctionEvents(
  vehicles,
  favorites = [],
  reference = new Date(),
) {
  const found = new Map(),
    saved = new Set(favorites);
  for (const lot of vehicles) {
    if (
      !active(lot, reference) ||
      dayDistance(lot.auctionAt, reference) !== 0 ||
      !lot.eventId
    )
      continue;
    const key = `${lot.source}:${lot.eventId}`;
    const start =
      lot.auctionStart ??
      (lot.auctionEnd === lot.auctionAt ? null : lot.auctionAt);
    const event = found.get(key) || {
      id: key,
      source: lot.source,
      at: lot.auctionAt,
      start,
      city: lot.city,
      state: lot.state,
      vehicles: [],
      favorites: 0,
    };
    if (event.start !== start) event.start = null;
    if (event.city !== lot.city || event.state !== lot.state) {
      event.city = null;
      event.state = null;
    }
    event.vehicles.push(lot);
    event.favorites += Number(saved.has(lot.id));
    found.set(key, event);
  }
  return [...found.values()].sort(
    (a, b) =>
      (Date.parse(a.start) || Infinity) - (Date.parse(b.start) || Infinity) ||
      a.id.localeCompare(b.id),
  );
}
