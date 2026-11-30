import React, { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  ChevronRight,
  Funnel,
  Gavel,
  MapPin,
  Search,
  Star,
} from "lucide-react";
import { fullDate, hour, normalized, saoPauloDay, sources } from "./domain.js";
import { Empty, SectionHeading, VehicleList } from "./ui.jsx";

const amount = (count, singular, plural) =>
  `${count} ${count === 1 ? singular : plural}`;
const location = (event) =>
  [event.city, event.state].filter(Boolean).join(", ") || "Local a confirmar";

export function EventsToday({ events }) {
  return (
    <>
      <div className="event-heading">
        <a
          className="icon-button"
          href="#home"
          aria-label="Voltar para o início"
        >
          <ArrowLeft />
        </a>
        <div>
          <h1>Leilões de hoje</h1>
          <p>Acompanhe os leilões com veículos do seu interesse.</p>
        </div>
      </div>
      <div className="event-summary">
        <div>
          <Gavel />
          <span>
            <strong>{amount(events.length, "leilão", "leilões")}</strong>
            <small>disponíveis</small>
          </span>
        </div>
        <div>
          <CarFront />
          <span>
            <strong>
              {amount(
                events.reduce((n, event) => n + event.vehicles.length, 0),
                "veículo",
                "veículos",
              )}
            </strong>
            <small>mapeados</small>
          </span>
        </div>
      </div>
      {events.length ? (
        <div className="today-events">
          {events.map((event) => (
            <a
              className="today-event"
              key={event.id}
              href={`#event/${encodeURIComponent(event.id)}`}
            >
              <span className="event-brand">{sources[event.source]}</span>
              <div className="event-copy">
                <strong>{sources[event.source]}</strong>
                <div className="event-meta">
                  <span>
                    <CalendarDays />
                    <b>{event.start ? hour(event.start) : "A confirmar"}</b>
                  </span>
                  <span>
                    <MapPin />
                    {location(event)}
                  </span>
                </div>
                <div className="event-totals">
                  <span>
                    <CarFront />
                    {amount(event.vehicles.length, "carro", "carros")}
                  </span>
                  <span>
                    <Star />
                    {amount(event.favorites, "favorito", "favoritos")}
                  </span>
                </div>
              </div>
              <ChevronRight className="event-chevron" />
            </a>
          ))}
        </div>
      ) : (
        <Empty title="Nenhum evento confirmado hoje" />
      )}
    </>
  );
}

export function EventLots({ event, ...list }) {
  if (!event) return <Empty title="Evento sem veículos disponíveis" />;
  return (
    <>
      <SectionHeading
        icon={Gavel}
        title={sources[event.source]}
        text={amount(
          event.vehicles.length,
          "veículo do evento",
          "veículos do evento",
        )}
      />
      <div className="event-context panel">
        <b>{event.start ? fullDate(event.start) : "Horário a confirmar"}</b>
        <span>
          <MapPin />
          {location(event)}
        </span>
      </div>
      <VehicleList {...list} vehicles={event.vehicles} />
    </>
  );
}

const dimensions = [
  ["brand", "Marca", (v) => v.brand],
  ["model", "Modelo", (v) => v.model],
  ["source", "Leiloeiro", (v) => v.source],
  ["state", "Estado", (v) => v.state],
  ["city", "Cidade", (v) => v.city],
  ["auctionDay", "Data do leilão", (v) => saoPauloDay(v.auctionAt)],
  ["damage", "Classificação", (v) => v.damage],
];
const ranges = [
  ["yearMin", "Ano inicial"],
  ["yearMax", "Ano final"],
  ["priceMin", "Preço mínimo (R$)"],
  ["priceMax", "Preço máximo (R$)"],
];

