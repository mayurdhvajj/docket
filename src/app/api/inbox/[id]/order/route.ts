import type { NextRequest } from "next/server";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { find } from "@/server/inbox";
import { aiOn } from "@/server/desk";
import { allowAi, openOrder, openOrders, readChat, saveOrder } from "@/server/orders";
import { cleanFields } from "@/server/sarvam";

export const maxDuration = 60;

type Ctx = RouteContext<"/api/inbox/[id]/order">;
const missing = () => json({ error: "That conversation wasn't found." }, 404);

/** Which order the owner has open: its id, null for a new one, or the current order if they didn't say. */
const which = async (business: string, chat: string, v: unknown) => (typeof v === "string" ? v : v === null ? null : ((await openOrder(business, chat))?.id ?? null));

/** Read the chat again and return a suggestion: { order }. Nothing is saved until the owner saves it. */
export async function POST(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const { id } = await ctx.params;
    if (!(await find(u.business_id, id))) return missing();
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAi(u.business_id))) return slowDown();
    const b = await readJson<{ order?: unknown }>(req, 1_000);
    return json(await readChat(u.business_id, id, await which(u.business_id, id, b?.order)));
  });
}

/** Save an order as the owner entered it: { order, ...its fields }. */
export async function PUT(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const { id } = await ctx.params;
    const b = await readJson<Record<string, unknown>>(req, 20_000);
    if (!b) return json({ error: "Please try again." }, 400);
    if (!(await find(u.business_id, id))) return missing();
    const f = cleanFields(b);
    if (!f.product) return json({ error: "Write what the customer wants first." }, 400);
    const order = await which(u.business_id, id, b.order);
    const r = await saveOrder(u.business_id, id, order, f, cleanFields({ budget: b.total }).budget);
    if (!r.ok) return json({ error: r.error }, r.status);
    const all = await openOrders(u.business_id, id);
    return json({ order: all.find((o) => o.id === order) ?? all[0] ?? null });
  });
}
