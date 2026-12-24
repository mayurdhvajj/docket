import type { NextRequest } from "next/server";
import type { Line } from "@/lib/desk";
import { quoteText, setDraft } from "@/server/agent";
import { getSettings, listItems } from "@/server/desk";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { find } from "@/server/inbox";
import { openOrder } from "@/server/orders";
import { makeQuote } from "@/server/quotes";

const whole = (v: unknown, min: number, max: number) => (Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : null);

/** Prepare a quote for the owner to check and send: { lines: [{ item, quantity } or { name, quantity, price, cost }], discount }. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/inbox/[id]/quote">) {
  return asUser(req, async (u) => {
    const { id } = await ctx.params;
    const b = await readJson<{ lines?: unknown; discount?: unknown }>(req, 40_000);
    if (!(await find(u.business_id, id))) return json({ error: "That conversation wasn't found." }, 404);
    const order = await openOrder(u.business_id, id);
    if (!order) return json({ error: "Save the order first." }, 409);
    if (!["new", "quoted"].includes(order.status)) return json({ error: "This order is already confirmed." }, 409);
    const discount = whole(b?.discount ?? 0, 0, 10_000_000);
    if (!Array.isArray(b?.lines) || !b.lines.length || b.lines.length > 50 || discount === null) return json({ error: "Add at least one item." }, 400);
    const items = await listItems(u.business_id), lines: Line[] = [];
    for (const l of b.lines) {
      const quantity = whole(l?.quantity, 1, 1_000_000), from = items.find((i) => i.id === l?.item);
      const name = typeof l?.name === "string" ? l.name.trim().slice(0, 120) : "", price = whole(l?.price, 1, 10_000_000), cost = whole(l?.cost, 0, 10_000_000);
      if (!quantity) return json({ error: "Every item needs a quantity." }, 400);
      if (from) lines.push({ item: from.id, name: from.name, quantity, price: from.price, cost: from.cost, prep: from.prep });
      else if (name && price !== null && cost !== null) lines.push({ item: null, name, quantity, price, cost, prep: null });
      else return json({ error: "Items outside your catalogue need a name, price and cost." }, 400);
    }
    const { rules } = await getSettings(u.business_id);
    const q = await makeQuote(u.business_id, order.id, lines, discount, order.due, rules);
    await setDraft(u.business_id, id, { text: await quoteText(q, { language: "en-IN", roman: true }), action: "quote", quote: q.id, reason: null, sticky: false, at: new Date().toISOString() });
    return json({ ok: true });
  });
}
