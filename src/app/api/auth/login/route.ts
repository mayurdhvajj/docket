import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, checkPassword, clientIp, loginAllowed, newSession, SESSION_COOKIE } from "@/server/auth";
import { json, readJson } from "@/server/http";

export async function POST(req: NextRequest) {
  if (!authConfigured()) return json({ error: "Login is not set up: add DOCKET_OWNER_PASSWORD (8+ characters) and DOCKET_SESSION_SECRET (32+ characters) to .env.local, then restart." }, 503);
  if (!loginAllowed(clientIp(req))) return json({ error: "Too many attempts. Wait 10 minutes and try again." }, 429);
  const body = await readJson<{ password?: string }>(req, 2_000);
  if (!body?.password || !checkPassword(body.password)) return json({ error: "Wrong password" }, 401);
  const s = newSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, s.value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: s.maxAge });
  return res;
}
