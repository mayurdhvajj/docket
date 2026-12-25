import type { NextRequest } from "next/server";
import { SAMPLES } from "@/lib/voice";
import type { Language } from "@/lib/orders";
import { asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { allowAi } from "@/server/orders";
import { speakAs } from "@/server/sarvam";
import { shopVoice } from "@/server/shop-voice";

export const maxDuration = 60;

/** A sentence a customer might hear, in the shop's own voice: { language }. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    const b = await readJson<{ language?: unknown }>(req, 1_000), voice = await shopVoice(u.business_id);
    const language = typeof b?.language === "string" && Object.hasOwn(SAMPLES, b.language) ? (b.language as keyof typeof SAMPLES) : "en-IN";
    if (!voice) return json({ error: "Add a voice first." }, 400);
    if (!(await allowAi(u.business_id))) return slowDown();
    return new Response(new Uint8Array(await speakAs(voice.id, SAMPLES[language].hear, language as Language)), { headers: { "content-type": "audio/ogg", "cache-control": "no-store" } });
  });
}
