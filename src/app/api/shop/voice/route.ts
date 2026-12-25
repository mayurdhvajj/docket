import type { NextRequest } from "next/server";
import { LANGUAGES, type Language } from "@/lib/orders";
import { allowAttempt } from "@/server/auth";
import { aiOn } from "@/server/desk";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { addVoice, choices, isDemo, pickVoice, removeVoice, shopVoice } from "@/server/shop-voice";

export const maxDuration = 60;

const MOST = 1_500_000;
const state = async (business: string) => { const demo = await isDemo(business); return { demo, voice: (await shopVoice(business))?.name ?? null, saved: demo ? [] : await choices(business) }; };
const noDemo = () => json({ error: "The demo can't copy voices." }, 403);
const agree = () => json({ error: "Tick the box to say you may use this voice." }, 400);
/** Seconds of sound in a plain 16-bit mono WAV file, as our own page makes it. Null for anything else. */
const seconds = (b: Buffer) => (b.length > 44 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WAVE" && b.readUInt16LE(22) === 1 && b.readUInt16LE(34) === 16 && b.readUInt32LE(24) >= 8000 ? (b.length - 44) / 2 / b.readUInt32LE(24) : null);

export const GET = (req: NextRequest) => asUser(req, async (u) => json(await state(u.business_id)));

/** Makes a voice from the owner's recording. The recording goes to Sarvam and isn't kept here. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    if (await isDemo(u.business_id)) return noDemo();
    if (!(await aiOn(u.business_id))) return aiOff();
    if (Number(req.headers.get("content-length") ?? MOST + 1) > MOST) return json({ error: "Record 10 to 15 seconds." }, 400);
    const f = await req.formData().catch(() => null), file = f?.get("clip"), name = String(f?.get("name") ?? "").replace(/\s+/g, " ").trim(), language = String(f?.get("language") ?? "");
    if (!f || !(file instanceof Blob) || !Object.hasOwn(LANGUAGES, language)) return json({ error: "Record 10 to 15 seconds." }, 400);
    if (!name || name.length > 60) return json({ error: "Write whose voice this is." }, 400);
    if (f.get("agreed") !== "yes") return agree();
    const clip = Buffer.from(await file.arrayBuffer()), long = seconds(clip);
    if (long === null || long < 8 || long > 16) return json({ error: "Record 10 to 15 seconds." }, 400);
    if (!(await allowAttempt(`voice:${u.business_id}`, 5))) return slowDown();
    await addVoice(u.business_id, clip, name, language as Language);
    return json(await state(u.business_id));
  });
}
/** Uses a voice already saved in this server's Sarvam account: { id, agreed }. */
export async function PUT(req: NextRequest) {
  return asUser(req, async (u) => {
    if (await isDemo(u.business_id)) return noDemo();
    const b = await readJson<{ id?: unknown; agreed?: unknown }>(req, 1_000);
    if (b?.agreed !== true) return agree();
    if (typeof b.id !== "string") return json({ error: "Choose a voice." }, 400);
    await pickVoice(u.business_id, b.id);
    return json(await state(u.business_id));
  });
}
export const DELETE = (req: NextRequest) => asUser(req, async (u) => { await removeVoice(u.business_id); return json(await state(u.business_id)); });
