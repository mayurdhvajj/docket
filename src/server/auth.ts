import "server-only";

// Email + password login. Sessions are random tokens; only their hash is stored.

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { getDb } from "./sql";

const COOKIE = "docket_session";
const DAYS = 14;

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Compare two secrets without leaking where they differ. */
export const safeEqual = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((ok, fail) => scrypt(password.normalize("NFKC"), salt, 32, { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 26 }, (e, k) => (e ? fail(e) : ok(k))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

// Checked when the email is unknown, so both cases take the same time.
export const NOBODY = `${"0".repeat(32)}:${"0".repeat(64)}`;

async function passwordMatches(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(hash, "hex"));
}

/** Counts a try under `name`; false once there have been more than `max` in 15 minutes. */
export async function allowAttempt(name: string, max: number) {
  const db = await getDb();
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  await db.query("DELETE FROM attempts WHERE at < ?", [since]);
  await db.query("INSERT INTO attempts (name, at) VALUES (?, ?)", [name, new Date().toISOString()]);
  const [r] = await db.query<{ n: number | string }>("SELECT COUNT(*) AS n FROM attempts WHERE name = ?", [name]);
  return Number(r.n) <= max;
}

export async function checkLogin(email: string, password: string): Promise<string | null> {
  const db = await getDb();
  const [u] = await db.query<{ id: string; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", [email]);
  const ok = await passwordMatches(password, u?.password_hash ?? NOBODY);
  return u && ok ? u.id : null;
}

export async function startSession(userId: string, days = DAYS) {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + days * 86_400_000);
  await db.query("DELETE FROM sessions WHERE expires_at < ?", [new Date().toISOString()]);
  await db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [sha(token), userId, expires.toISOString()]);
  const https = !!process.env.VERCEL || (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", expires });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await getDb()).query("DELETE FROM sessions WHERE token_hash = ?", [sha(token)]);
  jar.delete(COOKIE);
}

export type User = { id: string; email: string; business_id: string; business: string; demo: boolean };

/** The signed-in user, or null. Every app page and API route starts here. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await io(); // Checking the expiry reads the clock, so this must run per request, never while Next prepares pages ahead of time.
  const [u] = await (await getDb()).query<Omit<User, "demo"> & { demo_until: string | null }>(
    `SELECT u.id, u.email, u.business_id, b.name AS business, b.demo_until
     FROM sessions s JOIN users u ON u.id = s.user_id JOIN businesses b ON b.id = u.business_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [sha(token), new Date().toISOString()],
  );
  if (!u) return null;
  const { demo_until, ...user } = u;
  return { ...user, demo: !!demo_until };
}
