import "server-only";

// Photos, voice notes and files customers send. Docket keeps its own copy, since Meta deletes them after 7 days.

import { isInstagram, openInstagram } from "./instagram";
import { AiError, transcribe } from "./sarvam";
import { getDb } from "./sql";
import { openMedia } from "./whatsapp";

const KEEP = 5 * 1024 * 1024; // larger files, mostly videos, stay with Meta
const MOST = 100 * 1024 * 1024; // WhatsApp's own limit

type Msg = { id: string; type: string; media_id: string; phone_number_id: string; transcript: string | null };

export async function findFile(business: string, conversation: string, message: string): Promise<Msg | undefined> {
  return (
    await (await getDb()).query<Msg>(
      `SELECT m.id, m.type, m.media_id, m.transcript, ch.phone_number_id FROM messages m JOIN channels ch ON ch.id = m.channel_id
       WHERE m.id = ? AND m.conversation_id = ? AND m.business_id = ? AND m.media_id IS NOT NULL`,
      [message, conversation, business],
    )
  )[0];
}

/** Our copy if we have one, otherwise Meta's, which is then saved. Stories are never saved, because they are meant to disappear. */
export async function openFile(m: Msg): Promise<{ data: Buffer; mime: string }> {
  const db = await getDb();
  const [saved] = await db.query<{ mime: string; data: string }>("SELECT mime, data FROM files WHERE message_id = ?", [m.id]);
  if (saved) return { mime: saved.mime, data: Buffer.from(saved.data, "base64") };
  const { body, mime } = isInstagram(m.phone_number_id) ? await openInstagram(m.media_id) : await openMedia(m.phone_number_id, m.media_id);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const c of body as unknown as AsyncIterable<Uint8Array>) {
    size += c.length;
    if (size > MOST) throw new Error("file is larger than WhatsApp allows");
    chunks.push(c);
  }
  const data = Buffer.concat(chunks);
  if (size <= KEEP && m.type !== "story") await db.query("INSERT INTO files (message_id, mime, data) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", [m.id, mime, data.toString("base64")]);
  return { data, mime };
}

/** Keeps a shared post or reel while its link still works, unless it's large. */
export async function keepShared(m: Msg) {
  const { body, size } = await openInstagram(m.media_id);
  await body.cancel();
  if (size && size <= KEEP) await openFile(m);
}

/** Writes out a voice note once and remembers it. */
export async function writeOut(m: Msg): Promise<string> {
  if (m.transcript !== null) return m.transcript;
  if (m.type !== "audio") throw new AiError("Only voice notes can be written out.");
  const { data, mime } = await openFile(m);
  // Instagram's voice notes are sound in a video file.
  const words = await transcribe(data, mime.replace(/^video\/mp4/, "audio/mp4"));
  await (await getDb()).query("UPDATE messages SET transcript = ? WHERE id = ?", [words, m.id]);
  return words;
}
