import "server-only";

// Instagram messages, through Meta's official Instagram API with Unified Login.
// For now it connects one account, whose token is on the server. The token is never logged, stored in the database or sent to the browser.

import { randomUUID } from "node:crypto";
import { conversationFor, forget, list, obj, saveMessage, str, type Arrived } from "./incoming";
import { getDb } from "./sql";
import { WhatsAppError } from "./whatsapp";

const VERSION = "v27.0", LIMIT = 1000; // bytes in one message, set by Instagram
const NOBODY = "Instagram customer"; // until Instagram tells us their name

const token = () => process.env.INSTAGRAM_ACCESS_TOKEN?.trim() || "";
export const canConnect = () => !!token();

/** An Instagram account sits in the channels table under this id, with its username where WhatsApp has its business account. */
export const instagramChannel = (account: string) => `instagram-${account}`;
export const isInstagram = (id: string) => id.startsWith("instagram-");

function base() {
  // Tests point this at a fake server on this computer. Anything that isn't local is ignored, so the token can't be sent elsewhere.
  const fake = process.env.META_GRAPH_URL;
  return fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(fake) ? fake : "https://graph.facebook.com";
}

async function graph<T>(path: string, body?: object | URLSearchParams, wait = 15_000): Promise<T> {
  if (!token()) throw new WhatsAppError("The Instagram access token isn't set on the server.");
  let res: Response;
  try {
    res = await fetch(`${base()}/${VERSION}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Bearer ${token()}`, ...(body && !(body instanceof URLSearchParams) ? { "content-type": "application/json" } : {}) },
      body: body instanceof URLSearchParams ? body : body && JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(wait),
    });
  } catch {
    throw new WhatsAppError("Instagram didn't answer.", 0, true);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: { code?: number } }) | null;
  if (!res.ok || !data || data.error) {
    const code = Number(data?.error?.code ?? -1);
    // A server error without a Meta code doesn't tell us whether the message was accepted.
    if (code === -1) throw new WhatsAppError("Instagram had a problem answering.", 0, res.status >= 500 || res.ok);
    throw new WhatsAppError(code === 190 ? "The Instagram access token has expired or isn't right. Generate a new one and update it on the server." : `Instagram didn't accept this. (Meta code ${code})`, code);
  }
  return data;
}

