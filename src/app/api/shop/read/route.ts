import type { NextRequest } from "next/server";
import { allowAttempt } from "@/server/auth";
import { aiOn } from "@/server/desk";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readFile } from "@/server/http";
import { allowAi } from "@/server/orders";
import { readPriceList } from "@/server/sarvam";

export const maxDuration = 60;

// What the file really is, whatever its name says.
const kind = (b: Buffer) => (b.subarray(0, 5).toString("latin1") === "%PDF-" ? "application/pdf" : b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b.subarray(1, 4).toString("latin1") === "PNG" ? "image/png" : null);

/** Reads a photo or PDF of a price list. Nothing is saved: the owner checks the items first. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    if (!(await aiOn(u.business_id))) return aiOff();
    const f = await readFile(req, 4_000_000), mime = f && kind(f.data);
    if (!f || !mime) return json({ error: "Use a photo or PDF under 4 MB." }, 400);
    // Reading a photo costs more than a message, so demos get only a few.
    if (u.demo && !((await allowAttempt(`read:${u.business_id}`, 4)) && (await allowAttempt("read:demos", 40)))) return slowDown();
    if (!(await allowAi(u.business_id))) return slowDown();
    const items = await readPriceList(f.data, mime);
    return items.length ? json({ items }) : json({ error: "No items found. Try a straighter, sharper photo of the list." }, 422);
  });
}
