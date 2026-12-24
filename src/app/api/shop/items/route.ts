import type { NextRequest } from "next/server";
import { listItems, removeItem, saveItems } from "@/server/desk";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";

/** Add or update catalogue items: { items }. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    const wrong = await saveItems(u.business_id, (await readJson<{ items?: unknown }>(req))?.items);
    return wrong ? json({ error: wrong }, 400) : json({ items: await listItems(u.business_id) });
  });
}
/** Remove one item: { id }. Quotes already sent keep their own copy. */
export async function DELETE(req: NextRequest) {
  return asUser(req, async (u) => {
    const id = (await readJson<{ id?: unknown }>(req, 1_000))?.id;
    if (typeof id !== "string") return json({ error: "Please try again." }, 400);
    await removeItem(u.business_id, id);
    return json({ items: await listItems(u.business_id) });
  });
}
