import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { config } from "./config";

/**
 * The only thing this site stores about a user is the reference PredictAsiaX returned when they
 * connected your app (`pxu_...`). It is kept in a signed, http-only cookie: no database needed.
 * It is not a credential: orders still need your API key, and the user can disconnect your app
 * on predictasiax.com at any time.
 */
export type Session = { account: string; connectionId: string | null; scope: string[]; iat: number };

const SESSION_COOKIE = "pax_session";
const STATE_COOKIE = "pax_connect_state";
const MAX_AGE_S = 60 * 60 * 24 * 30;

function mac(value: string): string {
  return createHmac("sha256", config.sessionSecret).update(value).digest("base64url");
}

function sign(value: string): string {
  return `${value}.${mac(value)}`;
}

function unsign(signed: string | undefined): string | null {
  if (!signed) return null;
  const i = signed.lastIndexOf(".");
  if (i <= 0) return null;
  const value = signed.slice(0, i);
  const expected = Buffer.from(mac(value));
  const given = Buffer.from(signed.slice(i + 1));
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return value;
}

const secure = () => config.publicUrl.startsWith("https://");

export async function getSession(): Promise<Session | null> {
  const raw = unsign((await cookies()).get(SESSION_COOKIE)?.value);
  if (!raw) return null;
  try {
    const s = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Session;
    if (typeof s.account !== "string" || !s.account.startsWith("pxu_")) return null;
    if (Date.now() - s.iat > MAX_AGE_S * 1000) return null;
    return s;
  } catch {
    return null;
  }
}

export async function setSession(s: Omit<Session, "iat">): Promise<void> {
  const value = Buffer.from(JSON.stringify({ ...s, iat: Date.now() })).toString("base64url");
  (await cookies()).set(SESSION_COOKIE, sign(value), {
    httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: MAX_AGE_S,
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 });
}

/** A one-time `state` for the consent redirect, bound to this browser by a short-lived cookie. */
export async function newConnectState(returnTo: string): Promise<string> {
  const state = randomBytes(24).toString("base64url");
  const value = Buffer.from(JSON.stringify({ state, returnTo: safeReturnTo(returnTo), iat: Date.now() })).toString("base64url");
  (await cookies()).set(STATE_COOKIE, sign(value), {
    httpOnly: true, secure: secure(), sameSite: "lax", path: "/pax/callback", maxAge: 15 * 60,
  });
  return state;
}

/** Checks `state` against the cookie and consumes it. Returns where to send the user back to. */
export async function takeConnectState(state: string | null): Promise<string | null> {
  const jar = await cookies();
  const raw = unsign(jar.get(STATE_COOKIE)?.value);
  jar.set(STATE_COOKIE, "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/pax/callback", maxAge: 0 });
  if (!raw || !state) return null;
  try {
    const v = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    const a = Buffer.from(String(v.state));
    const b = Buffer.from(state);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    if (Date.now() - Number(v.iat) > 15 * 60 * 1000) return null;
    return safeReturnTo(v.returnTo);
  } catch {
    return null;
  }
}

/** Only same-site paths, never another origin. */
export function safeReturnTo(p: unknown): string {
  return typeof p === "string" && p.startsWith("/") && !p.startsWith("//") && !p.includes("\\") ? p : "/";
}
