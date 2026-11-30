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

const lotRoutes = {
  copart: ["copart.com.br", /^\/lot\/\d+(?:\/|$)/i],
  sodre: ["sodresantoro.com.br", /^\/lote\/\d+(?:\/|$)/i],
};

export function lotUrl(value, source) {
  if (!Object.hasOwn(lotRoutes, source)) return null;
  const safe = httpsUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  const [host, route] = lotRoutes[source];
  return !url.port &&
    [host, `www.${host}`].includes(url.hostname) &&
    route.test(url.pathname)
    ? safe
    : null;
}
