import "server-only";

// Reading and replying to conversations. Every function takes the business id and stays inside it.

import { MAX_TEXT, WINDOW_MS, type ConversationItem, type MessageItem, type Thread, type Via } from "@/lib/inbox";
import type { Draft } from "@/lib/desk";
import { getSettings } from "./desk";
import { isInstagram, sendInstagram } from "./instagram";
import { openOrders } from "./orders";
import { historyOf, latestQuote, tasksFor } from "./quotes";
import { getDb } from "./sql";
import { fillTemplate, isSite, listTemplates, sendTemplate, sendText, WhatsAppError } from "./whatsapp";

const viaOf = (channel: string): Via => (isInstagram(channel) ? "instagram" : isSite(channel) ? "website" : "whatsapp");

export async function listConversations(business: string): Promise<ConversationItem[]> {
  const db = await getDb();
  const rows = await db.query<Omit<ConversationItem, "needs" | "via"> & { draft: string | null; channel: string }>(
    `SELECT c.id, c.name, c.phone, c.draft, ch.phone_number_id AS channel, COALESCE(m.by_ai, 0) AS by_ai, m.body, m.direction, m.sent_at AS at,
       (SELECT COUNT(*) FROM messages u WHERE u.conversation_id = c.id AND u.direction = 'in' AND u.received_at > COALESCE(c.read_at, '')) AS unread
     FROM conversations c JOIN channels ch ON ch.id = c.channel_id
     JOIN messages m ON m.id = (SELECT x.id FROM messages x WHERE x.conversation_id = c.id ORDER BY x.sent_at DESC, x.received_at DESC LIMIT 1)
     WHERE c.business_id = ? ORDER BY m.sent_at DESC LIMIT 200`,
    [business],
  );
  return rows.map(({ draft, channel, ...r }) => {
    const d = draft ? (JSON.parse(draft) as Draft) : null;
    return { ...r, via: viaOf(channel), unread: Number(r.unread), needs: d ? (d.reason ?? "Reply ready to send") : null };
  });
}

export type Conv = { id: string; channel_id: string; name: string | null; phone: string | null; wa_user_id: string | null; phone_number_id: string; waba_id: string; ai_paused: number | null; draft: string | null; email: string | null };

export async function find(business: string, id: string): Promise<Conv | undefined> {
  const db = await getDb();
  return (
    await db.query<Conv>(
      `SELECT c.id, c.channel_id, c.name, c.phone, c.wa_user_id, c.ai_paused, c.draft, c.email, ch.phone_number_id, ch.waba_id
       FROM conversations c JOIN channels ch ON ch.id = c.channel_id WHERE c.id = ? AND c.business_id = ?`,
      [id, business],
    )
  )[0];
}

async function closesAt(conversation: string) {
  const [r] = await (await getDb()).query<{ at: string | null }>("SELECT MAX(sent_at) AS at FROM messages WHERE conversation_id = ? AND direction = 'in'", [conversation]);
  return r?.at ? new Date(Date.parse(r.at) + WINDOW_MS).toISOString() : null;
}

/** The latest 200 messages, oldest first. */
export async function getThread(business: string, id: string): Promise<Thread | null> {
  const c = await find(business, id);
  if (!c) return null;
  const rows = await (await getDb()).query<Omit<MessageItem, "status" | "media"> & { media_id: string | null; wamid: string | null; status: string | null; status_error: string | null }>(
    `SELECT m.id, m.direction, m.type, m.body, m.sent_at AS at, m.received_at, m.wamid, m.error, m.media_id, m.transcript, COALESCE(m.by_ai, 0) AS by_ai, s.status, s.error AS status_error
     FROM messages m LEFT JOIN message_status s ON s.channel_id = m.channel_id AND s.wamid = m.wamid
     WHERE m.conversation_id = ? ORDER BY m.sent_at DESC, m.received_at DESC LIMIT 200`,
    [id],
  );
  const messages = rows.reverse().map(({ wamid, status, status_error, media_id, ...m }): MessageItem => ({
    ...m,
    media: !!media_id && !["voice", "making-voice"].includes(media_id),
    voice: m.direction === "out" && media_id === "voice",
    error: m.error ?? status_error,
    status: m.direction === "in" ? "" : (status ?? (wamid ? "accepted" : m.error ? "failed" : Date.now() - Date.parse(m.at) > 60_000 ? "unknown" : "sending")),
  }));
  const site = isSite(c.phone_number_id);
  const [closes, open, { mode, rules }, history] = await Promise.all([closesAt(id), openOrders(business, id, site), getSettings(business), historyOf(business, id)]);
  const orders = await Promise.all(open.map(async (order) => {
    const [quote, tasks] = await Promise.all([latestQuote(business, order.id), tasksFor(business, order.id)]);
    return { order, quote, tasks, advance: order.total ? Math.ceil((order.total * rules.advance) / 100) : 0 };
  }));
  const { order, quote, tasks, advance } = orders[0] ?? { order: null, quote: null, tasks: [], advance: 0 };
  return { id: c.id, via: viaOf(c.phone_number_id), name: c.name, phone: c.phone, messages, closesAt: closes, order, ai: mode !== "off" && !site, mode, paused: !!c.ai_paused, draft: c.draft ? (JSON.parse(c.draft) as Draft) : null, quote, tasks, orders, history, advance, site: site ? { email: c.email } : null };
}

