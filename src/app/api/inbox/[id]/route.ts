import type { NextRequest } from "next/server";
import { setPaused } from "@/server/agent";
import { currentUser } from "@/server/auth";
import { json, readJson, sameOrigin } from "@/server/http";
import { find, getThread, markRead, reply, replyWithTemplate } from "@/server/inbox";

type Ctx = RouteContext<"/api/inbox/[id]">;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function GET(_req: NextRequest, ctx: Ctx) {
  const user = await currentUser();
  if (!user) return json({ error: "Please log in again." }, 401);
  const t = await getThread(user.business_id, (await ctx.params).id);
  return t ? json(t) : json({ error: "That conversation wasn't found." }, 404);
}

/** Send a reply: { messageId, text } or { messageId, template, language, values }. */
export async function POST(req: NextRequest, ctx: Ctx) {
  if (!sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Please log in again." }, 401);
  const { id } = await ctx.params;
  const b = await readJson<Record<string, unknown>>(req, 40_000);
  if (!b || typeof b.messageId !== "string" || !UUID.test(b.messageId)) return json({ error: "Please try again." }, 400);
  let r;
  if (typeof b.template === "string" && typeof b.language === "string") {
    const values = Array.isArray(b.values) ? b.values.map((v) => (typeof v === "string" ? v.slice(0, 1000) : "")) : [];
    r = await replyWithTemplate(user.business_id, id, b.messageId, b.template, b.language, values);
  } else r = await reply(user.business_id, id, b.messageId, typeof b.text === "string" ? b.text : "");
  return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
}

/** Mark as read up to a message the person has seen: { upTo }. Or pause Docket in this chat: { paused }. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Please log in again." }, 401);
  const b = await readJson<{ upTo?: unknown; paused?: unknown }>(req, 1_000);
  if (typeof b?.paused === "boolean") {
    const { id } = await ctx.params;
    if (!(await find(user.business_id, id))) return json({ error: "That conversation wasn't found." }, 404);
    await setPaused(user.business_id, id, b.paused);
    return json({ ok: true });
  }
  const at = typeof b?.upTo === "string" ? Date.parse(b.upTo) : NaN;
  if (!(at <= Date.now())) return json({ error: "Please try again." }, 400);
  await markRead(user.business_id, (await ctx.params).id, new Date(at).toISOString());
  return json({ ok: true });
}
