import React from "react";
import {
  Bell,
  CalendarDays,
  CarFront,
  ChevronRight,
  Clock3,
  Star,
} from "lucide-react";
import {
  active,
  belongs,
  categoryLabel,
  dayDistance,
  periods,
  shortDayLabel,
  withinPeriod,
} from "./domain.js";
import {
  BottomNav,
  CategoryCard,
  Empty,
  FilterList,
  Header,
  indicators,
  SectionHeading,
  shortcuts,
  VehicleDetail,
  VehicleList,
} from "./ui.jsx";

function Home({ data, today, favorites, news }) {
  const count = [
    today.length,
    new Set(
      today
        .map(({ source, eventId }) => (eventId ? source + "/" + eventId : null))
        .filter(Boolean),
    ).size,
    favorites.length,
    news.length,
  ];
  return (
    <>
      <section className="hero">
        <div>
          <h1>
            Bem-vindo ao
            <br />
            GS Radar
          </h1>
          <p>
            Acompanhe seus carros
            <br className="hero-break" /> e leilões de forma fácil.
          </p>
          <span />
        </div>
        <img
          src={`${import.meta.env.BASE_URL}assets/dog.webp`}
          alt="Cachorro de gravata com as patas erguidas"
          fetchPriority="high"
        />
      </section>
      <div className="mobile-stats">
        {indicators.map(([target, label, Icon], i) => (
          <a key={label} href={`#${target}`} className={i === 2 ? "gold" : ""}>
            <span className="metric-icon">
              <Icon />
            </span>
            <span className="metric-copy">
              <span>{label}</span>
              <b>{count[i]}</b>
            </span>
          </a>
        ))}
      </div>
      <div className="mobile-shortcuts">
        {shortcuts.map(([target, label, Icon], i) => (
          <a
            key={target}
            href={`#${target}`}
            className={i === 0 ? "primary-shortcut" : i === 2 ? "gold" : ""}
          >
            <Icon />
            <strong>{label}</strong>
            <ChevronRight />
          </a>
        ))}
      </div>
      {data.session.demo && (
        <span className="demo-label">Modo demonstração</span>
      )}
    </>
  );
}

function AuctionDays({ vehicles }) {
  return (
    <>
      <SectionHeading
        icon={CalendarDays}
        title="Próximos leilões"
        text="Escolha o dia que deseja consultar."
      />
      <div className="mobile-days">
        {periods.map((label, index) => {
          const count = vehicles.filter((v) =>
            withinPeriod(v, String(index)),
          ).length;
          return (
            <a
              key={label}
              href={`#day/${index}`}
              className={index === 0 ? "is-today" : ""}
            >
              <span className="metric-icon">
                <CalendarDays />
              </span>
              <span>
                <strong>{label}</strong>
                <small>
                  {index === 7 ? "A partir de " : ""}
                  {shortDayLabel(index, index < 7)}
                </small>
              </span>
              <span className="day-count">
                <b>{count}</b>
                <small>{count === 1 ? "carro" : "carros"}</small>
              </span>
              <ChevronRight />
            </a>
          );
        })}
      </div>
    </>
  );
}

function FavoriteGroups({ today, other, awaiting, total, favorites, props }) {
  return (
    <>
      <SectionHeading
        icon={Star}
        title="Meus favoritos"
        text="Acompanhe os carros que você salvou."
      />
      <div className="favorite-groups">
        {[
          ["today", "Favoritos de hoje", "Leilões que acontecem hoje", today],
          ["future", "Favoritos de outros dias", "Próximos leilões", other],
          ...(awaiting.length
            ? [
                [
                  "awaiting",
                  "Aguardando agendamento",
                  "Veículos sem data confirmada",
                  awaiting,
                ],
              ]
            : []),
        ].map(([key, title, text, group]) => (
          <a
            href={`#favorite-group/${key}`}
            className={key === "today" ? "favorite-today" : ""}
            key={key}
          >
            <span className="metric-icon">
              <CalendarDays />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
              <b>
                {group.length} {group.length === 1 ? "carro" : "carros"}
              </b>
            </span>
            <ChevronRight />
          </a>
        ))}
      </div>
      <div className="favorite-total">
        <Star />
        <strong>Total de favoritos</strong>
        <span>
          {total} {total === 1 ? "carro" : "carros"}
        </span>
      </div>
      <h2 className="recent-title">Últimos favoritos salvos</h2>
      <VehicleList
        vehicles={favorites.slice(0, 4)}
        {...props}
        reason="Use a estrela para salvar um carro."
      />
    </>
  );
}

