import type { NextRequest } from "next/server";
import { approve, clearDraft } from "@/server/agent";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";

export const maxDuration = 60;
type Ctx = RouteContext<"/api/inbox/[id]/draft">;

/** Send a waiting draft, perhaps edited: { at, text }. */
export async function POST(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const b = await readJson<{ at?: unknown; text?: unknown }>(req, 40_000);
    if (typeof b?.at !== "string" || typeof b.text !== "string") return json({ error: "Please try again." }, 400);
    const r = await approve(u.business_id, (await ctx.params).id, b.at, b.text);
    return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
  });
}
/** Dismiss it. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    await clearDraft(u.business_id, (await ctx.params).id);
    return json({ ok: true });
  });
}
