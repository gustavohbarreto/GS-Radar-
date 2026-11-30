import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, LoaderCircle } from "lucide-react";
import "@fontsource-variable/inter";
import "./styles.css";
import { Mobile } from "./mobile.jsx";
import { Desktop } from "./desktop.jsx";
import { Brand, Notice } from "./ui.jsx";
import { saoPauloDay } from "./domain.js";

const demoExcludedKey = "gs-radar-demo-exclusions";

const query = new URLSearchParams(location.search);
const demo =
  import.meta.env.MODE === "preview" ||
  (import.meta.env.DEV && !query.has("api"));
const demoMobile = demo && query.get("tela") === "mobile";
const viewport = window.matchMedia("(max-width: 760px)");
if (demoMobile) document.body.classList.add("preview-mobile");

function readRoute() {
  const [path, ...segments] = location.hash.replace(/^#/, "").split("/");
  try {
    return [path || "home", decodeURIComponent(segments.join("/"))];
  } catch {
    return ["home", ""];
  }
}

async function request(path, options) {
  const response = await fetch(path, options);
  if ([204, 401].includes(response.status)) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "A solicitação falhou.");
  return body;
}
const write = (value) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(value),
});

function Access({ busy, message }) {
  return (
    <main className="access-shell">
      <div className="access-card panel">
        <Brand />
        <h1>Acompanhe seus veículos e leilões.</h1>
        {busy ? (
          <p role="status">
            <LoaderCircle className="loading" /> Carregando GS Radar…
          </p>
        ) : (
          <>
            <p>Entre com a conta Google autorizada pelo administrador.</p>
            <a href="/auth/google" className="primary">
              Entrar com Google <ArrowRight />
            </a>
          </>
        )}
        <Notice message={message} />
        <details>
          <summary>Instalar no iPhone</summary>
          <p>
            No Safari, toque em Compartilhar e selecione Adicionar à Tela de
            Início.
          </p>
        </details>
      </div>
    </main>
  );
}

