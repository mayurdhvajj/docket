import type { NextRequest } from "next/server";
import { allowAttempt, checkLogin, startSession } from "@/server/auth";
import { clientIp, json, readJson, sameOrigin } from "@/server/http";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Please log in from the Docket website." }, 403);
  const b = await readJson<{ email?: unknown; password?: unknown }>(req, 4_000);
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase().slice(0, 200) : "";
  const password = typeof b?.password === "string" ? b.password.slice(0, 200) : "";
  if (!email || !password) return json({ error: "Enter your email and password." }, 400);
  if (!(await allowAttempt(`ip:${clientIp(req)}`, 20)) || !(await allowAttempt(`email:${email}`, 10))) return json({ error: "Too many tries. Wait 15 minutes and try again." }, 429);
  const user = await checkLogin(email, password);
  if (!user) return json({ error: "That email and password don't match." }, 401);
  await startSession(user);
  return json({ ok: true });
}
