import "server-only";

// Calls to Meta's official WhatsApp Cloud API.
// The access token stays on the server: it is never logged, stored in the database or sent to the browser.

const VERSION = "v27.0";

function base() {
  // Tests point this at a fake server on this computer. Anything that isn't local is ignored, so the token can't be sent elsewhere.
  const fake = process.env.META_GRAPH_URL;
  if (fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(fake)) return fake;
  return "https://graph.facebook.com";
}

const token = () => process.env.META_ACCESS_TOKEN?.trim() || process.env.meta_token_test?.trim() || "";

/** `unsure` means Meta didn't answer, so the message may or may not have gone out. */
export class WhatsAppError extends Error {
  constructor(message: string, readonly code = 0, readonly unsure = false) {
    super(message);
  }
}

const EXPLAIN: Record<number, string> = {
  0: "Meta didn't accept the access token. Generate a new one and update it on the server.",
  10: "Docket isn't allowed to use this WhatsApp account. In Meta Business Settings, assign the account to the system user whose token Docket uses.",
  190: "The WhatsApp access token has expired. Generate a new one and update it on the server.",
  130429: "Too many messages at once. Wait a minute and try again.",
  131026: "WhatsApp couldn't deliver this. The number may not be on WhatsApp, or their app needs updating.",
  131030: "This is a test number, so add the customer's number to the recipient list in Meta's API setup first.",
  131031: "Meta has restricted or locked this WhatsApp account. Check WhatsApp Manager.",
  131047: "It's been more than 24 hours since the customer's last message. Send a template instead.",
  132000: "The template needs a different number of details filled in.",
  132001: "That template isn't approved in this language.",
};
export const explain = (code: number, fallback = "WhatsApp couldn't send this message.") => EXPLAIN[code] ?? `${fallback} (Meta code ${code})`;

async function graph<T>(path: string, body?: unknown): Promise<T> {
  if (!token()) throw new WhatsAppError("The WhatsApp access token isn't set on the server.");
  let res: Response;
  try {
    res = await fetch(`${base()}/${VERSION}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Bearer ${token()}`, ...(body && !(body instanceof FormData) ? { "content-type": "application/json" } : {}) },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new WhatsAppError("WhatsApp didn't answer.", 0, true);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: { code?: number } }) | null;
  if (!res.ok || !data || data.error) {
    const code = Number(data?.error?.code ?? -1);
    // A server error without a Meta code doesn't tell us whether the message was accepted.
    if (code === -1) throw new WhatsAppError("WhatsApp had a problem answering.", 0, res.status >= 500 || res.ok);
    throw new WhatsAppError(explain(code), code);
  }
  return data;
}

export type Recipient = { phone: string | null; wa_user_id: string | null };
const to = (r: Recipient) => (r.phone ? { to: `+${r.phone}` } : { recipient: r.wa_user_id });

/** A visitor's demo shop has no WhatsApp number. Its messages are kept in Docket and never reach Meta. */
export const isDemo = (id: string) => id.startsWith("demo-");

/** Orders from a shop's website sit in a channel of their own. There's nobody to message in it. */
export const siteChannel = (business: string) => `website-${business}`;
export const isSite = (id: string) => id.startsWith("website-");

async function send(phoneNumberId: string, r: Recipient, content: object) {
  if (isDemo(phoneNumberId)) return `demo.${crypto.randomUUID()}`;
  const d = await graph<{ messages?: { id?: string }[] }>(`${phoneNumberId}/messages`, { messaging_product: "whatsapp", recipient_type: "individual", ...to(r), ...content });
  const id = d.messages?.[0]?.id;
  if (!id) throw new WhatsAppError("WhatsApp didn't confirm the message.", 0, true);
  return id;
}

export const sendText = (phoneNumberId: string, r: Recipient, body: string) => send(phoneNumberId, r, { type: "text", text: { body, preview_url: true } });

