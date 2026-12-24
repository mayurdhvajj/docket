import type { NextRequest } from "next/server";
import { LANGUAGES, type Language } from "@/lib/orders";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { aiOn } from "@/server/desk";
import { allowAi } from "@/server/orders";
import { translate } from "@/server/sarvam";

const MAX = 1000; // Mayura's limit

/** Translate a reply before it is sent: { text, to }. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    const b = await readJson<{ text?: unknown; to?: unknown }>(req, 20_000);
    const text = typeof b?.text === "string" ? b.text.trim() : "";
    if (!text || typeof b?.to !== "string" || !Object.hasOwn(LANGUAGES, b.to)) return json({ error: "Write a reply first." }, 400);
    if (text.length > MAX) return json({ error: `Replies of up to ${MAX} characters can be translated.` }, 400);
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAi(u.business_id))) return slowDown();
    return json({ text: await translate(text, b.to as Language) });
  });
}