export function AllVehicles({ vehicles, favoriteIds, onFavorite }) {
  const [filters, setFilters] = useState({});
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("date");
  const [show, setShow] = useState(false);
  const [limit, setLimit] = useState(40);
  const update = (key, value) => {
    setLimit(40);
    setFilters((old) => ({ ...old, [key]: value }));
  };
  const search = normalized(query);
  const saved = new Set(favoriteIds);
  const found = vehicles
    .filter((v) => {
      if (
        search &&
        !normalized(
          [
            v.title,
            v.brand,
            v.model,
            v.externalId,
            v.city,
            v.state,
            sources[v.source],
            v.yearModel,
          ].join(" "),
        ).includes(search)
      )
        return false;
      if (
        !dimensions.every(
          ([key, , get]) => !filters[key] || get(v) === filters[key],
        )
      )
        return false;
      return (
        (!filters.yearMin ||
          (Number.isInteger(v.yearModel) && v.yearModel >= +filters.yearMin)) &&
        (!filters.yearMax ||
          (Number.isInteger(v.yearModel) && v.yearModel <= +filters.yearMax)) &&
        (!filters.priceMin ||
          (Number.isInteger(v.priceCents) &&
            v.priceCents >= +filters.priceMin * 100)) &&
        (!filters.priceMax ||
          (Number.isInteger(v.priceCents) &&
            v.priceCents <= +filters.priceMax * 100)) &&
        (!filters.saved || saved.has(v.id)) &&
        (!filters.news || v.isNew)
      );
    })
    .sort(
      (a, b) =>
        (sort === "price"
          ? (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity)
          : sort === "news"
            ? Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) ||
              String(b.firstSeen || "").localeCompare(String(a.firstSeen || ""))
            : 0) || Date.parse(a.auctionAt) - Date.parse(b.auctionAt),
    );
  return (
    <>
      <SectionHeading icon={CarFront} title="Todos os veículos" />
      <div className="all-toolbar">
        <label className="search">
          <Search />
          <input
            aria-label="Buscar veículos"
            value={query}
            placeholder="Buscar veículo, lote ou cidade…"
            onChange={(e) => {
              setLimit(40);
              setQuery(e.target.value);
            }}
          />
        </label>
        <button
          className="secondary"
          aria-expanded={show}
          onClick={() => setShow(!show)}
        >
          <Funnel /> Filtros
        </button>
      </div>
      {show && (
        <section className="panel all-filters" aria-label="Filtros de veículos">
          {dimensions.map(([key, label, get]) => {
            const values = [
              ...new Set(vehicles.map(get).filter(Boolean)),
            ].sort();
            if (!values.length) return null;
            return (
              <label key={key}>
                {label}
                <select
                  aria-label={label}
                  value={filters[key] || ""}
                  onChange={(e) => update(key, e.target.value)}
                >
                  <option value="">Todos</option>
                  {values.map((value) => (
                    <option key={value} value={value}>
                      {key === "source"
                        ? sources[value]
                        : key === "auctionDay"
                          ? value.split("-").reverse().join("/")
                          : value}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          {ranges.map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                inputMode={key.startsWith("price") ? "decimal" : "numeric"}
                min="0"
                step={key.startsWith("price") ? "0.01" : "1"}
                value={filters[key] || ""}
                onChange={(e) => update(key, e.target.value)}
              />
            </label>
          ))}
          <label className="filter-check">
            <input
              type="checkbox"
              checked={!!filters.saved}
              onChange={(e) => update("saved", e.target.checked)}
            />{" "}
            Apenas favoritos
          </label>
          <label className="filter-check">
            <input
              type="checkbox"
              checked={!!filters.news}
              onChange={(e) => update("news", e.target.checked)}
            />{" "}
            Apenas novidades
          </label>
          <button
            className="secondary"
            onClick={() => {
              setFilters({});
              setQuery("");
              setLimit(40);
            }}
          >
            Limpar filtros
          </button>
        </section>
      )}
      <div className="all-toolbar all-sort">
        <p role="status">
          {amount(found.length, "veículo encontrado", "veículos encontrados")}
        </p>
        <select
          aria-label="Ordenar veículos"
          value={sort}
          onChange={(e) => {
            setLimit(40);
            setSort(e.target.value);
          }}
        >
          <option value="date">Data do leilão</option>
          <option value="news">Novidades</option>
          <option value="price">Menor lance</option>
        </select>
      </div>
      <VehicleList
        vehicles={found.slice(0, limit)}
        favoriteIds={favoriteIds}
        onFavorite={onFavorite}
      />
      {found.length > limit && (
        <button className="secondary" onClick={() => setLimit(limit + 40)}>
          Mostrar mais veículos
        </button>
      )}
    </>
  );
}