export function Mobile({ route, item, data, onFavorite, onLogout }) {
  const opportunities = data.vehicles.filter((vehicle) => active(vehicle));
  const favorites = data.favoriteIds
    .map((id) => data.vehicles.find((vehicle) => vehicle.id === id))
    .filter((v) => v && !v.discarded);
  const today = opportunities.filter((v) => dayDistance(v.auctionAt) === 0);
  const news = opportunities.filter((v) => v.isNew);
  const favoritesToday = favorites.filter(
    (v) => active(v) && dayDistance(v.auctionAt) === 0,
  );
  const favoritesFuture = favorites.filter(
    (v) => active(v) && dayDistance(v.auctionAt) > 0,
  );
  const awaiting = favorites.filter(
    (v) => !v.auctionAt && v.status !== "excluded",
  );
  const props = { favoriteIds: data.favoriteIds, onFavorite };
  let tab =
    {
      group: "cars",
      lot: "cars",
      day: "auctions",
      "favorite-group": "favorites",
    }[route] || route;
  if (!["home", "cars", "auctions", "favorites"].includes(tab)) tab = "home";
  let content;
  if (route === "home")
    content = (
      <Home data={data} today={today} favorites={favorites} news={news} />
    );
  else if (route === "cars")
    content = (
      <>
        <SectionHeading
          icon={CarFront}
          title="Carros por modelo"
          text="Escolha o modelo e a faixa de anos."
        />
        {data.groups.length ? (
          <div className="category-grid">
            {data.groups.map((group) => (
              <CategoryCard key={group.id} group={group} />
            ))}
          </div>
        ) : (
          <Empty title="Nenhuma categoria configurada" />
        )}
      </>
    );
  else if (route === "group") {
    const group = data.groups.find((g) => g.id === item);
    const vehicles = group
      ? opportunities.filter((v) => belongs(v, group))
      : [];
    content = group ? (
      <>
        <SectionHeading
          icon={CarFront}
          title={`${group.brand} ${group.model}`}
          text={`${categoryLabel(group)} · ${vehicles.length} ${vehicles.length === 1 ? "carro encontrado" : "carros encontrados"}`}
        />
        <FilterList key={group.id} vehicles={vehicles} {...props} />
      </>
    ) : (
      <Empty title="Categoria indisponível" />
    );
  } else if (route === "auctions")
    content = <AuctionDays vehicles={opportunities} />;
  else if (route === "favorites")
    content = (
      <FavoriteGroups
        today={favoritesToday}
        other={favoritesFuture}
        awaiting={awaiting}
        total={favorites.length}
        favorites={favorites}
        props={props}
      />
    );
  else if (route === "lot") {
    const vehicle = data.vehicles.find((v) => v.id === item);
    content = vehicle ? (
      <VehicleDetail key={item} vehicle={vehicle} {...props} />
    ) : (
      <Empty title="Veículo indisponível" />
    );
  } else {
    const options = {
      today: ["Carros de hoje", today],
      news: ["Novidades", news],
      notifications: ["Notificações", news],
      day: [
        periods[Number(item)] || "Leilões",
        opportunities.filter((v) => withinPeriod(v, item)),
      ],
      "favorite-group":
        item === "today"
          ? ["Favoritos de hoje", favoritesToday]
          : item === "future"
            ? ["Favoritos de outros dias", favoritesFuture]
            : ["Aguardando agendamento", awaiting],
    };
    const [title, vehicles] = options[route] || ["Carros", opportunities];
    const sorted = [...vehicles].sort((a, b) =>
      String(a.auctionAt).localeCompare(String(b.auctionAt)),
    );
    const byCategory =
      route === "day"
        ? data.groups
            .map((group) => ({
              group,
              vehicles: sorted.filter((vehicle) => belongs(vehicle, group)),
            }))
            .filter((entry) => entry.vehicles.length)
        : [];
    content = (
      <>
        <SectionHeading
          icon={
            route === "notifications" || route === "news"
              ? Bell
              : route === "favorite-group"
                ? Star
                : Clock3
          }
          title={title}
          text={
            route === "day" && periods[Number(item)]
              ? shortDayLabel(Number(item))
              : ""
          }
        />
        {byCategory.length ? (
          byCategory.map(({ group, vehicles: matches }) => (
            <section className="day-group" key={group.id}>
              <h2>
                {group.brand} {group.model}{" "}
                <small>{categoryLabel(group)}</small>
              </h2>
              <VehicleList vehicles={matches} {...props} />
            </section>
          ))
        ) : (
          <VehicleList vehicles={sorted} {...props} />
        )}
      </>
    );
  }
  return (
    <div className="mobile-shell">
      <Header route={route} hasNews={news.length > 0} />
      <main className="mobile-content" id="conteudo" tabIndex={-1}>
        {content}
        {route === "notifications" && !data.session.demo && (
          <button className="secondary" onClick={onLogout}>
            Sair da conta
          </button>
        )}
      </main>
      <BottomNav tab={tab} />
    </div>
  );
}
