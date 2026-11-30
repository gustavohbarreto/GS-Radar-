import { createRemoteJWKSet, jwtVerify } from "jose";

const audienceKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const encoder = new TextEncoder();
const oauthSeconds = 300;
const sessionSeconds = 7 * 86400;

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
function random() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}
async function digest(value) {
  return base64url(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  );
}
function cookie(name, value, maxAge) {
  return `${name}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}
function getCookie(request, name) {
  const value = request.headers
    .get("Cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(name + "="))
    ?.slice(name.length + 1);
  return value && /^[A-Za-z0-9_-]{40,60}$/.test(value) ? value : null;
}
function replyRedirect(location, cookies = []) {
  const headers = new Headers({
    location,
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
  });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 303, headers });
}

export function appOrigin(env) {
  try {
    const target = new URL(env.APP_ORIGIN);
    return target.protocol === "https:" && target.href === `${target.origin}/`
      ? target.origin
      : null;
  } catch {
    return null;
  }
}
export async function getSession(request, env) {
  const token = getCookie(request, "__Host-gs-session");
  if (!token || !env.DB) return null;
  return env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role FROM sessions AS s
    JOIN users AS u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1`,
  )
    .bind(await digest(token), new Date().toISOString())
    .first();
}
export async function logout(request, env) {
  const token = getCookie(request, "__Host-gs-session");
  if (token)
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?")
      .bind(await digest(token))
      .run();
  return new Response(null, {
    status: 204,
    headers: {
      "cache-control": "no-store",
      "set-cookie": cookie("__Host-gs-session", "", 0),
    },
  });
}

export async function handleOAuth(request, env) {
  const url = new URL(request.url);
  const origin = appOrigin(env);
  if (
    !env.DB ||
    !origin ||
    url.origin !== origin ||
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET ||
    !env.BOOTSTRAP_ADMIN_EMAIL
  ) {
    return new Response(
      "A autenticação está aguardando configuração do titular.",
      {
        status: 503,
        headers: {
          "content-type": "text/plain;charset=utf-8",
          "cache-control": "no-store",
        },
      },
    );
  }
  const callback = `${origin}/auth/google/callback`;
  const now = new Date().toISOString();
  if (url.pathname === "/auth/google") {
    const state = random(),
      verifier = random(),
      nonce = random();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM oauth_flows WHERE expires_at<?").bind(now),
      env.DB.prepare("INSERT INTO oauth_flows VALUES (?,?,?,?)").bind(
        state,
        verifier,
        nonce,
        new Date(Date.now() + oauthSeconds * 1000).toISOString(),
      ),
    ]);
    const endpoint = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    endpoint.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: callback,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: await digest(verifier),
      code_challenge_method: "S256",
      prompt: "select_account",
    });
    return replyRedirect(endpoint.href, [
      cookie("__Host-gs-state", state, oauthSeconds),
    ]);
  }
  if (url.pathname !== "/auth/google/callback")
    return new Response("Recurso não encontrado.", { status: 404 });
  const clearState = cookie("__Host-gs-state", "", 0);
  const denied = () => replyRedirect("/?acesso=1", [clearState]);
  const state = url.searchParams.get("state"),
    code = url.searchParams.get("code");
  if (
    !state ||
    state !== getCookie(request, "__Host-gs-state") ||
    !code ||
    code.length > 2048
  )
    return denied();
  const flow = await env.DB.prepare(
    "DELETE FROM oauth_flows WHERE state=? AND expires_at>? RETURNING verifier, nonce",
  )
    .bind(state, now)
    .first();
  if (!flow) return denied();
  try {
    const provider = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: callback,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        code_verifier: flow.verifier,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!provider.ok) return denied();
    const tokens = await provider.json();
    const { payload } = await jwtVerify(tokens.id_token, audienceKeys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: env.GOOGLE_CLIENT_ID,
      algorithms: ["RS256"],
    });
    if (
      payload.nonce !== flow.nonce ||
      payload.email_verified !== true ||
      typeof payload.email !== "string" ||
      typeof payload.sub !== "string"
    )
      return denied();
    const email = payload.email.trim().toLowerCase(),
      owner = email === env.BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();
    if (
      !owner &&
      !(await env.DB.prepare(
        "SELECT 1 FROM allowed_users WHERE email=? AND active=1",
      )
        .bind(email)
        .first())
    )
      return denied();
    const token = random(),
      id = `google:${payload.sub}`;
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO users(id,email,name,role,active,created_at) VALUES (?,?,?,?,1,?)
        ON CONFLICT(id) DO UPDATE SET email=excluded.email, name=excluded.name, role=excluded.role, active=1`,
      ).bind(
        id,
        email,
        typeof payload.name === "string" ? payload.name.slice(0, 100) : email,
        owner ? "admin" : "viewer",
        now,
      ),
      env.DB.prepare("DELETE FROM sessions WHERE expires_at<=?").bind(now),
      env.DB.prepare("INSERT INTO sessions VALUES (?,?,?)").bind(
        await digest(token),
        id,
        new Date(Date.now() + sessionSeconds * 1000).toISOString(),
      ),
    ]);
    return replyRedirect("/", [
      clearState,
      cookie("__Host-gs-session", token, sessionSeconds),
    ]);
  } catch {
    return denied();
  }
}
