import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";
import { dropSiteKey, makeSiteKey, siteKey } from "@/server/site-orders";

/** The key a shop's website sends orders with. GET says whether there is one, POST makes a new one, DELETE turns it off. */
export const GET = (req: NextRequest) => asUser(req, async (u) => json({ key: await siteKey(u.business_id) }));
export const POST = (req: NextRequest) => asUser(req, async (u) => { const secret = await makeSiteKey(u.business_id); return json({ secret, key: await siteKey(u.business_id) }); });
export const DELETE = (req: NextRequest) => asUser(req, async (u) => { await dropSiteKey(u.business_id); return json({ key: null }); });
