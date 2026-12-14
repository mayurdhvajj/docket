import "server-only";

// Meta Graph API: WhatsApp Cloud API and Instagram Messaging API.
// Docs: developers.facebook.com/docs/whatsapp/cloud-api  ·  developers.facebook.com/docs/instagram-platform

import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config";
import type { Inbound } from "@/lib/commands";

/* ---------------- webhook security ---------------- */

/** Check the X-Hub-Signature-256 header Meta sends with every webhook (HMAC-SHA256 of the raw body). */
export function validSignature(rawBody: string, header: string | null, appSecret: string) {
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const got = header.slice(7);
  return got.length === expected.length && timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

/** The GET handshake Meta does when you save the callback URL. Returns the challenge or null. */
export function verifyHandshake(params: URLSearchParams) {
  const token = config.verifyToken();
  if (!token) return null;
  if (params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === token) return params.get("hub.challenge");
  return null;
}

/* ---------------- sending ---------------- */

export type SendResult = { ok: true; externalId: string } | { ok: false; error: string };

async function graphPost(url: string, token: string, body: unknown): Promise<{ ok: boolean; status: number; json: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, json };
}
const graphError = (json: Record<string, unknown>, status: number) => {
  const e = json.error as { message?: string; code?: number; error_data?: { details?: string } } | undefined;
  return e ? `${e.message ?? "Error"}${e.code ? ` (code ${e.code})` : ""}${e.error_data?.details ? `: ${e.error_data.details}` : ""}` : `HTTP ${status}`;
};

const waBase = () => config.graphBase() || "https://graph.facebook.com";
const igBase = () => config.graphBase() || `https://${config.instagram.host()}`;

