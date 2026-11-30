import { saoPauloDay, sources } from "./domain.js";
import fitFront from "./demo-media/fit-2008-0.webp?inline";
import fitRear from "./demo-media/fit-2008-1.webp?inline";
import fitDash from "./demo-media/fit-2008-2.webp?inline";
import fitSeats from "./demo-media/fit-2008-3.webp?inline";

function schedule(offset, hour) {
  const utc = new Date(Date.parse(saoPauloDay()) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
  return `${utc}T${String(hour).padStart(2, "0")}:00:00-03:00`;
}

const groups = [
  {
    id: "fit-older",
    brand: "Honda",
    model: "Fit",
    yearMin: 2004,
    yearMax: 2012,
    image: `${import.meta.env.BASE_URL}assets/fit-older.webp`,
  },
  {
    id: "fit-newer",
    brand: "Honda",
    model: "Fit",
    yearMin: 2013,
    includeNextYear: true,
    image: `${import.meta.env.BASE_URL}assets/fit-newer.webp`,
  },
];

const samples = [
  [2008, "LX", "copart", "São Paulo", 0, 11, 9500],
  [2012, "EX", "freitas", "São Paulo", 0, 10, 14200],
  [2007, "LX", "superbid", "Campinas", 1, 11, 8900],
  [2010, "EX", "copart", "Osasco", 1, 14, 16800],
  [2014, "EX", "copart", "Itaquaquecetuba", 0, 9, 23500],
  [2018, "EXL", "palacio", "Juatuba", 3, 10, 32900, "MG"],
  [2015, "LX", "freitas", "São Paulo", 2, 13, 21400],
  [2017, "LX", "copart", "Goiânia", 7, 11, 27800, "GO"],
  [2011, "LX", "copart", "São Paulo", 0, 11, 11900],
  [2020, "EX", "superbid", "Bauru", 1, 12, 38900],
  [2006, "LXL", "palacio", "Juatuba", 4, 10, 8200, "MG"],
  [2016, "LX", "freitas", "São Paulo", 5, 13, 24300],
  [2019, "EX", "copart", "Osasco", 6, 14, 34800],
  [2011, "LX", "copart", "Goiânia", 0, 10, 13200, "GO"],
  [2012, "EX", "sodre", "Guarulhos", 0, 11, 15900],
];
const vehicles = samples.map(
  ([year, version, source, city, days, time, price, state = "SP"], i) => ({
    id: `demo-${i + 1}`,
    externalId: `DEMO-${i + 1}`,
    title: `Honda Fit ${version}`,
    brand: "Honda",
    model: "Fit",
    version,
    yearModel: year,
    yearManufacture: year,
    source,
    city,
    state,
    auctionAt: schedule(days, time),
    eventId: `demo-${source}-${days}-${time}-${city}`,
    priceCents: price * 100,
    observedAt: new Date().toISOString(),
    damage: ["Pequena monta", "Média monta", "Pequena monta"][i % 3],
    document: "Recuperável",
    origin: i % 2 ? "Seguradora" : "Financeira",
    status: "eligible",
    isNew: i < 3,
    discarded: false,
    engine: year > 2012 ? "1.5 Flex" : "1.4 Flex",
    transmission: year > 2012 ? "Automático" : "Manual",
    images:
      i === 0
        ? [fitFront, fitRear, fitDash, fitSeats]
        : [year > 2012 ? groups[1].image : groups[0].image],
    illustrative: true,
    description:
      "Ficha demonstrativa para conferir a navegação e a apresentação dos dados.",
    priceHistory: [
      { cents: price * 100, observedAt: new Date().toISOString() },
    ],
  }),
);

vehicles.push({
  ...vehicles[1],
  id: "demo-pending",
  title: "Honda Fit LX",
  status: "pending",
  damage: null,
  pendingReason: "Classificação de monta indisponível",
  images: [],
});
vehicles.push({
  ...vehicles[6],
  id: "demo-discarded",
  status: "excluded",
  discarded: true,
  discardReason: "Fora dos critérios",
});
vehicles.push({
  ...vehicles[2],
  id: "demo-closed",
  status: "closed",
  auctionAt: schedule(-2, 12),
  result: "unknown",
  isNew: false,
});

const integrations = Object.keys(sources).map((source) => ({
  source,
  status:
    {
      copart: "Aguardando autorização",
      freitas: "Validada localmente",
      superbid: "Parcialmente validada",
      palacio: "Parcialmente validada",
      sodre: "Pausada",
      loop: "Sem autorização",
    }[source] || "Em avaliação",
}));

export function demoData() {
  let excluded;
  try {
    excluded = JSON.parse(localStorage.getItem("gs-radar-demo-exclusions"));
  } catch {
    /* Primeiro acesso. */
  }
  return {
    groups,
    vehicles: Array.isArray(excluded)
      ? vehicles.map((v) => ({ ...v, discarded: excluded.includes(v.id) }))
      : vehicles,
    integrations,
    runs: [],
    favoriteIds: readDemoFavorites(),
    session: { name: "Visitante", role: "admin", demo: true, canExclude: true },
  };
}

export function readDemoFavorites() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("gs-radar-demo-favorites") ||
        '["demo-1","demo-2","demo-3","demo-7"]',
    );
    return Array.isArray(saved)
      ? saved.filter((id) => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}