/** Cuts a long message where a line or word ends, so a link stays whole. Indian scripts use three bytes a letter. */
export function split(text: string, limit = LIMIT): string[] {
  const size = (s: string) => Buffer.byteLength(s), parts: string[] = [];
  let rest = text.trim();
  while (size(rest) > limit) {
    let end = 0, used = 0;
    for (const ch of rest) { used += size(ch); if (used > limit) break; end += ch.length; }
    const room = rest.slice(0, end + 1), line = room.lastIndexOf("\n"), word = Math.max(line, room.lastIndexOf(" "));
    const at = line > end / 3 ? line : word > 0 ? word : end;
    parts.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  return [...parts, rest].filter(Boolean);
}

export async function sendInstagram(channel: string, person: string | null, body: string) {
  let id = "";
  for (const text of split(body)) {
    try {
      const d = await graph<{ message_id?: string }>(`${channel.replace("instagram-", "")}/messages`, { recipient: { id: person }, message: { text } });
      if (!d.message_id) throw new WhatsAppError("Instagram didn't confirm the message.", 0, true);
      id = d.message_id;
    } catch (e) {
      if (id) throw new WhatsAppError("Only part of this message was sent. Check the chat in Instagram before sending it again.");
      throw e;
    }
  }
  return id;
}

/** The connected account's username, or null. */
export async function connectedTo(business: string) {
  const [c] = await (await getDb()).query<{ waba_id: string }>("SELECT waba_id FROM channels WHERE business_id = ? AND phone_number_id LIKE 'instagram-%'", [business]);
  return c?.waba_id ?? null;
}

/** Connects the account the server's token belongs to. Safe to repeat. Returns what went wrong, or null. */
export async function connect(business: string): Promise<string | null> {
  const accounts = list((await graph<{ data?: unknown }>("me/assigned_instagram_accounts?fields=id,username")).data);
  if (accounts.length > 1) return "This access token covers more than one Instagram account. Make one for a single account.";
  const id = accounts[0]?.id;
  // A plain number that long would lose its last digits.
  if (typeof id !== "string" || !/^\d{5,30}$/.test(id)) return "This access token has no Instagram account. Make a new one and choose your account in Meta's window.";
  const db = await getDb(), channel = instagramChannel(id), name = str(accounts[0].username, 60) ?? "Instagram";
  const [there] = await db.query<{ business_id: string }>("SELECT business_id FROM channels WHERE phone_number_id = ?", [channel]);
  if (there && there.business_id !== business) return "This Instagram account is already connected to another business.";
  await graph(`${id}/subscribed_apps`, new URLSearchParams({ subscribed_fields: "messages" }));
  const [mine] = await db.query<{ business_id: string }>(
    `INSERT INTO channels (id, business_id, phone_number_id, waba_id, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (phone_number_id) DO UPDATE SET waba_id = excluded.waba_id WHERE channels.business_id = excluded.business_id RETURNING business_id`, [randomUUID(), business, channel, name, new Date().toISOString()]);
  return mine ? null : "This Instagram account is already connected to another business.";
}

/* ---------- messages from Meta ---------- */

/** What each kind of attachment is saved as, and what the inbox calls it. */
const SHOWN: Record<string, [type: string, body: string]> = {
  image: ["image", "Photo"], sticker: ["image", "Photo"], media: ["share", "Photo or video"], video: ["video", "Video"], audio: ["audio", "Voice note"], file: ["document", "Document"],
  share: ["share", "Shared a post"], ig_post: ["share", "Shared a post"], ig_reel: ["reel", "Shared a reel"], reel: ["reel", "Shared a reel"],
  story: ["story", "Shared a story"], ig_story: ["story", "Shared a story"], story_mention: ["story", "Mentioned you in a story"],
  ephemeral: ["other", "View-once photo or video. Open Instagram to see it"], // Meta never sends these files to anyone
};

/** Files only ever come from Meta's own servers. Our token isn't sent, because the links work without it. */
const isMeta = (url: URL) => (url.protocol === "https:" && /(^|\.)(fbsbx\.com|fbcdn\.net|cdninstagram\.com)$/.test(url.hostname)) || (base().startsWith("http:") && url.origin === base());

/** Downloads a photo, voice note or shared post. Instagram's links stop working after a while. */
export async function openInstagram(link: string) {
  let url = new URL(link);
  for (let hop = 0; hop < 4; hop++) {
    if (!isMeta(url)) throw new WhatsAppError("Instagram gave an unexpected download address.");
    const res = await fetch(url, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(45_000) }).catch(() => null);
    const next = res && res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (next) { url = new URL(next, url); continue; }
    const mime = res?.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    // An error page isn't the file.
    if (!res?.ok || !res.body || mime === "text/html" || mime === "application/json") break;
    return { body: res.body, mime, size: Number(res.headers.get("content-length") ?? 0) };
  }
  throw new WhatsAppError("Instagram no longer has this file.");
}

/** A link Docket can open is kept as the file. A link to a post's page goes in the words instead. */
function linkOf(payload: Record<string, unknown>) {
  try {
    const url = new URL(str(payload.url, 4000) ?? "");
    return { media: isMeta(url) ? url.href : null, page: url.protocol === "https:" && /(^|\.)instagram\.com$/.test(url.hostname) ? url.href : null };
  } catch { return { media: null, page: null }; }
}

/** True if this is a message Docket itself sent a moment ago. Meta sends those back too, sometimes before we know their id. */
async function sentByDocket(conversation: string, text: string) {
  const rows = await (await getDb()).query<{ body: string }>("SELECT body FROM messages WHERE conversation_id = ? AND direction = 'out' AND by_ai IS NOT NULL AND received_at > ?", [conversation, new Date(Date.now() - 10 * 60_000).toISOString()]);
  const plain = (s: string) => s.replace(/\s+/g, " ").trim();
  return rows.some((r) => split(r.body).some((part) => plain(part) === plain(text)));
}

