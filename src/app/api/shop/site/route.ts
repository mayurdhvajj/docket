import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { connectSite, fetchOrders, siteLink } from "@/server/site-sync";

export const maxDuration = 60; // the website may need a while to list its orders

/** How the shop's website is connected. */
export const GET = (req: NextRequest) => asUser(req, async (u) => json(await siteLink(u.business_id, u.demo)));

/** Set where changes are sent: { url }, or "" to stop. */
export const PUT = (req: NextRequest) =>
  asUser(req, async (u) => {
    // Anyone can open a demo shop, so those can't make Docket send requests.
    if (u.demo) return json({ error: "A demo shop can't send changes to a website." }, 403);
    const wrong = await connectSite(u.business_id, (await readJson<{ url?: unknown }>(req, 2_000))?.url);
    return wrong ? json({ error: wrong }, 400) : json(await siteLink(u.business_id, u.demo));
  });

/** Bring in one page of the website's orders: { cursor }. */
export const POST = (req: NextRequest) =>
  asUser(req, async (u) => {
    if (u.demo) return json({ error: "A demo shop can't send changes to a website." }, 403);
    const b = await readJson<{ cursor?: unknown }>(req, 2_000), r = await fetchOrders(u.business_id, typeof b?.cursor === "string" ? b.cursor : null);
    return typeof r === "string" ? json({ error: r }, 502) : json(r);
  });
