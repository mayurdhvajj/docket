import "server-only";

// Turns WhatsApp webhook payloads into conversations, messages and delivery updates.
// Meta repeats deliveries and sends them out of order, so everything here is safe to run twice.

import { randomUUID } from "node:crypto";
import { getDb } from "./sql";
import { explain } from "./whatsapp";

type Obj = Record<string, unknown>;
export const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
export const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : []);
export const str = (v: unknown, max = 5000): string | null => (typeof v === "string" && v ? v.replaceAll("\0", "").slice(0, max) : null);
const digits = (v: unknown) => str(v, 40)?.replace(/\D/g, "") || null;

type Channel = { id: string; business_id: string };

/** WhatsApp sends whole seconds since 1970. A missing, future or just-now time becomes now, so a quick answer isn't filed before the message it answers. */
function when(v: unknown) {
  const ms = Number(v) * 1000;
  return new Date(ms > 0 && ms < Date.now() - 2000 ? ms : Date.now()).toISOString();
}

/** Kinds WhatsApp tells us about without sending what's in them. */
const LEFT_OUT: Record<string, string> = { poll_creation: "Sent a poll. Open WhatsApp to see it", poll_update: "Voted in a poll", gif: "Sent a GIF. Open WhatsApp to see it", group_invite: "Sent a group invite. Open WhatsApp to see it" };

/** What the inbox shows for each kind of message. Null means there is nothing to show. */
function describe(m: Obj): { body: string; media: string | null } | null {
  const type = str(m.type) ?? "";
  const part = obj(m[type]);
  const caption = str(part.caption);
  const media = str(part.id, 200);
  const label = (name: string, extra: string | null = caption) => ({ body: extra ? `${name}: ${extra}` : name, media });
  switch (type) {
    case "text": return { body: str(part.body) ?? "", media: null };
    case "image": return label("Photo");
    case "video": return label("Video");
    case "sticker": return label("Sticker");
    case "audio": return label(part.voice ? "Voice note" : "Audio");
    case "document": return label("Document", [str(part.filename, 200), caption].filter(Boolean).join(", ") || null);
    case "location": return label("Location", [str(part.name, 200), str(part.address, 500)].filter(Boolean).join(", ") || `${part.latitude}, ${part.longitude}`);
    case "contacts": {
      const c = list(m.contacts)[0], phone = list(c?.phones)[0];
      return label("Shared a contact", [str(obj(c?.name).formatted_name, 200), str(phone?.phone, 40)].filter(Boolean).join(", ") || null);
    }
    case "order": return label("Order from your WhatsApp catalogue", [...list(part.product_items).slice(0, 30).map((i) => `${i.quantity} × ${str(i.product_retailer_id, 100)}${i.item_price ? ` at ${str(i.currency, 5) ?? ""} ${i.item_price}` : ""}`), str(part.text)].filter(Boolean).join(", ") || null);
    case "unsupported": return { body: LEFT_OUT[str(part.type, 40) ?? ""] ?? "Sent something only WhatsApp can show, such as a view-once photo. Open WhatsApp to see it", media: null };
    case "button": return { body: str(part.text) ?? "Tapped a button", media: null };
    case "interactive": return { body: str(obj(part.button_reply).title) ?? str(obj(part.list_reply).title) ?? (str(obj(part.product).title, 200) ? `Asked about ${str(obj(part.product).title, 200)}` : "Replied to a menu"), media: null };
    case "reaction": return part.emoji ? { body: `Reacted ${str(part.emoji, 20)}`, media: null } : null;
    case "system": return null;
    default: return { body: "Sent something Docket can't show yet", media: null };
  }
}

export async function conversationFor(ch: Channel, phone: string | null, userId: string | null, name: string | null): Promise<string> {
  const db = await getDb();
  type Conv = { id: string; phone: string | null; wa_user_id: string | null; name: string | null };
  const by = async (col: "phone" | "wa_user_id", v: string | null) =>
    v ? (await db.query<Conv>(`SELECT id, phone, wa_user_id, name FROM conversations WHERE channel_id = ? AND ${col} = ?`, [ch.id, v]))[0] : undefined;

  // The user id identifies the person. A phone number can be passed on to someone else.
  let c = await by("wa_user_id", userId);
  const holder = await by("phone", phone);
  if (holder && holder.id !== c?.id) {
    if (!c && (!userId || !holder.wa_user_id)) c = holder;
    else await db.query("UPDATE conversations SET phone = NULL WHERE id = ?", [holder.id]);
  }
  if (!c) {
    await db.query("INSERT INTO conversations (id, business_id, channel_id, phone, wa_user_id, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", [
      randomUUID(), ch.business_id, ch.id, phone, userId, name, new Date().toISOString(),
    ]);
    c = (await by("wa_user_id", userId)) ?? (await by("phone", phone));
    if (!c) throw new Error("conversation was not saved");
  }
  if ((phone && phone !== c.phone) || (userId && userId !== c.wa_user_id) || (name && name !== c.name))
    await db.query("UPDATE conversations SET phone = COALESCE(?, phone), wa_user_id = COALESCE(?, wa_user_id), name = COALESCE(?, name) WHERE id = ?", [phone, userId, name, c.id]);
  return c.id;
}

