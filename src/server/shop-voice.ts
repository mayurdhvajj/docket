import "server-only";

// The shop's own voice for voice replies. All voices live in one Sarvam account, so a shop only ever
// reaches the one kept here for it. Only the shop that runs this server may pick from the whole account.

import type { Language } from "@/lib/orders";
import { AiError, deleteVoice, makeVoice, savedVoices } from "./sarvam";
import { getDb } from "./sql";

const MADE = "docket-"; // names of voices Docket makes for shops, never offered to anyone else

type Row = { voice_id: string | null; voice_name: string | null; voice_made: number | null; demo_until: string | null };
const row = async (business: string) => (await (await getDb()).query<Row>("SELECT voice_id, voice_name, voice_made, demo_until FROM businesses WHERE id = ?", [business]))[0];

export async function shopVoice(business: string): Promise<{ id: string; name: string } | null> {
  const b = await row(business);
  return b?.voice_id ? { id: b.voice_id, name: b.voice_name ?? "Your voice" } : null;
}
/** Anyone can open a demo, so it can't copy voices. */
export const isDemo = async (business: string) => !!(await row(business))?.demo_until;

/** The first real shop on this server is the one whose Sarvam key it uses. */
async function runsServer(business: string) {
  const [first] = await (await getDb()).query<{ id: string }>("SELECT id FROM businesses WHERE demo_until IS NULL ORDER BY created_at, id LIMIT 1");
  return first?.id === business;
}
export const choices = async (business: string) => ((await runsServer(business)) ? (await savedVoices().catch(() => [])).filter((v) => !v.name.startsWith(MADE)) : []);

async function keep(business: string, id: string | null, name: string | null, made: boolean) {
  const old = await row(business);
  await (await getDb()).query("UPDATE businesses SET voice_id = ?, voice_name = ?, voice_made = ?, voice_agreed = ? WHERE id = ?", [id, name, made ? 1 : 0, id ? new Date().toISOString() : null, business]);
  // A voice we made for this shop has no other use. One they saved at Sarvam themselves stays there.
  if (old?.voice_id && old.voice_made && old.voice_id !== id) await deleteVoice(old.voice_id).catch(() => console.error("[docket] couldn't delete an old voice at Sarvam"));
}
export async function addVoice(business: string, clip: Buffer, name: string, language: Language) {
  await keep(business, await makeVoice(clip, `${MADE}${business}`.slice(0, 100), language), name, true);
}
export async function pickVoice(business: string, id: string) {
  const v = (await choices(business)).find((x) => x.id === id);
  if (!v) throw new AiError("That voice isn't available.");
  await keep(business, v.id, v.name, false);
}
export const removeVoice = (business: string) => keep(business, null, null, false);
