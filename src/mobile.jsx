import React from "react";
import bierbaumChopp from "./assets/favorites/bierbaum-chopp.png";
import therezopolisJade from "./assets/favorites/therezopolis-jade.png";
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
  auctionEvents,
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
import {
  AllVehicles,
  EventLots,
  EventsToday,
} from "./mobile-opportunities.jsx";

function Home({ data, today, events, favorites, news }) {
  const count = [today.length, events.length, favorites.length, news.length];
  return (
    <>
      <a
        className="hero"
        href="#all-vehicles"
        aria-label="Bem-vindo ao GS Radar, ver todos os veículos"
      >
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
      </a>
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

function FavoriteGroups({ today, other }) {
  return (
    <>
      <div className="favorites-heading">
        <h1>
          <Star /> Meus favoritos
        </h1>
        <p>Acompanhe os carros que você salvou.</p>
      </div>
      <div className="favorites-feature">
        {[
          [
            "today",
            <>
              Favoritos <br />
              de hoje
            </>,
            <>
              Leilões que <br />
              acontecem hoje
            </>,
            today.length,
            bierbaumChopp,
          ],
          [
            "future",
            <>
              Favoritos <br />
              de outros <br />
              dias
            </>,
            "Próximos leilões",
            other.length,
            therezopolisJade,
          ],
        ].map(([key, title, subtitle, count, art]) => (
          <a
            className={`favorite-feature ${key}`}
            href={`#favorite-group/${key}`}
            key={key}
          >
            <img className="favorite-art" src={art} alt="" />
            <div className="favorite-feature-copy">
              <strong>{title}</strong>
              <small>{subtitle}</small>
              <span>
                <CarFront />{" "}
                <b>
                  {count} {count === 1 ? "carro" : "carros"}
                </b>{" "}
                <ChevronRight />
              </span>
            </div>
          </a>
        ))}
      </div>
    </>
  );
}

export function Mobile({ route, item, data, onFavorite, onLogout, onExclude }) {
  const opportunities = data.vehicles.filter((vehicle) => active(vehicle));
  const favorites = data.favoriteIds
    .map((id) => data.vehicles.find((vehicle) => vehicle.id === id))
    .filter((v) => v && !v.discarded);
  const today = opportunities.filter((v) => dayDistance(v.auctionAt) === 0);
  const news = opportunities.filter((v) => v.isNew);
  const events = auctionEvents(today, data.favoriteIds);
  const groups = data.groups.filter(
    (g) => g.enabled !== 0 && g.enabled !== false,
  );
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
      "all-vehicles": "home",
      "today-auctions": "home",
      event: "home",
      lot: "cars",
      day: "auctions",
      "favorite-group": "favorites",
    }[route] || route;
  if (!["home", "cars", "auctions", "favorites"].includes(tab)) tab = "home";
  let content;
  if (route === "home")
    content = (
      <Home
        data={data}
        today={today}
        events={events}
        favorites={favoritesToday.concat(favoritesFuture)}
        news={news}
      />
    );
  else if (route === "all-vehicles")
    content = <AllVehicles vehicles={opportunities} {...props} />;
  else if (route === "today-auctions")
    content = <EventsToday events={events} />;
  else if (route === "event")
    content = (
      <EventLots event={events.find((event) => event.id === item)} {...props} />
    );
  else if (route === "cars")
    content = (
      <>
        <SectionHeading
          icon={CarFront}
          title="Carros por modelo"
          text="Escolha o modelo e a faixa de anos."
        />
        {groups.length ? (
          <div className="category-grid">
            {groups.map((group) => (
              <CategoryCard key={group.id} group={group} />
            ))}
          </div>
        ) : (
          <Empty title="Nenhuma categoria configurada" />
        )}
      </>
    );
  else if (route === "group") {
    const group = groups.find((g) => g.id === item);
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
    content = <FavoriteGroups today={favoritesToday} other={favoritesFuture} />;
  else if (route === "lot") {
    const vehicle = data.vehicles.find((v) => v.id === item);
    content =
      vehicle && !vehicle.discarded ? (
        <VehicleDetail
          key={item}
          vehicle={vehicle}
          onExclude={
            data.session.canExclude && active(vehicle) ? onExclude : undefined
          }
          {...props}
        />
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
        ? groups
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
        {route === "favorite-group" &&
          item === "future" &&
          awaiting.length > 0 && (
            <a className="secondary" href="#favorite-group/awaiting">
              Favoritos aguardando agendamento
            </a>
          )}
      </>
    );
  }
  return (
    <div
      className={`mobile-shell${route === "favorites" ? " mobile-neon favorites-screen" : route === "today-auctions" ? " mobile-neon" : ""}`}
    >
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
