import React, { useEffect, useState } from "react";
import {
  Activity,
  Archive,
  Bell,
  CalendarDays,
  CarFront,
  ChevronRight,
  Clock3,
  Gavel,
  House,
  Layers,
  List,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Star,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
import {
  active,
  belongs,
  categoryLabel,
  dayDistance,
  dayLabel,
  formatMoney,
  fullDate,
  hour,
  normalized,
  periods,
  sources,
} from "./domain.js";
import {
  Brand,
  Empty,
  Favorite,
  Notice,
  SectionHeading,
  VehicleDetail,
  VehicleImage,
  VehicleList,
} from "./ui.jsx";

const sidebar = [
  ["home", "Dashboard", House],
  ["auctions", "Calendário", CalendarDays],
  ["cars", "Veículos monitorados", CarFront],
  ["favorites", "Favoritos", Star],
  ["discarded", "Descartados", Trash2],
  ["pending", "Pendentes", Clock3],
  ["history", "Leilões anteriores", Archive],
  ["rankings", "Rankings", Trophy],
  ["automations", "Automações", Zap],
  ["settings", "Configurações", Settings],
];
const chip = {
  eligible: "Em monitoramento",
  pending: "Pendente",
  excluded: "Fora dos critérios",
  closed: "Encerrado",
};

function Stat({ icon: Icon, label, value, tone = "", hint }) {
  return (
    <div className={`stat panel ${tone}`}>
      <span className="metric-icon">
        <Icon />
      </span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );
}
function dayEvents(vehicles, day) {
  const events = new Map();
  for (const lot of vehicles.filter((v) => dayDistance(v.auctionAt) === day)) {
    const key = lot.eventId
      ? lot.source + "/" + lot.eventId
      : lot.source + "/unknown";
    if (!events.has(key))
      events.set(key, {
        source: lot.source,
        city: lot.city,
        state: lot.state,
        date: lot.auctionAt,
        count: 0,
        verified: !!lot.eventId,
      });
    events.get(key).count++;
  }
  return [...events.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );
}
function Calendar({ opportunities, selected, setSelected, full = false }) {
  const [week, setWeek] = useState(full);
  const [anchor, setAnchor] = useState(0);
  const days = Array.from({ length: week ? 7 : 4 }, (_, i) => anchor + i);
  return (
    <section className="panel calendar-panel">
      <div className="panel-heading">
        <h2>
          <CalendarDays /> Calendário de leilões
        </h2>
        <div className="segments">
          <button
            aria-pressed={!week}
            onClick={() => {
              setWeek(false);
              setAnchor(0);
            }}
          >
            Por dia
          </button>
          <button aria-pressed={week} onClick={() => setWeek(true)}>
            Por semana
          </button>
          {week && (
            <>
              <button
                onClick={() => setAnchor(Math.max(0, anchor - 7))}
                disabled={!anchor}
              >
                Anterior
              </button>
              <button onClick={() => setAnchor(anchor + 7)}>Próxima</button>
            </>
          )}
        </div>
      </div>
      <div className="calendar-grid">
        {days.map((day) => {
          const events = dayEvents(opportunities, day);
          return (
            <button
              key={day}
              className={
                selected === day ? "calendar-day selected" : "calendar-day"
              }
              onClick={() => setSelected(day)}
              aria-pressed={selected === day}
            >
              <div className="calendar-date">
                <span>
                  <b>
                    {periods[day] && day < 2
                      ? periods[day]
                      : dayLabel(day).split(",")[0]}
                  </b>
                  <small>{dayLabel(day)}</small>
                </span>
                <em>{events.filter((e) => e.verified).length} eventos</em>
              </div>
              {events.length ? (
                events.slice(0, 4).map((event, i) => (
                  <div className="calendar-event" key={i}>
                    <Gavel />
                    <span>
                      <b>{sources[event.source]}</b>
                      <small>
                        {event.verified ? hour(event.date) : "Evento pendente"}
                        {event.city ? ` · ${event.city} – ${event.state}` : ""}
                      </small>
                    </span>
                    <b>{event.count} carros</b>
                  </div>
                ))
              ) : (
                <p className="quiet">0 carros</p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function VehicleTable({
  vehicles,
  data,
  onFavorite,
  selected = [],
  onSelect,
  onDiscard,
}) {
  if (!vehicles.length)
    return (
      <Empty description="Ajuste os filtros ou aguarde uma sincronização autorizada." />
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {onSelect && (
              <th scope="col">
                <span className="sr-only">Comparar</span>
              </th>
            )}
            {[
              "Veículo",
              "Ano",
              "Fonte / evento",
              "Leilão",
              "Local",
              "Último lance",
              "Situação",
              "Favorito",
              ...(onDiscard ? ["Ações"] : []),
            ].map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {vehicles.map((lot) => (
            <tr key={lot.id}>
              {onSelect && (
                <td>
                  <input
                    type="checkbox"
                    checked={selected.includes(lot.id)}
                    onChange={() => onSelect(lot.id)}
                    aria-label={`Comparar ${lot.title} ${lot.yearModel || ""}`}
                  />
                </td>
              )}
              <td>
                <a
                  className="table-vehicle"
                  href={`#lot/${encodeURIComponent(lot.id)}`}
                >
                  <VehicleImage vehicle={lot} />
                  <span>
                    <b>{lot.title}</b>
                    <small>
                      {[lot.engine, lot.transmission]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                </a>
              </td>
              <td>{lot.yearModel || "—"}</td>
              <td>
                <b>{sources[lot.source]}</b>
                <small>
                  {lot.eventId && !data.session.demo ? lot.eventId : ""}
                </small>
              </td>
              <td>{fullDate(lot.auctionAt)}</td>
              <td>
                {[lot.city, lot.state].filter(Boolean).join(" – ") || "—"}
              </td>
              <td className="money">{formatMoney(lot.priceCents)}</td>
              <td>
                <span className={`status ${lot.status}`}>
                  {lot.discarded
                    ? "Descartado"
                    : chip[lot.status] || lot.status}
                </span>
              </td>
              <td>
                <Favorite
                  selected={data.favoriteIds.includes(lot.id)}
                  title={lot.title}
                  onToggle={() => onFavorite(lot.id)}
                />
              </td>
              {onDiscard && (
                <td>
                  <button
                    className="table-action"
                    onClick={() => onDiscard(lot)}
                  >
                    {lot.discarded ? "Restaurar" : "Descartar"}
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Overview({ data, opportunities, full, onFavorite }) {
  const [selected, setSelected] = useState(0);
  const today = opportunities.filter((v) => dayDistance(v.auctionAt) === 0);
  const events = dayEvents(opportunities, selected);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{full ? "Calendário" : "Dashboard"}</h1>
          <p>
            {full
              ? "Eventos e veículos por dia"
              : "Acompanhe seus veículos e os próximos leilões."}
          </p>
        </div>
        <a className="secondary" href="#automations">
          <RefreshCw /> Sincronizações
        </a>
      </div>
      <div className="group-strip panel">
        <CarFront />
        <strong>Modelos monitorados</strong>
        {data.groups.map((group) => (
          <a key={group.id} href={`#group/${group.id}`}>
            {group.brand} {group.model} · {categoryLabel(group)}
          </a>
        ))}
      </div>
      {!full && (
        <div className="desktop-stats">
          <Stat
            icon={CarFront}
            label="Veículos disponíveis"
            value={opportunities.length}
          />
          <Stat
            icon={CalendarDays}
            label="Oportunidades de hoje"
            value={today.length}
          />
          <Stat
            icon={Star}
            label="Favoritos"
            value={data.favoriteIds.length}
            tone="gold"
          />
          <Stat
            icon={RefreshCw}
            label="Sincronizações"
            value={data.runs.filter((run) => run.state === "done").length}
            tone="green"
          />
        </div>
      )}
      <Calendar
        opportunities={opportunities}
        selected={selected}
        setSelected={setSelected}
        full={full}
      />
      <div className="dashboard-lower">
        <section className="panel">
          <div className="panel-heading">
            <h2>
              <CarFront /> Oportunidades ·{" "}
              {selected === 0 ? "Hoje" : dayLabel(selected)}
            </h2>
            <a href="#cars">
              Ver veículos <ChevronRight />
            </a>
          </div>
          <VehicleTable
            vehicles={opportunities.filter(
              (v) => dayDistance(v.auctionAt) === selected,
            )}
            data={data}
            onFavorite={onFavorite}
          />
        </section>
        <aside className="panel events-panel">
          <div className="panel-heading">
            <h2>
              <CalendarDays /> Eventos do dia
            </h2>
          </div>
          {events.length ? (
            events.map((event, i) => (
              <div key={i}>
                <Gavel />
                <span>
                  <b>{sources[event.source]}</b>
                  <small>
                    {event.count} veículos ·{" "}
                    {event.verified ? hour(event.date) : "Horário a conferir"}
                  </small>
                </span>
              </div>
            ))
          ) : (
            <Empty title="Sem eventos" />
          )}
          <div className="panel-heading">
            <h2>
              <Layers /> Fontes monitoradas
            </h2>
          </div>
          <div className="source-summary">
            {data.integrations.map((source) => (
              <a key={source.source} href="#automations">
                {sources[source.source]}
              </a>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
function Inventory({ data, records, title, query, onFavorite, onDiscard }) {
  const [filter, setFilter] = useState("all");
  const [order, setOrder] = useState("date");
  const [view, setView] = useState("table");
  const [selected, setSelected] = useState([]);
  const [comparing, setComparing] = useState(false);
  const vehicles = records
    .filter(
      (v) =>
        (filter === "all" || v.source === filter) &&
        normalized(
          [
            v.title,
            v.externalId,
            v.description,
            v.city,
            v.state,
            sources[v.source],
          ].join(" "),
        ).includes(normalized(query)),
    )
    .sort((a, b) =>
      order === "price"
        ? (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity)
        : String(a.auctionAt || "z").localeCompare(String(b.auctionAt || "z")),
    );
  const compare = records.filter((v) => selected.includes(v.id));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>
            {vehicles.length} {vehicles.length === 1 ? "veículo" : "veículos"}
          </p>
        </div>
        {onDiscard && (
          <a className="primary" href="#settings">
            <Plus /> Novo monitoramento
          </a>
        )}
      </div>
      {title === "Pendentes" && vehicles.length > 0 && (
        <Notice message="Confira a classificação ou outros campos ausentes antes de usar a ficha para decidir." />
      )}
      <section className="panel">
        <div className="inventory-controls">
          <label>
            Fonte
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">Todas as fontes</option>
              {Object.entries(sources).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ordenar
            <select
              value={order}
              onChange={(event) => setOrder(event.target.value)}
            >
              <option value="date">Data do leilão</option>
              <option value="price">Menor lance</option>
            </select>
          </label>
          <div className="segments">
            <button
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
            >
              <List /> Lista
            </button>
            <button
              aria-pressed={view === "cards"}
              onClick={() => setView("cards")}
            >
              <Layers /> Cards
            </button>
          </div>
          <button
            className="secondary"
            onClick={() => setComparing(!comparing)}
            disabled={compare.length < 2}
          >
            Comparar ({compare.length})
          </button>
        </div>
        {comparing && compare.length > 1 && (
          <div className="compare-grid">
            {compare.map((v) => (
              <div key={v.id}>
                <strong>
                  {v.title} · {v.yearModel || "—"}
                </strong>
                <span>{sources[v.source]}</span>
                <b>{formatMoney(v.priceCents)}</b>
                <small>{v.damage || "Monta não informada"}</small>
              </div>
            ))}
          </div>
        )}
        {view === "table" ? (
          <VehicleTable
            data={data}
            vehicles={vehicles}
            onFavorite={onFavorite}
            selected={selected}
            onSelect={(id) =>
              setSelected((prev) =>
                prev.includes(id)
                  ? prev.filter((value) => value !== id)
                  : [...prev, id],
              )
            }
            onDiscard={title === "Descartados" ? onDiscard : undefined}
          />
        ) : (
          <VehicleList
            vehicles={vehicles}
            favoriteIds={data.favoriteIds}
            onFavorite={onFavorite}
          />
        )}
      </section>
    </>
  );
}
function Automations({ data, action }) {
  const [alerts, setAlerts] = useState([]);
  useEffect(() => {
    if (data.session.demo) return;
    let current = true;
    fetch("/api/admin/budget-alerts")
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (current && body) setAlerts(body.alerts);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [data.session.demo, data.budget?.observedAt]);
  const pending = data.runs.find((run) =>
    ["reserving", "running", "importing", "unknown"].includes(run.state),
  );
  const configured = data.policy?.configured ?? 5000000;
  const projected = data.runs.find((run) => Number.isInteger(run.spent))?.spent;
  const dollars = (micros) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "USD",
    }).format(micros / 1e6);
  const usage =
    data.budget && data.budget.included > 0
      ? (data.budget.used / data.budget.included) * 100
      : null;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Central de automações</h1>
          <p>Integrações, execução e controle financeiro</p>
        </div>
        {data.session.demo ? (
          <span className="status">Execução indisponível na demonstração</span>
        ) : (
          <button
            className="secondary"
            onClick={() =>
              action(
                pending ? "/api/admin/sync/reconcile" : "/api/admin/sync",
                {},
              )
            }
          >
            <RefreshCw />{" "}
            {pending ? "Verificar execução" : "Sincronizar Copart"}
          </button>
        )}
      </div>
      <div className="desktop-stats">
        <Stat
          icon={Layers}
          label="Fontes cadastradas"
          value={data.integrations.length}
        />
        <Stat
          icon={Activity}
          label="Execuções concluídas"
          value={data.runs.filter((r) => r.state === "done").length}
        />
        <Stat icon={Clock3} label="Em andamento" value={pending ? 1 : 0} />
      </div>
      <div className="dashboard-lower">
        <section className="panel">
          <div className="panel-heading">
            <h2>
              <Layers /> Integrações monitoradas
            </h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fonte</th>
                  <th>Situação</th>
                  <th>Última coleta útil</th>
                  <th>Última tentativa</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {data.integrations.map((row) => (
                  <tr key={row.source}>
                    <td>
                      <b>{sources[row.source]}</b>
                    </td>
                    <td>
                      <span className="status">
                        {row.paused ? "Pausada" : row.status}
                      </span>
                    </td>
                    <td>{row.syncedAt ? fullDate(row.syncedAt) : "—"}</td>
                    <td>{row.attemptedAt ? fullDate(row.attemptedAt) : "—"}</td>
                    <td>
                      {row.source === "copart" && !data.session.demo ? (
                        <button
                          className="table-action"
                          onClick={() =>
                            action("/api/admin/integrations/pause", {
                              source: "copart",
                              paused: !row.paused,
                            })
                          }
                        >
                          {row.paused ? "Retomar" : "Pausar"}
                        </button>
                      ) : data.httpDiagnostics?.includes(row.source) ? (
                        <button
                          className="table-action"
                          onClick={() =>
                            action("/api/admin/diagnostics", {
                              source: row.source,
                            })
                          }
                        >
                          Testar HTTP
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel details-panel">
          <h2>Proteção financeira</h2>
          <p>Coleta a cada 24 h. Custo adicional autorizado de R$ 0,00.</p>
          <dl>
            <div>
              <dt>Franquia gratuita</dt>
              <dd>{dollars(data.policy?.approved ?? 5000000)}</dd>
            </div>
            <div>
              <dt>Bloqueio preventivo</dt>
              <dd>{dollars(Math.floor(configured * 0.8))}</dd>
            </div>
            <div>
              <dt>Reserva de segurança</dt>
              <dd>{dollars(Math.ceil(configured * 0.2))}</dd>
            </div>
            {projected != null && (
              <div>
                <dt>Projeção em 30 dias pelo último custo</dt>
                <dd>{dollars(projected * 30)}</dd>
              </div>
            )}
          </dl>
          {!data.session.demo && (
            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                void action("/api/admin/budget", {
                  amountMicros: Math.round(
                    Number(new FormData(e.currentTarget).get("amount")) * 1e6,
                  ),
                });
              }}
            >
              <label>
                Limite mensal (US$)
                <input
                  name="amount"
                  type="number"
                  min="0.01"
                  max="5"
                  step="0.01"
                  defaultValue={configured / 1e6}
                  required
                />
              </label>
              <button className="secondary">Salvar limite</button>
            </form>
          )}
          {usage === null ? (
            <p className="budget-text">
              Franquia da conta aguardando verificação.
            </p>
          ) : (
            <div className="budget-meter">
              <div>
                <b>{usage.toFixed(1).replace(".", ",")}% da franquia</b>
                <small>{fullDate(data.budget.observedAt)}</small>
              </div>
              <progress
                value={Math.min(usage, 100)}
                max={100}
                aria-label="Consumo da franquia Apify"
              />
            </div>
          )}
          <dl>
            {[
              ["50%", "Alerta de projeção"],
              ["70%", "Prioridade para a Copart"],
              ["80%", "Novas execuções bloqueadas"],
            ].map(([value, label]) => (
              <div key={value}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      {!!alerts.length && (
        <section className="panel details-panel">
          <h2>Alertas de consumo</h2>
          <ul className="plain-list">
            {alerts.map((alert) => (
              <li key={alert.id}>
                <b>{alert.message}</b>
                <span>{fullDate(alert.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="panel">
        <div className="panel-heading">
          <h2>
            <Clock3 /> Histórico de execuções
          </h2>
        </div>
        {data.runs.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Fonte</th>
                  <th>Estado</th>
                  <th>Resultados</th>
                  <th>Cobertura</th>
                </tr>
              </thead>
              <tbody>
                {data.runs.map((run) => (
                  <tr key={run.id}>
                    <td>{fullDate(run.startedAt)}</td>
                    <td>
                      {(run.scope?.length ? run.scope : [run.source])
                        .map((source) => sources[source])
                        .join(" · ")}
                    </td>
                    <td>
                      {{
                        reserving: "Reservada",
                        running: "Em execução",
                        importing: "Importando",
                        unknown: "Requer conferência",
                        done: "Concluída",
                        failed: "Falhou",
                      }[run.state] || run.state}
                    </td>
                    <td>{run.results ?? "—"}</td>
                    <td>
                      {run.coverage === "limit"
                        ? `Parcial · teto de ${run.limitItems} registros · segmentos restantes não informados pela origem`
                        : run.coverage === "source_failed"
                          ? `Parcial · falha em ${run.issue
                              .split(",")
                              .map((source) => sources[source])
                              .filter(Boolean)
                              .join(", ")}`
                          : run.coverage === "actor_dataset"
                            ? "Dataset importado · cobertura externa a confirmar"
                            : run.coverage === "failed"
                              ? `Falha · ${run.issue || "motivo indisponível"}`
                              : run.coverage === "importing"
                                ? `Importação parcial · ${run.imported} registros lidos`
                                : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Nenhuma execução registrada" />
        )}
      </section>
    </>
  );
}
function SettingsPage({ data, action }) {
  const [editing, setEditing] = useState("");
  const selected = data.groups.find((group) => group.id === editing);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Configurações</h1>
          <p>Modelos monitorados e acesso ao GS Radar</p>
        </div>
      </div>
      <div className="dashboard-lower">
        <section className="panel details-panel">
          <h2>Modelos monitorados</h2>
          <ul className="plain-list">
            {data.groups.map((group) => {
              const matches = data.vehicles.filter(
                (v) => belongs(v, group) && active(v),
              );
              const apifyLots = matches.filter(
                (v) => v.source === "copart" || v.source === "sodre",
              ).length;
              const estimate = new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "USD",
              }).format(apifyLots * 0.003 * 30);
              return (
                <li key={group.id}>
                  <b>{group.displayName || `${group.brand} ${group.model}`}</b>
                  <span>
                    {categoryLabel(group)} ·{" "}
                    {group.enabled === 0 ? "Inativa" : "Ativa"} ·{" "}
                    {matches.length} veículos
                  </span>
                  {apifyLots > 0 && (
                    <small>
                      Estimativa Apify para 30 coletas com esse volume:{" "}
                      {estimate}
                    </small>
                  )}
                  <button
                    className="table-action"
                    onClick={() => setEditing(group.id)}
                  >
                    Editar
                  </button>
                </li>
              );
            })}
          </ul>
          <form
            key={editing}
            className="admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              action("/api/admin/groups", {
                id: selected?.id,
                displayName: form.get("displayName"),
                image: form.get("image"),
                sortOrder: Number(form.get("sortOrder")),
                enabled: form.has("enabled"),
                includeNextYear: form.has("includeNextYear"),
                sources: form.getAll("sources"),
                brand: form.get("brand"),
                model: form.get("model"),
                yearMin: +form.get("yearMin"),
                yearMax: form.get("yearMax") ? +form.get("yearMax") : null,
              });
            }}
          >
            <label>
              Marca
              <input
                name="brand"
                required
                maxLength={50}
                defaultValue={selected?.brand}
              />
            </label>
            <label>
              Modelo
              <input
                name="model"
                required
                maxLength={50}
                defaultValue={selected?.model}
              />
            </label>
            <label>
              Ano mínimo
              <input
                name="yearMin"
                defaultValue={selected?.yearMin}
                type="number"
                required
                min="1900"
                max="2100"
              />
            </label>
            <label>
              Ano máximo
              <input
                name="yearMax"
                type="number"
                min="1900"
                max="2100"
                defaultValue={selected?.yearMax || ""}
              />
            </label>
            <label>
              Nome de apresentação
              <input
                name="displayName"
                maxLength={80}
                defaultValue={selected?.displayName || ""}
              />
            </label>
            <label>
              Imagem representativa
              <input
                name="image"
                maxLength={1500}
                defaultValue={selected?.image || ""}
              />
            </label>
            <label>
              Ordem
              <input
                name="sortOrder"
                type="number"
                min="0"
                max="9999"
                defaultValue={selected?.sortOrder ?? 0}
                required
              />
            </label>
            <label>
              Fontes permitidas
              <select
                name="sources"
                multiple
                defaultValue={selected?.sources || []}
              >
                {Object.entries(sources).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>
                <input
                  name="enabled"
                  type="checkbox"
                  defaultChecked={selected?.enabled !== 0}
                />{" "}
                Categoria ativa
              </span>
            </label>
            <label>
              <span>
                <input
                  name="includeNextYear"
                  type="checkbox"
                  defaultChecked={Boolean(selected?.includeNextYear)}
                />{" "}
                Incluir o próximo ano-modelo
              </span>
            </label>
            <button className="primary">
              <Plus /> {selected ? "Salvar categoria" : "Cadastrar categoria"}
            </button>
            {selected && (
              <button
                type="button"
                className="secondary"
                onClick={() => setEditing("")}
              >
                Nova categoria
              </button>
            )}
          </form>
        </section>
        <section className="panel details-panel">
          <h2>Autorizar conta Google</h2>
          <form
            className="admin-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              action("/api/admin/users", {
                email: form.get("email"),
                enabled: form.get("enabled") === "true",
              });
            }}
          >
            <label>
              E-mail
              <input name="email" type="email" maxLength={254} required />
            </label>
            <label>
              Acesso
              <select name="enabled">
                <option value="true">Autorizar</option>
                <option value="false">Revogar</option>
              </select>
            </label>
            <button className="primary">Salvar acesso</button>
          </form>
        </section>
      </div>
    </>
  );
}
function ExclusionHistory({ data }) {
  const [history, setHistory] = useState([]);
  const [actor, setActor] = useState("");
  useEffect(() => {
    if (data.session.demo) return;
    let current = true;
    fetch("/api/admin/exclusions")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((body) => {
        if (current) setHistory(body.history);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [data.vehicles, data.session.demo]);
  const entries = data.session.demo
    ? data.vehicles
        .filter((v) => v.discarded)
        .map((v) => ({
          id: v.id,
          title: v.title,
          source: v.source,
          externalId: v.externalId,
          eventId: v.eventId,
          action: "vehicle_discard",
          actor: v.excludedBy || "Demonstração",
          changedAt: v.excludedAt,
          excluded: true,
        }))
    : history;
  const names = [
    ...new Set(entries.map((entry) => entry.actor).filter(Boolean)),
  ];
  const matching = entries.filter((entry) => !actor || entry.actor === actor);
  return (
    <section className="panel details-panel">
      <h2>Histórico de exclusões compartilhadas</h2>
      <label className="audit-filter">
        Responsável{" "}
        <select value={actor} onChange={(e) => setActor(e.target.value)}>
          <option value="">Todos</option>
          {names.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      {matching.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Veículo</th>
                <th>Fonte / lote</th>
                <th>Evento</th>
                <th>Data</th>
                <th>Registro</th>
                <th>Situação atual</th>
              </tr>
            </thead>
            <tbody>
              {matching.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.title || "Veículo"}</td>
                  <td>
                    {sources[entry.source]} · {entry.externalId}
                  </td>
                  <td>{entry.eventId || "—"}</td>
                  <td>{entry.changedAt ? fullDate(entry.changedAt) : "—"}</td>
                  <td>
                    {entry.action === "vehicle_restore"
                      ? "Restaurado"
                      : "Excluído"}{" "}
                    por {entry.actor || "usuário não identificado"}
                  </td>
                  <td>{entry.excluded ? "Excluído" : "Restaurado"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="Nenhuma exclusão registrada" />
      )}
    </section>
  );
}

function History({ data, route, query, onFavorite }) {
  const archived = data.vehicles.filter((v) => v.status === "closed");
  const confirmed = archived.filter(
    (v) => v.result === "sold" && Number.isInteger(v.salePriceCents),
  );
  const average = confirmed.length
    ? Math.round(
        confirmed.reduce((sum, v) => sum + v.salePriceCents, 0) /
          confirmed.length,
      )
    : null;
  const records =
    route === "rankings"
      ? [...confirmed].sort((a, b) => b.salePriceCents - a.salePriceCents)
      : archived;
  return (
    <>
      <div className="desktop-stats">
        <Stat icon={Archive} label="Lotes encerrados" value={archived.length} />
        <Stat
          icon={Trophy}
          label="Vendas confirmadas"
          value={confirmed.length}
        />
        <Stat
          icon={Activity}
          label="Preço médio confirmado"
          value={average == null ? "—" : formatMoney(average)}
        />
      </div>
      <Inventory
        data={data}
        records={records}
        title={
          route === "rankings"
            ? "Ranking de vendas confirmadas"
            : "Leilões anteriores"
        }
        query={query}
        onFavorite={onFavorite}
      />
    </>
  );
}

export function Desktop({
  route,
  item,
  data,
  onFavorite,
  onDiscard,
  action,
  onLogout,
}) {
  const [query, setQuery] = useState("");
  const opportunities = data.vehicles.filter((v) => active(v));
  const pending = data.vehicles.filter(
    (v) => v.status === "pending" && !v.discarded,
  );
  const group = data.groups.find((entry) => entry.id === item);
  const vehicle = data.vehicles.find((entry) => entry.id === item);
  const routesToNav = {
    group: "cars",
    lot: "cars",
    today: "home",
    news: "home",
    notifications: "home",
    day: "auctions",
  };
  let content;
  if (route === "home" || route === "auctions" || route === "day")
    content = (
      <Overview
        key={route}
        data={data}
        opportunities={opportunities}
        full={route !== "home"}
        onFavorite={onFavorite}
      />
    );
  else if (route === "lot")
    content = vehicle ? (
      <>
        <div className="detail-actions">
          <a className="secondary" href="#cars">
            Voltar para listagem
          </a>
          <button className="secondary" onClick={() => onDiscard(vehicle)}>
            {vehicle.discarded ? "Restaurar" : "Descartar"}
          </button>
        </div>
        <VehicleDetail
          key={vehicle.id}
          vehicle={vehicle}
          favoriteIds={data.favoriteIds}
          onFavorite={onFavorite}
        />
      </>
    ) : (
      <Empty title="Veículo indisponível" />
    );
  else if (route === "automations")
    content = <Automations data={data} action={action} />;
  else if (route === "settings")
    content = <SettingsPage data={data} action={action} />;
  else if (route === "history" || route === "rankings")
    content = (
      <History
        data={data}
        route={route}
        query={query}
        onFavorite={onFavorite}
      />
    );
  else {
    const options = {
      cars: ["Veículos monitorados", opportunities],
      group: [
        group
          ? `${group.brand} ${group.model} · ${categoryLabel(group)}`
          : "Categoria",
        group ? opportunities.filter((v) => belongs(v, group)) : [],
      ],
      favorites: [
        "Favoritos",
        data.vehicles.filter(
          (v) => data.favoriteIds.includes(v.id) && !v.discarded,
        ),
      ],
      discarded: ["Descartados", data.vehicles.filter((v) => v.discarded)],
      pending: ["Pendentes", pending],
      notifications: ["Notificações", opportunities.filter((v) => v.isNew)],
    };
    const [title, records] = options[route] || options.cars;
    content = (
      <>
        <Inventory
          key={route + item}
          data={data}
          records={records}
          title={title}
          query={query}
          onFavorite={onFavorite}
          onDiscard={onDiscard}
        />
        {route === "discarded" && <ExclusionHistory data={data} />}
      </>
    );
  }
  return (
    <div className="desktop-shell">
      <aside className="sidebar">
        <Brand />
        <small>Monitoramento de veículos em leilões</small>
        <nav aria-label="Administração">
          {sidebar.map(([id, label, Icon]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={
                (routesToNav[route] || route) === id ? "page" : undefined
              }
            >
              <Icon />
              {label}
              {id === "pending" && pending.length > 0 && (
                <b>{pending.length}</b>
              )}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a href="#home" className="owner">
            <span>{data.session.name?.slice(0, 2).toUpperCase() || "GS"}</span>
            <div>
              <b>{data.session.name}</b>
              <small>
                {data.session.demo ? "Modo demonstração" : "Administrador"}
              </small>
            </div>
          </a>
          {!data.session.demo && (
            <button
              className="icon-button"
              aria-label="Sair"
              onClick={onLogout}
            >
              <LogOut />
            </button>
          )}
        </div>
      </aside>
      <div className="workspace">
        <header className="desktop-top">
          <div>
            {data.session.demo && (
              <span className="demo-pill">Demonstração</span>
            )}
          </div>
          <form
            className="search"
            onSubmit={(event) => {
              event.preventDefault();
              location.hash = "cars";
            }}
          >
            <Search />
            <input
              placeholder="Buscar veículo, lote ou leiloeiro…"
              aria-label="Buscar veículos"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
          <a
            className="icon-button"
            href="#notifications"
            aria-label="Notificações"
          >
            <Bell />
          </a>
        </header>
        <main className="desktop-content" id="conteudo" tabIndex={-1}>
          {content}
        </main>
      </div>
    </div>
  );
}
