import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  Bell,
  CalendarDays,
  CarFront,
  ChevronRight,
  CircleAlert,
  ExternalLink,
  Funnel,
  Gift,
  Gavel,
  House,
  ImageOff,
  Link2,
  MapPin,
  Maximize,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import {
  categoryLabel,
  dayDistance,
  formatMoney,
  fullDate,
  hour,
  periods,
  sources,
  withinPeriod,
} from "./domain.js";
import { lotUrl } from "./lot-url.js";

export const nav = [
  ["home", "Início", House],
  ["cars", "Carros", CarFront],
  ["auctions", "Leilões", Gavel],
  ["favorites", "Favoritos", Star],
];

export function Brand() {
  return (
    <a href="#home" className="brand" aria-label="GS Radar, início">
      <img src={`${import.meta.env.BASE_URL}assets/radar.svg`} alt="" />
      <span>GS Radar</span>
    </a>
  );
}
export function Header({ route, hasNews }) {
  const back = [
    "group",
    "lot",
    "day",
    "favorite-group",
    "today",
    "news",
    "notifications",
    "all-vehicles",
    "event",
  ].includes(route);
  const backTo =
    {
      group: "cars",
      lot: "cars",
      day: "auctions",
      event: "today-auctions",
      "favorite-group": "favorites",
    }[route] || "home";
  return (
    <header className="mobile-header">
      {back && (
        <a className="icon-button back" href={`#${backTo}`} aria-label="Voltar">
          <ArrowLeft />
        </a>
      )}
      <Brand />
      <a
        className="icon-button notification"
        href="#notifications"
        aria-label={hasNews ? "Notificações, há novidades" : "Notificações"}
      >
        <Bell />
        {hasNews && <i />}
      </a>
    </header>
  );
}
export function BottomNav({ tab }) {
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {nav.map(([id, label, Icon]) => (
        <a
          href={`#${id}`}
          key={id}
          aria-current={tab === id ? "page" : undefined}
        >
          <Icon />
          <span>{label}</span>
        </a>
      ))}
    </nav>
  );
}
export function SectionHeading({ icon: Icon, title, text }) {
  return (
    <div className="section-heading">
      <Icon aria-hidden="true" />
      <div>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </div>
  );
}
export function Empty({ title = "Nenhum veículo encontrado", description }) {
  return (
    <div className="empty-state">
      <Search aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
    </div>
  );
}
export function Notice({ message }) {
  return message ? (
    <p className="notice" role="status">
      <CircleAlert />
      {message}
    </p>
  ) : null;
}
export function Favorite({ selected, onToggle, title }) {
  return (
    <button
      className={`icon-button favorite-button ${selected ? "is-favorite" : ""}`}
      onClick={onToggle}
      aria-pressed={selected}
      aria-label={`${selected ? "Remover favorito" : "Favoritar"}: ${title}`}
    >
      <Star />
    </button>
  );
}
export function VehicleImage({ vehicle, className = "", index = 0 }) {
  const [failed, setFailed] = useState(false);
  const image = vehicle.images?.[index];
  useEffect(() => setFailed(false), [image]);
  return image && !failed ? (
    <img
      className={className}
      src={image}
      alt={vehicle.title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  ) : (
    <div
      className={`unavailable-image ${className}`}
      role="img"
      aria-label="Fotografia indisponível"
    >
      <ImageOff />
    </div>
  );
}
export function VehicleCard({
  vehicle,
  selected,
  onFavorite,
  relative = true,
}) {
  const days = dayDistance(vehicle.auctionAt);
  return (
    <article className="vehicle-card">
      <a
        href={`#lot/${encodeURIComponent(vehicle.id)}`}
        className="vehicle-card-main"
      >
        <div className="vehicle-card-image">
          <VehicleImage vehicle={vehicle} />
          {relative && days !== null && days >= 0 && (
            <span className="date-tag">{periods[Math.min(days, 7)]}</span>
          )}
        </div>
        <div className="vehicle-card-copy">
          <strong>{vehicle.title}</strong>
          <small>
            {vehicle.yearManufacture && vehicle.yearModel
              ? `${vehicle.yearManufacture}/${vehicle.yearModel}`
              : vehicle.yearModel || "Ano indisponível"}
          </small>
          <b>{formatMoney(vehicle.priceCents)}</b>
          <span className="place">
            <MapPin />
            {[vehicle.city, vehicle.state].filter(Boolean).join(" – ") ||
              "Local indisponível"}
          </span>
        </div>
      </a>
      <span className="source-tag">{sources[vehicle.source]}</span>
      <Favorite
        selected={selected}
        onToggle={() => onFavorite(vehicle.id)}
        title={vehicle.title}
      />
    </article>
  );
}
export function VehicleList({ vehicles, favoriteIds, onFavorite, reason }) {
  return vehicles.length ? (
    <div className="vehicle-list">
      {vehicles.map((vehicle) => (
        <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          selected={favoriteIds.includes(vehicle.id)}
          onFavorite={onFavorite}
        />
      ))}
    </div>
  ) : (
    <Empty description={reason} />
  );
}
export function FilterList({ vehicles, favoriteIds, onFavorite }) {
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("date");
  const filtered = vehicles
    .filter((vehicle) => withinPeriod(vehicle, period))
    .sort((a, b) =>
      sort === "price"
        ? (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity)
        : String(a.auctionAt || "z").localeCompare(String(b.auctionAt || "z")),
    );
  return (
    <>
      <div className="filter-row">
        <label title="Filtrar por data">
          <Funnel aria-hidden="true" />
          <select
            aria-label="Filtrar por data"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          >
            <option value="all">Filtrar</option>
            {periods.map((label, index) => (
              <option key={label} value={index}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label title="Ordenar veículos">
          <ArrowDownUp aria-hidden="true" />
          <select
            aria-label="Ordenar veículos"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="date">Ordenar por data</option>
            <option value="price">Menor lance</option>
          </select>
        </label>
      </div>
      <VehicleList
        vehicles={filtered}
        favoriteIds={favoriteIds}
        onFavorite={onFavorite}
      />
    </>
  );
}
export function CategoryCard({ group }) {
  return (
    <a
      className="category-card"
      href={`#group/${encodeURIComponent(group.id)}`}
    >
      {group.image ? (
        <img src={group.image} alt="" />
      ) : (
        <div className="category-icon">
          <CarFront />
        </div>
      )}
      <strong>{group.displayName || `${group.brand} ${group.model}`}</strong>
      <span>{categoryLabel(group)}</span>
      <b>
        Ver carros <ChevronRight />
      </b>
    </a>
  );
}
export const shortcuts = [
  ["cars", "Carros", CarFront],
  ["auctions", "Leilões", Gavel],
  ["favorites", "Favoritos", Star],
];
export const indicators = [
  ["today", "Carros disponíveis hoje", CarFront],
  ["today-auctions", "Leilões de hoje", Gavel],
  ["favorites", "Favoritos", Star],
  ["news", "Novidades", Bell],
];

export function VehicleDetail({ vehicle, favoriteIds, onFavorite, onExclude }) {
  const [tab, setTab] = useState("info");
  const [index, setIndex] = useState(0);
  const dialog = useRef(null);
  const exclusion = useRef(null);
  const exclusionTrigger = useRef(null);
  const cancelExclusion = useRef(null);
  const backdropPress = useRef(false);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [exclusionError, setExclusionError] = useState("");
  const count = vehicle.images?.length ?? 0;
  const shown = Math.min(index, count - 1);
  const originalUrl = lotUrl(vehicle.url, vehicle.source);

  function onExclusionBackdrop(event) {
    if (event.target !== event.currentTarget) return false;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    return event.clientX < left || event.clientX > right ||
      event.clientY < top || event.clientY > bottom;
  }

  const fields = [
    [
      "Ano/modelo",
      vehicle.yearManufacture && vehicle.yearModel
        ? `${vehicle.yearManufacture}/${vehicle.yearModel}`
        : vehicle.yearModel,
    ],
    ["Versão", vehicle.version],
    ["Motor", vehicle.engine],
    ["Câmbio", vehicle.transmission],
    ["Combustível", vehicle.fuel],
    ["Cor", vehicle.color],
    [
      "Quilometragem",
      vehicle.mileageKm == null
        ? null
        : `${vehicle.mileageKm.toLocaleString("pt-BR")} km`,
    ],
    ["Documentação", vehicle.document],
    ["Monta", vehicle.damage],
    ["Origem", vehicle.origin],
    ["Comitente", vehicle.seller],
    ["Chassi", vehicle.chassis],
    ["Funcionamento", vehicle.drivability],
    ["Chave", vehicle.keys],
    [
      "FIPE da fonte",
      vehicle.sourceFipeCents == null
        ? null
        : formatMoney(vehicle.sourceFipeCents),
    ],
    [
      "FIPE externa",
      vehicle.externalFipeCents == null
        ? null
        : formatMoney(vehicle.externalFipeCents),
    ],
  ];
  return (
    <div className="detail-layout">
      <div className="detail-media">
        {originalUrl ? (
          <a
            className="vehicle-lot-link"
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Link do veículo, abre em nova aba"
          >
            <Link2 aria-hidden="true" />
            <span>Link do veículo</span>
            <ExternalLink aria-hidden="true" />
          </a>
        ) : (
          <div className="vehicle-lot-link unavailable">
            <Link2 aria-hidden="true" />
            <span>Link do veículo</span>
            <small>Indisponível</small>
          </div>
        )}
        <div className={`gallery-main${count > 1 ? " has-gallery" : ""}`}>
          {count ? (
            <button
              className="gallery-open"
              onClick={() => dialog.current?.showModal()}
              aria-label="Ampliar fotografia"
            >
              <VehicleImage vehicle={vehicle} index={shown} />
              <span className="gallery-expand" aria-hidden="true">
                <Maximize />
              </span>
            </button>
          ) : (
            <VehicleImage vehicle={vehicle} />
          )}
          {!!count && (
            <span>
              {shown + 1} / {count}
            </span>
          )}
        </div>
        {count > 1 && (
          <div className="thumbs">
            {vehicle.images.map((url, i) => (
              <button
                key={url}
                aria-label={`Foto ${i + 1}`}
                aria-pressed={shown === i}
                onClick={() => setIndex(i)}
              >
                <VehicleImage vehicle={vehicle} index={i} />
              </button>
            ))}
          </div>
        )}
        {!!count && (
          <dialog
            className="image-dialog"
            ref={dialog}
            aria-label="Fotografia ampliada"
          >
            <button
              type="button"
              className="secondary"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              Fechar foto
            </button>
            <VehicleImage vehicle={vehicle} index={shown} />
          </dialog>
        )}
        {vehicle.illustrative && count > 0 && (
          <p className="gallery-caption">
            Imagens ilustrativas da demonstração
          </p>
        )}
      </div>
      <div className="detail-body">
        <div className="detail-title">
          <div>
            <h1>{vehicle.title}</h1>
            <p>
              {vehicle.yearManufacture || "—"} / {vehicle.yearModel || "—"}
            </p>
          </div>
          <div className="vehicle-detail-actions">
            <Favorite
              selected={favoriteIds.includes(vehicle.id)}
              onToggle={() => onFavorite(vehicle.id)}
              title={vehicle.title}
            />
            {onExclude && (
              <button
                className="icon-button remove-vehicle"
                type="button"
                aria-label="Excluir veículo"
                ref={exclusionTrigger}
                onClick={(event) => {
                  setExclusionError("");
                  // Safari pode abrir o diálogo sem focar o botão tocado.
                  event.currentTarget.focus({ preventScroll: true });
                  exclusion.current.showModal();
                  cancelExclusion.current.focus({ preventScroll: true });
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
        </div>
        {onExclude && (
          <dialog
            className="exclude-dialog"
            ref={exclusion}
            aria-labelledby="exclude-title"
            aria-describedby="exclude-warning"
            onCancel={(event) => {
              if (submitting.current) event.preventDefault();
            }}
            onClose={() => {
              backdropPress.current = false;
              exclusionTrigger.current?.focus({ preventScroll: true });
            }}
            onPointerDown={(event) => {
              backdropPress.current = onExclusionBackdrop(event);
            }}
            onPointerCancel={() => {
              backdropPress.current = false;
            }}
            onClick={(event) => {
              const cancel =
                backdropPress.current && onExclusionBackdrop(event);
              backdropPress.current = false;
              if (cancel && !submitting.current) event.currentTarget.close();
            }}
          >
            <span className="exclude-icon">
              <Trash2 />
            </span>
            <h2 id="exclude-title">Excluir veículo?</h2>
            <strong>
              {vehicle.title}
              {vehicle.yearModel ? ` ${vehicle.yearModel}` : ""}
            </strong>
            <p id="exclude-warning">
              Tem certeza? Este veículo será removido da sua lista e da seleção
              compartilhada de Gustavo e Salomão.
            </p>
            {exclusionError && <p role="alert">{exclusionError}</p>}
            <button
              type="button"
              className="exclude-confirm"
              disabled={pending}
              onClick={async () => {
                if (submitting.current) return;
                submitting.current = true;
                setPending(true);
                try {
                  await onExclude(vehicle);
                  exclusion.current?.close();
                } catch (error) {
                  setExclusionError(
                    error.message || "Não foi possível excluir o veículo.",
                  );
                } finally {
                  submitting.current = false;
                  setPending(false);
                }
              }}
            >
              {pending ? "Excluindo…" : "Sim, excluir veículo"}
            </button>
            <button
              type="button"
              className="secondary"
              ref={cancelExclusion}
              disabled={pending}
              onClick={() => exclusion.current.close()}
            >
              Cancelar
            </button>
          </dialog>
        )}
        <div className="detail-stats">
          <div>
            <small>Último lance observado</small>
            <strong>{formatMoney(vehicle.priceCents)}</strong>
            <small>
              {vehicle.observedAt
                ? fullDate(vehicle.observedAt)
                : "Horário indisponível"}
            </small>
          </div>
          <div>
            <small>
              <CalendarDays /> Leilão
            </small>
            <b>{fullDate(vehicle.auctionAt)}</b>
          </div>
        </div>
        <div className="detail-source">
          <b>
            <Gavel /> {sources[vehicle.source]}
          </b>
          <span className="detail-location">
            <MapPin />{" "}
            {[vehicle.city, vehicle.state].filter(Boolean).join(" – ") ||
              "Local indisponível"}
          </span>
          <span className="detail-document">
            <small>Documentação</small>
            <b>{vehicle.document || "Não informada"}</b>
          </span>
        </div>
        <div className="detail-tabs" role="group" aria-label="Seções da ficha">
          {[
            ["info", "Informações"],
            ["prices", "Histórico de preços"],
            ["event", "Evento"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === "info" && (
          <>
            <section className="panel details-panel">
              <h2>Especificações</h2>
              <dl>
                {fields.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value ?? "Não informado"}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="panel details-panel">
              <h2>Descrição original do anúncio</h2>
              <p className="original-description">
                {vehicle.description || "Descrição não fornecida pela fonte."}
              </p>
            </section>
          </>
        )}
        {tab === "prices" && (
          <section className="panel details-panel">
            <h2>Histórico de preços</h2>
            {vehicle.priceHistory?.length ? (
              <ul className="plain-list">
                {vehicle.priceHistory.map((price) => (
                  <li key={price.observedAt}>
                    <span>{fullDate(price.observedAt)}</span>
                    <b>{formatMoney(price.cents)}</b>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Sem observações de preço.</p>
            )}
          </section>
        )}
        {tab === "event" && (
          <section className="panel details-panel">
            <h2>Evento do leilão</h2>
            <dl>
              {[
                ["Identificador", vehicle.eventId],
                ["Lote/vaga", vehicle.lotPosition],
                ["Data e hora", fullDate(vehicle.auctionAt)],
                ["Hora local", hour(vehicle.auctionAt)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || "Não informado"}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