/** Marks everything up to the newest message the person has actually seen. */
export async function markRead(business: string, id: string, upTo: string) {
  await (await getDb()).query("UPDATE conversations SET read_at = ? WHERE id = ? AND business_id = ? AND COALESCE(read_at, '') < ?", [upTo, id, business, upTo]);
}

export type Result = { ok: true } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Result => ({ ok: false, status, error });
/** Instagram has no templates, so a quiet customer has to write first. */
const QUIET = "It's been over 24 hours since this customer wrote, so Instagram doesn't allow a reply until they write again.";
const noChat = () => fail(409, "This order was placed on your website, so there's no chat to reply in.");

/**
 * Saves the message first, then sends it. `messageId` comes from the browser and is used once,
 * so a double click or a retried request can't message the customer twice.
 */
async function deliver(c: Conv, business: string, messageId: string, type: string, body: string, send: () => Promise<string>, byAi = false): Promise<Result> {
  const db = await getDb();
  const now = new Date().toISOString();
  const added = await db.query(
    `INSERT INTO messages (id, business_id, channel_id, conversation_id, direction, type, body, by_ai, sent_at, received_at)
     VALUES (?, ?, ?, ?, 'out', ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING RETURNING id`,
    [messageId, business, c.channel_id, c.id, type, body, byAi ? 1 : 0, now, now],
  );
  if (!added.length) return { ok: true };
  let wamid: string;
  try {
    wamid = await send();
  } catch (e) {
    const known = e instanceof WhatsAppError;
    if (!known) console.error("[docket] send failed", e);
    const error = !known || e.unsure ? `${isInstagram(c.phone_number_id) ? "Instagram" : "WhatsApp"} didn't confirm this. Check with the customer before sending it again.` : e.message;
    await db.query("UPDATE messages SET error = ? WHERE id = ?", [error, messageId]);
    return fail(502, error);
  }
  // Meta can tell us about our own message before this line runs. Ours is the one to keep.
  await db.query("DELETE FROM messages WHERE channel_id = ? AND wamid = ? AND id <> ? AND by_ai IS NULL", [c.channel_id, wamid, messageId]);
  await db.query("UPDATE messages SET wamid = ? WHERE id = ?", [wamid, messageId]);
  // The owner has answered, so nothing is waiting for them here any more.
  if (!byAi) await db.query("UPDATE conversations SET draft = NULL WHERE id = ?", [c.id]);
  return { ok: true };
}

export async function reply(business: string, id: string, messageId: string, text: string, byAi = false): Promise<Result> {
  const body = text.trim();
  if (!body) return fail(400, "Write a message first.");
  if (body.length > MAX_TEXT) return fail(400, `A message can have up to ${MAX_TEXT} characters.`);
  const c = await find(business, id);
  if (!c) return fail(404, "That conversation wasn't found.");
  if (isSite(c.phone_number_id)) return noChat();
  const closes = await closesAt(id), insta = isInstagram(c.phone_number_id);
  if (!closes || Date.parse(closes) <= Date.now()) return fail(409, insta ? QUIET : "It's been more than 24 hours since the customer's last message. Send a template instead.");
  return deliver(c, business, messageId, "text", body, () => (insta ? sendInstagram(c.phone_number_id, c.wa_user_id, body) : sendText(c.phone_number_id, c, body)), byAi);
}

export async function templatesFor(business: string, id: string) {
  const c = await find(business, id);
  return !c ? null : isSite(c.phone_number_id) || isInstagram(c.phone_number_id) ? [] : listTemplates(c.waba_id);
}

export async function replyWithTemplate(business: string, id: string, messageId: string, name: string, language: string, values: string[]): Promise<Result> {
  const c = await find(business, id);
  if (!c) return fail(404, "That conversation wasn't found.");
  if (isSite(c.phone_number_id)) return noChat();
  if (isInstagram(c.phone_number_id)) return fail(409, QUIET);
  let t;
  try {
    t = (await listTemplates(c.waba_id)).find((x) => x.name === name && x.language === language);
  } catch (e) {
    return fail(502, e instanceof WhatsAppError ? e.message : "Couldn't load your templates.");
  }
  if (!t) return fail(404, "That template isn't available any more.");
  // WhatsApp rejects line breaks and tabs inside a template's blanks.
  const filled = t.fields.map((_, i) => (values[i] ?? "").replace(/\s+/g, " ").trim());
  if (filled.some((v) => !v)) return fail(400, "Fill in every blank in the template.");
  return deliver(c, business, messageId, "template", fillTemplate(t, filled), () => sendTemplate(c.phone_number_id, c, t, filled));
}