/**
 * Saves the messages in one webhook call. Returns the new ones from customers, and every chat that changed.
 * Throws only if the database fails, so Meta tries again later.
 */
export async function saveInstagram(payload: unknown): Promise<{ arrived: Arrived[]; chats: string[] }> {
  const db = await getDb(), arrived: Arrived[] = [], chats = new Set<string>();
  if (obj(payload).object !== "instagram") return { arrived, chats: [] };
  for (const entry of list(obj(payload).entry)) {
    const account = str(entry.id, 60);
    const [ch] = account ? await db.query<{ id: string; business_id: string }>("SELECT id, business_id FROM channels WHERE phone_number_id = ?", [instagramChannel(account)]) : [];
    if (!ch) { console.warn("[docket] webhook for an Instagram account that isn't connected"); continue; }
    // Meta's docs show messages under "messaging", and other events under "changes". Both are read, in case messages come that way too.
    const events = [...list(entry.messaging), ...list(entry.changes).filter((c) => c.field === "messages").map((c) => obj(c.value))];
    for (const event of events) {
      const m = obj(event.message), at = Number(event.timestamp), mid = str(m.mid, 500), from = str(obj(event.sender).id, 60), to = str(obj(event.recipient).id, 60);
      const out = !!m.is_echo || from === account, person = out ? to : from; // an echo is a message the shop sent, from Docket or from a phone
      if (!mid || !person || person === account || m.is_self) continue;
      const files = list(m.attachments).slice(0, 20), ids = [mid, ...files.slice(1).map((_, i) => `${mid}#${i + 1}`)];
      if (m.is_deleted) {
        await forget(ch.id, [mid, ...Array.from({ length: 19 }, (_, i) => `${mid}#${i + 1}`)]);
        continue;
      }
      const text = str(m.text), story = obj(obj(m.reply_to).story);
      if (!text && !files.length && !m.is_unsupported) continue;
      const conversation = await conversationFor(ch, null, person, null);
      if (out && text && (await sentByDocket(conversation, text))) continue;
      const parts = files.length ? files.map((f, i) => {
        const { media, page } = linkOf(obj(f.payload)), [type, label] = SHOWN[str(f.type) ?? ""] ?? ["other", "Sent something Docket can't show yet"];
        return { type, media, body: [label, str(obj(f.payload).title, 500), page, i ? null : text].filter(Boolean).join(": ") };
      }) : [story.url || story.id ? { type: "story", media: linkOf(story).media, body: `Replied to your story: ${text}` } : text ? { type: "text", media: null, body: text } : { type: "other", media: null, body: "Sent something Docket can't show yet" }];
      for (const [i, part] of parts.entries()) {
        const id = await saveMessage(ch, conversation, { mid: ids[i], ...part, seconds: at > 1e11 ? at / 1000 : at, out });
        if (!id) continue;
        chats.add(conversation);
        if (!out) arrived.push({ business: ch.business_id, conversation, message: id });
        // The owner has answered, so nothing is waiting for them here any more.
        else await db.query("UPDATE conversations SET draft = NULL, read_at = ? WHERE id = ?", [new Date().toISOString(), conversation]);
      }
    }
  }
  return { arrived, chats: [...chats] };
}

/** Asks Instagram for the names of new customers. Never throws: the chat works without one. */
export async function learnNames(chats: string[]) {
  const db = await getDb();
  for (const id of chats) {
    try {
      const [c] = await db.query<{ wa_user_id: string }>("SELECT wa_user_id FROM conversations WHERE id = ? AND (name IS NULL OR name = ?)", [id, NOBODY]);
      if (!c) continue;
      const p = await graph<{ name?: unknown; username?: unknown }>(`${encodeURIComponent(c.wa_user_id)}?fields=name,username`, undefined, 5_000).catch(() => null);
      await db.query("UPDATE conversations SET name = ? WHERE id = ?", [str(p?.name, 200) ?? str(p?.username, 200) ?? NOBODY, id]);
    } catch (e) {
      console.error("[docket] couldn't save an Instagram customer's name", e instanceof Error ? e.message : e);
    }
  }
}
