import type { NextRequest } from "next/server";
import { getSettings, listItems } from "@/server/desk";
import { json } from "@/server/http";
import { asSite } from "@/server/site-orders";

/** What the shop sells now, from its catalogue in Docket. Never what it costs the shop. */
export const GET = (req: NextRequest) =>
  asSite(req, async (business) => {
    const [items, { rules }] = await Promise.all([listItems(business), getSettings(business)]);
    return json({ products: items.filter((i) => i.available).map((i) => ({ id: i.id, name: i.name, price: i.price, days: i.prep ?? rules.prepDays, needs: i.needs })) });
  });
