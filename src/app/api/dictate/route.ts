import type { NextRequest } from "next/server";
import { aiOn, listItems } from "@/server/desk";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readFile } from "@/server/http";
import { allowAi } from "@/server/orders";
import { dictate } from "@/server/sarvam";

export const maxDuration = 60;

/** Turns the owner's recording into text to check and send. The recording isn't kept. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    if (!(await aiOn(u.business_id))) return aiOff();
    const f = await readFile(req, 1_000_000);
    if (!f || !/^audio\/(webm|mp4|ogg)$/.test(f.mime)) return json({ error: "Record a clip of up to 28 seconds." }, 400);
    if (!(await allowAi(u.business_id))) return slowDown();
    return json({ text: await dictate(f.data, f.mime, (await listItems(u.business_id)).map((i) => i.name)) });
  });
}
