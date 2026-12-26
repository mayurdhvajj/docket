import type { NextRequest } from "next/server";
import { stockDemo } from "@/server/demo";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";

/** Makes the demo the visitor's own shop: { name, items: [{ name, price }] }. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    if (!u.demo) return json({ error: "This only works in the demo." }, 404);
    const r = await stockDemo(u.business_id, await readJson<{ name?: unknown; items?: unknown }>(req, 20_000));
    return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
  });
}