/** Sends a recording that plays like one made in WhatsApp. It must be mono Opus in an Ogg file. */
export async function sendVoice(phoneNumberId: string, r: Recipient, audio: Buffer) {
  if (isDemo(phoneNumberId)) return;
  const f = new FormData();
  f.append("messaging_product", "whatsapp");
  f.append("type", "audio/ogg");
  f.append("file", new Blob([new Uint8Array(audio)], { type: "audio/ogg" }), "reply.ogg");
  const { id } = await graph<{ id?: string }>(`${phoneNumberId}/media`, f);
  if (!id) throw new WhatsAppError("WhatsApp didn't take the recording.");
  await send(phoneNumberId, r, { type: "audio", audio: { id, voice: true } });
}

export type Template = { name: string; language: string; body: string; fields: string[]; named: boolean };

export const sendTemplate = (phoneNumberId: string, r: Recipient, t: Template, values: string[]) =>
  send(phoneNumberId, r, {
    type: "template",
    template: {
      name: t.name,
      language: { code: t.language },
      ...(t.fields.length ? { components: [{ type: "body", parameters: t.fields.map((f, i) => ({ type: "text", ...(t.named ? { parameter_name: f } : {}), text: values[i] })) }] } : {}),
    },
  });

/** Approved templates Docket can fill in: text only, with any blanks in the main text. */
export async function listTemplates(wabaId: string): Promise<Template[]> {
  if (isDemo(wabaId)) return [];
  type Raw = { name: string; language: string; status: string; components?: { type: string; format?: string; text?: string; buttons?: unknown[] }[] };
  const d = await graph<{ data?: Raw[] }>(`${wabaId}/message_templates?status=APPROVED`);
  return (d.data ?? []).flatMap((t) => {
    const parts = t.components ?? [];
    const body = parts.find((c) => c.type === "BODY")?.text;
    const other = parts.filter((c) => c.type !== "BODY");
    if (t.status !== "APPROVED" || !body) return [];
    if (other.some((c) => (c.type === "HEADER" && c.format !== "TEXT") || !["HEADER", "FOOTER", "BUTTONS"].includes(c.type) || JSON.stringify([c.text, c.buttons]).includes("{{"))) return [];
    const fields = [...new Set([...body.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))];
    const named = fields.some((f) => !/^\d+$/.test(f));
    if (!named) fields.sort((a, b) => Number(a) - Number(b));
    return [{ name: t.name, language: t.language, body, fields, named }];
  });
}

export const fillTemplate = (t: Template, values: string[]) => t.body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, f: string) => values[t.fields.indexOf(f)] ?? "");

/** Downloads a photo, voice note or file a customer sent. Meta only keeps these for 7 days. */
export async function openMedia(phoneNumberId: string, mediaId: string) {
  const gone = "WhatsApp no longer has this file. It only keeps them for 7 days.";
  if (isDemo(phoneNumberId)) throw new WhatsAppError("This demo file is gone.");
  const d = await graph<{ url?: string; mime_type?: string }>(`${encodeURIComponent(mediaId)}?phone_number_id=${phoneNumberId}`).catch((e) => {
    throw e instanceof WhatsAppError && e.code === 100 ? new WhatsAppError(gone, 100) : e;
  });
  const url = new URL(d.url ?? "about:blank");
  // The download needs our access token, so it only ever goes to Meta.
  const meta = url.protocol === "https:" && /(^|\.)(fbsbx\.com|facebook\.com|fbcdn\.net|whatsapp\.net)$/.test(url.hostname);
  if (!meta && url.origin !== base()) throw new WhatsAppError("WhatsApp gave an unexpected download address.");
  const res = await fetch(url, { headers: { authorization: `Bearer ${token()}` }, cache: "no-store", signal: AbortSignal.timeout(45_000) }).catch(() => null);
  if (!res?.ok || !res.body) throw new WhatsAppError(res?.status === 404 ? gone : "WhatsApp couldn't send this file. Please try again.");
  return { body: res.body, mime: d.mime_type ?? "application/octet-stream" };
}

/** Confirms the token can use this number, and returns the number people see. */
export async function checkNumber(phoneNumberId: string) {
  const d = await graph<{ id?: string; display_phone_number?: string }>(`${phoneNumberId}?fields=id,display_phone_number`);
  return d.display_phone_number ?? null;
}

/** Asks Meta to send this WhatsApp account's messages to our app. Safe to repeat. */
export const subscribe = (wabaId: string) => graph(`${wabaId}/subscribed_apps`, {});