export async function sendWhatsAppText(to: string, text: string): Promise<SendResult> {
  const token = config.whatsapp.token();
  const phoneId = config.whatsapp.phoneNumberId();
  if (!token || !phoneId) return { ok: false, error: "WhatsApp is not connected (set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID)" };
  try {
    const r = await graphPost(`${waBase()}/${config.graphVersion()}/${phoneId}/messages`, token, {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: true, body: text.slice(0, 4096) },
    });
    if (!r.ok) return { ok: false, error: graphError(r.json, r.status) };
    const id = (r.json.messages as { id: string }[] | undefined)?.[0]?.id;
    return id ? { ok: true, externalId: id } : { ok: false, error: "WhatsApp accepted the request but returned no message id" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

export async function sendInstagramText(recipientId: string, text: string): Promise<SendResult> {
  const token = config.instagram.token();
  if (!token) return { ok: false, error: "Instagram is not connected (set INSTAGRAM_ACCESS_TOKEN)" };
  try {
    const r = await graphPost(`${igBase()}/${config.graphVersion()}/${config.instagram.accountId()}/messages`, token, {
      recipient: { id: recipientId },
      message: { text: text.slice(0, 1000) },
    });
    if (!r.ok) return { ok: false, error: graphError(r.json, r.status) };
    const id = r.json.message_id as string | undefined;
    return id ? { ok: true, externalId: id } : { ok: false, error: "Instagram accepted the request but returned no message id" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

/** Name and username of an Instagram user who messaged you (best effort). */
export async function instagramProfile(igsid: string): Promise<{ name?: string; username?: string }> {
  const token = config.instagram.token();
  if (!token) return {};
  try {
    const res = await fetch(`${igBase()}/${config.graphVersion()}/${encodeURIComponent(igsid)}?fields=name,username`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return {};
    const j = (await res.json()) as { name?: string; username?: string };
    return { name: j.name, username: j.username };
  } catch {
    return {};
  }
}

/** Check a token works: returns the connected account's display name, or an error. */
export async function checkWhatsApp(): Promise<{ ok: boolean; detail: string }> {
  const token = config.whatsapp.token();
  const phoneId = config.whatsapp.phoneNumberId();
  if (!token || !phoneId) return { ok: false, detail: "Not configured" };
  try {
    const res = await fetch(`${waBase()}/${config.graphVersion()}/${phoneId}?fields=display_phone_number,verified_name,quality_rating`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8_000) });
    const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, detail: graphError(j, res.status) };
    return { ok: true, detail: `${j.verified_name ?? "WhatsApp number"} · ${j.display_phone_number ?? phoneId}${j.quality_rating ? ` · quality ${j.quality_rating}` : ""}` };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}
export async function checkInstagram(): Promise<{ ok: boolean; detail: string }> {
  const token = config.instagram.token();
  if (!token) return { ok: false, detail: "Not configured" };
  try {
    const res = await fetch(`${igBase()}/${config.graphVersion()}/${config.instagram.accountId()}?fields=username,name`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8_000) });
    const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, detail: graphError(j, res.status) };
    return { ok: true, detail: `@${j.username ?? "account"}${j.name ? ` · ${j.name}` : ""}` };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Network error" };
  }
}

/* ---------------- parsing webhooks ---------------- */

export type StatusUpdate = { externalId: string; status: "sent" | "delivered" | "read" | "failed"; error?: string };

type WaMessage = {
  from: string;
  id: string;
  type: string;
  text?: { body: string };
  image?: { caption?: string };
  video?: { caption?: string };
  audio?: { voice?: boolean };
  document?: { filename?: string; caption?: string };
  sticker?: unknown;
  location?: { name?: string; address?: string; latitude?: number; longitude?: number };
  interactive?: { button_reply?: { title: string }; list_reply?: { title: string } };
  button?: { text: string };
  reaction?: { emoji?: string };
  contacts?: { name?: { formatted_name?: string } }[];
};

export function parseWhatsApp(body: unknown): { messages: Inbound[]; statuses: StatusUpdate[] } {
  const messages: Inbound[] = [];
  const statuses: StatusUpdate[] = [];
  const b = body as { object?: string; entry?: { changes?: { field?: string; value?: Record<string, unknown> }[] }[] };
  if (b?.object !== "whatsapp_business_account") return { messages, statuses };
  const myPhoneId = config.whatsapp.phoneNumberId();
  for (const entry of b.entry ?? []) {
    for (const ch of entry.changes ?? []) {
      if (ch.field !== "messages" || !ch.value) continue;
      const v = ch.value as { metadata?: { phone_number_id?: string }; contacts?: { wa_id: string; profile?: { name?: string } }[]; messages?: WaMessage[]; statuses?: { id: string; status: string; errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[] }[] };
      if (myPhoneId && v.metadata?.phone_number_id && v.metadata.phone_number_id !== myPhoneId) continue; // another number on the same app
      const names = new Map((v.contacts ?? []).map((c) => [c.wa_id, c.profile?.name]));
      for (const m of v.messages ?? []) {
        if (m.type === "reaction" || m.type === "unsupported" || m.type === "system") continue;
        let text = "";
        let kind: Inbound["kind"] = "text";
        let attachmentName: string | undefined;
        switch (m.type) {
          case "text": text = m.text?.body ?? ""; break;
          case "image": kind = "image"; text = m.image?.caption || "📷 Sent a photo"; attachmentName = "photo"; break;
          case "video": kind = "image"; text = m.video?.caption || "🎬 Sent a video"; attachmentName = "video"; break;
          case "sticker": text = "Sent a sticker"; break;
          case "audio": kind = "voice"; text = "🎤 Voice note (open WhatsApp to listen: voice transcription is not set up yet)"; attachmentName = "voice note"; break;
          case "document": kind = "pdf"; text = m.document?.caption || `📄 ${m.document?.filename ?? "Sent a document"}`; attachmentName = m.document?.filename ?? "document"; break;
          case "location": text = `📍 ${[m.location?.name, m.location?.address].filter(Boolean).join(", ") || `${m.location?.latitude}, ${m.location?.longitude}`}`; break;
          case "interactive": text = m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? ""; break;
          case "button": text = m.button?.text ?? ""; break;
          case "contacts": text = `Shared a contact: ${m.contacts?.[0]?.name?.formatted_name ?? ""}`; break;
          default: text = `Sent a ${m.type} message`;
        }
        if (!text) continue;
        messages.push({ channel: "whatsapp", from: m.from, name: names.get(m.from), text, kind, externalId: `wa:${m.id}`, attachmentName });
      }
      for (const s of v.statuses ?? []) {
        if (!["sent", "delivered", "read", "failed"].includes(s.status)) continue;
        const err = s.errors?.[0];
        statuses.push({ externalId: `wa:${s.id}`, status: s.status as StatusUpdate["status"], error: err ? `${err.title ?? err.message ?? "Failed"}${err.code ? ` (code ${err.code})` : ""}${err.error_data?.details ? `: ${err.error_data.details}` : ""}` : undefined });
      }
    }
  }
  return { messages, statuses };
}

type IgEvent = {
  sender?: { id: string };
  recipient?: { id: string };
  message?: { mid: string; text?: string; is_echo?: boolean; is_deleted?: boolean; is_unsupported?: boolean; attachments?: { type: string }[]; reply_to?: unknown };
  read?: { mid: string };
  postback?: { mid?: string; title?: string; payload?: string };
};

export type IgEcho = { to: string; text: string; externalId: string };

export function parseInstagram(body: unknown): { messages: Inbound[]; echoes: IgEcho[]; reads: StatusUpdate[] } {
  const messages: Inbound[] = [];
  const echoes: IgEcho[] = [];
  const reads: StatusUpdate[] = [];
  const b = body as { object?: string; entry?: { id?: string; messaging?: IgEvent[]; changes?: { field?: string; value?: IgEvent }[] }[] };
  if (b?.object !== "instagram") return { messages, echoes, reads };
  for (const entry of b.entry ?? []) {
    const events: IgEvent[] = [...(entry.messaging ?? []), ...(entry.changes ?? []).filter((c) => c.field === "messages" && c.value).map((c) => c.value!)];
    for (const ev of events) {
      if (ev.read?.mid) { reads.push({ externalId: `ig:${ev.read.mid}`, status: "read" }); continue; }
      const m = ev.message;
      if (ev.postback && ev.sender) {
        messages.push({ channel: "instagram", from: ev.sender.id, text: ev.postback.title || ev.postback.payload || "Tapped a button", kind: "text", externalId: `ig:${ev.postback.mid ?? `pb-${ev.sender.id}-${Date.now()}`}` });
        continue;
      }
      if (!m || !ev.sender || m.is_deleted || m.is_unsupported) continue;
      const att = m.attachments?.[0]?.type;
      const text = m.text || (att === "image" ? "📷 Sent a photo" : att === "audio" ? "🎤 Voice message (open Instagram to listen)" : att === "video" || att === "ig_reel" || att === "reel" ? "🎬 Shared a video" : att === "share" || att === "ig_post" ? "Shared a post" : att === "story_mention" ? "Mentioned you in their story" : att ? `Sent a ${att}` : "");
      if (!text) continue;
      if (m.is_echo) {
        if (ev.recipient) echoes.push({ to: ev.recipient.id, text, externalId: `ig:${m.mid}` });
        continue;
      }
      messages.push({ channel: "instagram", from: ev.sender.id, text, kind: att === "image" ? "image" : att === "audio" ? "voice" : "text", externalId: `ig:${m.mid}`, attachmentName: att });
    }
  }
  return { messages, echoes, reads };
}
