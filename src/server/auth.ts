import "server-only";

// Owner login: one password (DOCKET_OWNER_PASSWORD) and a signed, http-only session cookie.

import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { config } from "./config";

export const SESSION_COOKIE = "docket_session";
const DAYS = 30;

function sign(payload: string) {
  return createHmac("sha256", config.sessionSecret()).update(payload).digest("base64url");
}
const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function authConfigured() {
  return config.ownerPassword().length >= 8 && config.sessionSecret().length >= 32;
}

export function checkPassword(password: string) {
  if (!authConfigured()) return false;
  // Compare HMACs so the comparison takes the same time whatever the length.
  return safeEqual(sign(`pw:${password}`), sign(`pw:${config.ownerPassword()}`));
}

export function newSession() {
  const exp = Date.now() + DAYS * 864e5;
  const value = `${exp}.${sign(`s:${exp}`)}`;
  return { value, maxAge: DAYS * 86400 };
}

export function isOwner(req: NextRequest) {
  if (!authConfigured()) return false;
  const v = req.cookies.get(SESSION_COOKIE)?.value ?? "";
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, sign(`s:${exp}`));
}

// Slow down password guessing: 8 tries per 10 minutes per address.
const tries = new Map<string, { n: number; until: number }>();
export function loginAllowed(ip: string) {
  const now = Date.now();
  const t = tries.get(ip);
  if (!t || t.until < now) {
    tries.set(ip, { n: 1, until: now + 10 * 60_000 });
    return true;
  }
  t.n++;
  return t.n <= 8;
}
export const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
