import type { NextRequest } from "next/server";
import type { Stage } from "@/lib/orders";
import { json, readJson } from "@/server/http";
import { asSite, findPlaced, SITE_STAGES } from "@/server/site-orders";
import { changedOnSite } from "@/server/site-sync";

type Ctx = RouteContext<"/api/v1/orders/[id]">;
const unknown = () => json({ error: "There's no website order with that id." }, 404);

/** Where an order is now, by the website's own order number. */
export const GET = (req: NextRequest, ctx: Ctx) =>
  asSite(req, async (business) => {
    const order = await findPlaced(business, (await ctx.params).id);
    return order ? json({ order }) : unknown();
  });

/** The website changed an order: { status } or { paid } or both. */
export const PATCH = (req: NextRequest, ctx: Ctx) =>
  asSite(req, async (business) => {
    const { id } = await ctx.params, b = await readJson<{ status?: unknown; paid?: unknown }>(req, 10_000), now = await findPlaced(business, id);
    if (!now) return unknown();
    if (b?.status !== undefined && !SITE_STAGES.includes(b.status as Stage)) return json({ error: `status: use one of ${SITE_STAGES.join(", ")}.` }, 400);
    const paid = b?.paid === undefined ? null : b.paid === true ? now.total : b.paid === false ? 0 : b.paid;
    if (paid !== null && !(typeof paid === "number" && paid >= 0 && paid <= 100_000_000)) return json({ error: "paid: send true, false or the amount received in rupees." }, 400);
    if (b?.status === undefined && paid === null) return json({ error: "Send status, paid or both." }, 400);
    await changedOnSite(business, id, (b?.status as Stage) ?? null, paid === null ? null : Math.round(paid));
    return json({ order: await findPlaced(business, id) });
  });
