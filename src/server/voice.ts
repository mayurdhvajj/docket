import "server-only";

// A customer who sends a voice note gets one back: the reply Docket just sent in writing, read out in the shop's own voice, or by Bulbul.
// The written reply always goes first, so prices, dates and payment details never depend on the recording.

import { getSettings } from "./desk";
import { find } from "./inbox";
import { isInstagram } from "./instagram";
import { hasSecret, languageOf, speakable } from "./order-prompt";
import { allowAi } from "./orders";
import { speakAs, speakOut, spokenLanguage } from "./sarvam";
import { shopVoice } from "./shop-voice";
import { getDb } from "./sql";
import { sendVoice } from "./whatsapp";

const ICON = 512 * 1024; // WhatsApp shows larger recordings as a plain download

/** Never throws: the customer already has the reply in writing. */
export async function voiceReply(business: string, conversation: string, message: string, text: string) {
  try {
    const { mode, rules } = await getSettings(business), words = speakable(text);
    if (mode === "off" || !rules.voice || !words || hasSecret(words)) return;
    const db = await getDb();
    const [last] = await db.query<{ type: string; transcript: string | null }>("SELECT type, transcript FROM messages WHERE conversation_id = ? AND business_id = ? AND direction = 'in' AND type <> 'reaction' ORDER BY received_at DESC, id DESC LIMIT 1", [conversation, business]);
    if (last?.type !== "audio" || !(await allowAi(business))) return;
    const c = await find(business, conversation);
    if (c && isInstagram(c.phone_number_id)) return; // text only for now
    // Marked first, so a retried request can't send a second recording.
    const [mine] = await db.query("UPDATE messages SET media_id = 'making-voice' WHERE id = ? AND business_id = ? AND direction = 'out' AND error IS NULL AND media_id IS NULL RETURNING id", [message, business]);
    if (!c || !mine) return;
    // Only Hindi and Marathi share a script. Every other language is known from its letters.
    const language = languageOf(words, /[\u0900-\u097f]/.test(words) ? await spokenLanguage(last.transcript || words) : "en-IN");
    const own = await shopVoice(business);
    // If their own voice can't be used right now, Bulbul's is better than none.
    const audio = await (own ? speakAs(own.id, words, language).catch(() => speakOut(words, language)) : speakOut(words, language));
    if (audio.length > ICON) return;
    await sendVoice(c.phone_number_id, c, audio);
    await db.query("INSERT INTO files (message_id, mime, data) VALUES (?, 'audio/ogg', ?) ON CONFLICT DO NOTHING", [message, audio.toString("base64")]);
    await db.query("UPDATE messages SET media_id = 'voice' WHERE id = ?", [message]);
  } catch (e) {
    console.error("[docket] couldn't send a voice reply", e instanceof Error ? e.message : e);
  }
}
