import type { NextRequest } from "next/server";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { find } from "@/server/inbox";
import { aiOn } from "@/server/desk";
import { allowAi, openOrder, readChat, saveOrder } from "@/server/orders";
import { cleanFields } from "@/server/sarvam";

export const maxDuration = 60;

type Ctx = RouteContext<"/api/inbox/[id]/order">;
const missing = () => json({ error: "That conversation wasn't found." }, 404);

/** Read the chat again and return a suggestion. Nothing is saved until the owner saves it. */
export async function POST(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const { id } = await ctx.params;
    if (!(await find(u.business_id, id))) return missing();
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAi(u.business_id))) return slowDown();
    return json(await readChat(u.business_id, id));
  });
}

/** Save the order as the owner entered it. */
export async function PUT(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const { id } = await ctx.params;
    const b = await readJson<Record<string, unknown>>(req, 20_000);
    if (!b) return json({ error: "Please try again." }, 400);
    if (!(await find(u.business_id, id))) return missing();
    const f = cleanFields(b);
    if (!f.product) return json({ error: "Write what the customer wants first." }, 400);
    await saveOrder(u.business_id, id, f, cleanFields({ budget: b.total }).budget);
    return json({ order: await openOrder(u.business_id, id) });
  });
}