function App({ initialData = null }) {
  const [mobile, setMobile] = useState(demoMobile || viewport.matches);
  const [[route, item], setRoute] = useState(readRoute);
  const [data, setData] = useState(initialData);
  const [, setCalendarDay] = useState(saoPauloDay);
  const [busy, setBusy] = useState(!demo);
  const reloadVersion = useRef(0);
  const [message, setMessage] = useState(
    new URLSearchParams(location.search).has("acesso")
      ? "A conta não pôde ser autorizada. Confira o e-mail com o administrador."
      : "",
  );

  async function reload() {
    const version = ++reloadVersion.current;
    try {
      const result = await request("/api/data");
      if (version === reloadVersion.current) setData(result);
    } catch {
      if (version === reloadVersion.current)
        setMessage("Não foi possível consultar os dados atualizados.");
    } finally {
      if (version === reloadVersion.current) setBusy(false);
    }
  }
  useEffect(() => {
    const onRoute = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    const onViewport = () => setMobile(demoMobile || viewport.matches);
    const onVisible = () => {
      if (!demo && !document.hidden) void reload();
    };
    window.addEventListener("hashchange", onRoute);
    viewport.addEventListener("change", onViewport);
    document.addEventListener("visibilitychange", onVisible);
    if (!demo) reload();
    return () => {
      window.removeEventListener("hashchange", onRoute);
      viewport.removeEventListener("change", onViewport);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    const refreshCalendar = () => setCalendarDay(saoPauloDay());
    // A data local muda a classificação do catálogo já carregado.
    const calendarClock = window.setInterval(refreshCalendar, 30_000);
    window.addEventListener("focus", refreshCalendar);
    document.addEventListener("visibilitychange", refreshCalendar);
    return () => {
      window.clearInterval(calendarClock);
      window.removeEventListener("focus", refreshCalendar);
      document.removeEventListener("visibilitychange", refreshCalendar);
    };
  }, []);

  useEffect(() => {
    if (!demo || !data) return;
    try {
      localStorage.setItem(
        "gs-radar-demo-favorites",
        JSON.stringify(data.favoriteIds),
      );
    } catch {
      // A demonstração continua interativa sem armazenamento neste navegador.
    }
  }, [data?.favoriteIds]);

  useEffect(() => {
    if (!demo || !data) return;
    try {
      localStorage.setItem(
        demoExcludedKey,
        JSON.stringify(
          data.vehicles.filter((v) => v.discarded).map((v) => v.id),
        ),
      );
    } catch {
      /* O preview também funciona em navegação privada. */
    }
  }, [data?.vehicles]);

  useEffect(() => {
    if (demo || !data || route !== "lot" || !item) return;
    let current = true;
    request(`/api/vehicles/${encodeURIComponent(item)}`)
      .then((detail) => {
        if (current && detail)
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  vehicles: prev.vehicles.map((vehicle) =>
                    vehicle.id === item ? { ...vehicle, ...detail } : vehicle,
                  ),
                }
              : prev,
          );
      })
      .catch(() => {
        if (current) setMessage("O histórico de preços está indisponível.");
      });
    return () => {
      current = false;
    };
  }, [route, item, Boolean(data)]);

  const newsOpen =
    route === "lot" && data?.vehicles.some((v) => v.id === item && v.isNew);
  useEffect(() => {
    if (!newsOpen) return;
    let current = true;
    const mark = demo
      ? Promise.resolve({ seen: true })
      : request("/api/news/seen", write({ id: item }));
    mark
      .then((result) => {
        if (current && result?.seen)
          setData(
            (prev) =>
              prev && {
                ...prev,
                vehicles: prev.vehicles.map((v) =>
                  v.id === item ? { ...v, isNew: false } : v,
                ),
              },
          );
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [item, newsOpen]);

  async function action(path, payload) {
    if (demo) {
      setMessage("Esta ação está disponível no ambiente autenticado.");
      return;
    }
    try {
      const result = await request(path, write(payload));
      if (!result) {
        setData(null);
        return;
      }
      setMessage(result.message || "Alteração salva.");
      await reload();
    } catch (error) {
      setMessage(error.message);
      if (path.startsWith("/api/admin/sync")) await reload();
    }
  }
  async function onFavorite(id) {
    if (demo) {
      setData((prev) => ({
        ...prev,
        favoriteIds: prev.favoriteIds.includes(id)
          ? prev.favoriteIds.filter((value) => value !== id)
          : [id, ...prev.favoriteIds],
      }));
      return;
    }
    await action("/api/favorites", {
      id,
      favorite: !data.favoriteIds.includes(id),
    });
  }
  function onDiscard(vehicle) {
    if (demo) {
      setData((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicle.id ? { ...v, discarded: !v.discarded } : v,
        ),
      }));
      return;
    }
    const reason = vehicle.discarded
      ? ""
      : window.prompt("Motivo do descarte", "");
    if (reason === null) return;
    action("/api/admin/discard", {
      id: vehicle.id,
      discarded: !vehicle.discarded,
      reason,
    });
  }

  async function onExclude(vehicle) {
    const result = demo
      ? { message: "Veículo excluído da seleção de demonstração." }
      : await request("/api/selection/exclude", write({ id: vehicle.id }));
    if (!result) throw new Error("Entre novamente para excluir o veículo.");
    setData(
      (prev) =>
        prev && {
          ...prev,
          vehicles: prev.vehicles.map((v) =>
            v.id === vehicle.id
              ? {
                  ...v,
                  discarded: true,
                  excludedAt: new Date().toISOString(),
                  excludedBy: prev.session.name,
                }
              : v,
          ),
        },
    );
    setMessage(result.message);
    location.hash = "all-vehicles";
    if (!demo) void reload();
  }

  if (!data) return <Access busy={busy} message={message} />;
  const onLogout = () => action("/api/logout", {});
  const simple = mobile || data.session.role !== "admin";
  return (
    <>
      <a
        className="skip-link"
        href="#conteudo"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("conteudo")?.focus();
        }}
      >
        Ir para o conteúdo
      </a>
      {simple ? (
        <Mobile
          route={route}
          item={item}
          data={data}
          onFavorite={onFavorite}
          onLogout={onLogout}
          onExclude={onExclude}
        />
      ) : (
        <Desktop
          route={route}
          item={item}
          data={data}
          onFavorite={onFavorite}
          onDiscard={onDiscard}
          action={action}
          onLogout={onLogout}
        />
      )}
      {!!message && (
        <div className="toast">
          <Notice message={message} />
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Fechar aviso"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}

const root = createRoot(document.getElementById("root"));
if (demo) {
  import("./demo.js").then(({ demoData }) =>
    root.render(<App initialData={demoData()} />),
  );
} else {
  root.render(<App />);
}
if (import.meta.env.PROD && !demo && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