/** Saves one message from a customer, or one the shop sent outside Docket. Returns its id, or null if we already had it. */
export async function saveMessage(ch: Channel, conversation: string, m: { mid: string; type: string; body: string; media: string | null; seconds: unknown; out?: boolean }): Promise<string | null> {
  const [added] = await (await getDb()).query<{ id: string }>(
    `INSERT INTO messages (id, business_id, channel_id, conversation_id, wamid, direction, type, body, media_id, sent_at, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id`,
    [randomUUID(), ch.business_id, ch.id, conversation, m.mid, m.out ? "out" : "in", m.type, m.body, m.media, when(m.seconds), new Date().toISOString()],
  );
  return added?.id ?? null;
}

/** The owner answered from their phone, so nothing waits for them here, unless the customer has written again since. */
export async function answeredElsewhere(conversation: string, message: string) {
  await (await getDb()).query(
    `UPDATE conversations SET draft = NULL, read_at = ? WHERE id = ? AND NOT EXISTS (
       SELECT 1 FROM messages WHERE conversation_id = ? AND direction = 'in' AND sent_at > (SELECT sent_at FROM messages WHERE id = ?))`,
    [new Date().toISOString(), conversation, conversation, message],
  );
}

/** The sender took these messages back, so their words and our copies of the files go too. */
export async function forget(channel: string, mids: string[]) {
  const db = await getDb(), marks = mids.map(() => "?").join();
  await db.query(`DELETE FROM files WHERE message_id IN (SELECT id FROM messages WHERE channel_id = ? AND wamid IN (${marks}))`, [channel, ...mids]);
  await db.query(`UPDATE messages SET type = 'other', body = 'Deleted this message', transcript = NULL, media_id = NULL WHERE channel_id = ? AND wamid IN (${marks})`, [channel, ...mids]);
}

const STEPS: Record<string, number> = { sent: 1, delivered: 2, read: 3, played: 4, failed: 9 };

export type Arrived = { business: string; conversation: string; message: string; /** How long to wait for more messages, in ms. */ wait?: number };

/**
 * Saves everything in one webhook call. Returns the new messages from customers, and the ones the shop sent from the WhatsApp Business app.
 * Throws only if the database fails, so Meta tries again later.
 */
export async function saveWebhook(payload: unknown): Promise<{ arrived: Arrived[]; sent: Arrived[] }> {
  const db = await getDb();
  const arrived: Arrived[] = [], sent: Arrived[] = [];
  for (const entry of list(obj(payload).entry)) {
    for (const change of list(entry.changes)) {
      // Echoes are what the owner types in the WhatsApp Business app, for numbers used in both places.
      const out = change.field === "smb_message_echoes";
      if (change.field !== "messages" && !out) continue;
      const v = obj(change.value);
      const numberId = str(obj(v.metadata).phone_number_id, 60);
      const [ch] = numberId ? await db.query<Channel>("SELECT id, business_id FROM channels WHERE phone_number_id = ?", [numberId]) : [];
      if (!ch) {
        console.warn("[docket] webhook for a WhatsApp number that isn't connected");
        continue;
      }

      const people = list(v.contacts);
      for (const m of list(out ? v.message_echoes : v.messages)) {
        const older = str(obj(m.revoke).original_message_id ?? obj(m.edit).original_message_id, 300);
        if (m.type === "revoke" || m.type === "edit") {
          const edited = obj(obj(m.edit).message), now = m.type === "edit" ? describe(edited) : null;
          if (older && m.type === "revoke") await forget(ch.id, [older]);
          else if (older && now) await db.query("UPDATE messages SET body = ? WHERE channel_id = ? AND wamid = ? AND direction = ? AND type <> 'other'", [now.body, ch.id, older, out ? "out" : "in"]);
          continue;
        }
        const wamid = str(m.id, 300);
        const phone = digits(out ? m.to : m.from);
        const userId = str(out ? m.to_user_id : m.from_user_id, 200);
        const shown = describe(m);
        if (!wamid || !(phone || userId) || !shown) continue;
        const person = people.find((p) => (userId && p.user_id === userId) || (phone && digits(p.wa_id) === phone));
        const conversation = await conversationFor(ch, phone, userId, str(obj(person?.profile).name, 200));
        const id = await saveMessage(ch, conversation, { mid: wamid, type: str(m.type, 40) ?? "unknown", body: shown.body, media: shown.media, seconds: m.timestamp, out });
        if (!id) continue;
        (out ? sent : arrived).push({ business: ch.business_id, conversation, message: id });
        if (out) await answeredElsewhere(conversation, id);
      }

      for (const s of list(v.statuses)) {
        const wamid = str(s.id, 300);
        const status = str(s.status, 20) ?? "";
        const step = STEPS[status];
        if (!wamid || !step) continue;
        const err = list(s.errors)[0];
        // Only ever moves forward: a late "sent" can't undo "read" or "failed".
        await db.query(
          `INSERT INTO message_status (channel_id, wamid, status, step, error) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (channel_id, wamid) DO UPDATE SET status = excluded.status, step = excluded.step, error = excluded.error
           WHERE message_status.step < excluded.step`,
          [ch.id, wamid, status, step, err ? explain(Number(err.code), str(err.title, 200) ?? undefined) : null],
        );
      }
    }
  }
  return { arrived, sent };
}
