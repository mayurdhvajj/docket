import { after, type NextRequest } from "next/server";
import { json, readJson } from "@/server/http";
import { asSite, place, readPlaced } from "@/server/site-orders";
import { tellWebsite } from "@/server/site-sync";

/** A shop's website sends an order it took. See public/developers/api-orders.md. */
export const POST = (req: NextRequest) =>
  asSite(req, async (business) => {
    after(() => tellWebsite(business)); // the website is up, so try again what didn't reach it
    const o = readPlaced(await readJson<Record<string, unknown>>(req, 100_000));
    if (typeof o === "string") return json({ error: o }, 400);
    const { order, created } = await place(business, o);
    return json({ order, created }, created ? 201 : 200);
  });
