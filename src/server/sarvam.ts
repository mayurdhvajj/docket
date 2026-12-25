import "server-only";

// Calls to Sarvam AI: Saaras (voice notes to text), Sarvam 105B (chat to order details, answers), Sarvam Prism (what kind of message it is) and Mayura (replies in the customer's language),
// Bulbul (replies read out), Dictate (the owner's speech to text) and Document AI (price lists).
// Customer names, phone numbers and account ids are never sent: only the words of the chat or the voice note itself.

import type { Language, OrderFields } from "@/lib/orders";
import { INTENTS, weigh, type Intent } from "@/lib/desk";
import { splitVoice } from "./ogg";
import { agreedSplit, apartRequest, answerRequest, asksFor, cleanAnswers, cleanList, cleanMatch, decisionRequest, filesGiven, givenRequest, languageOf, matchRequest, orderRequest, parseAnswer, PRICE_LIST, splitRequest, stillOpen, type Known, type Listed, type Piece, type Sellable } from "./order-prompt";

const key = () => process.env.SARVAM_API_KEY?.trim() || process.env.sarvam_api_key?.trim() || "";
export const hasAi = () => !!key();

function base() {
  // Tests point this at a fake server on this computer. Anything that isn't local is ignored.
  const fake = process.env.SARVAM_URL;
  return fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(fake) ? fake : "https://api.sarvam.ai";
}

export class AiError extends Error {}

async function call<T>(path: string, body: object | FormData | null, timeout = 30_000): Promise<T> {
  if (!key()) throw new AiError("The Sarvam API key isn't set on the server.");
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(base() + path, {
      method: body ? "POST" : "GET",
      headers: { "api-subscription-key": key(), ...(form || !body ? {} : { "content-type": "application/json" }) },
      body: form ? body : body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw new AiError("Sarvam didn't answer. Please try again.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: { code?: string; request_id?: string } }) | null;
  if (res.ok && data) return data;
  const code = data?.error?.code ?? "";
  console.error("[docket] Sarvam error", path, res.status, code, data?.error?.request_id ?? "");
  if (res.status === 401 || res.status === 403) throw new AiError("Sarvam didn't accept the API key. Check it on the server.");
  if (code === "insufficient_quota_error" || res.status === 402) throw new AiError("Your Sarvam credits have run out.");
  if (res.status === 429) throw new AiError("Sarvam is busy right now. Wait a minute and try again.");
  throw new AiError("Sarvam couldn't do this. Please try again.");
}

const MAX_PARTS = 16; // about 6 minutes

/** Writes out a voice note in the language it was spoken in. */
export async function transcribe(audio: Buffer, mime: string): Promise<string> {
  const parts = splitVoice(audio);
  if (parts.length > MAX_PARTS) throw new AiError("This recording is too long to write out.");
  const words: string[] = [];
  // A few at a time, in order.
  for (let i = 0; i < parts.length; i += 4) {
    words.push(...(await Promise.all(parts.slice(i, i + 4).map(async (p) => {
      const f = new FormData();
      f.append("file", new Blob([new Uint8Array(p)], { type: mime.split(";")[0] }), "voice");
      f.append("model", "saaras:v4");
      f.append("mode", "transcribe");
      f.append("language_code", "unknown");
      return (await call<{ transcript?: string }>("/speech-to-text", f)).transcript?.trim() ?? "";
    }))));
  }
  return words.filter(Boolean).join(" ").slice(0, 10_000);
}

export type Reading = OrderFields & { isOrder: boolean; language: Language };

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() && v.trim().toLowerCase() !== "null" ? v.trim().slice(0, max) : null);
const whole = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) > 0 && (v as number) <= max ? (v as number) : null);
/** Rejects dates like 2026-02-31. */
const realDate = (d: string) => { const t = new Date(d + "T00:00:00Z"); return !isNaN(+t) && t.toISOString().slice(0, 10) === d; };
export const cleanFields = (o: Record<string, unknown>): OrderFields => {
  const due = text(o.due, 10);
  return {
    product: text(o.product, 200),
    quantity: whole(o.quantity, 1_000_000),
    details: text(o.details, 2000),
    due: due && /^20\d\d-\d\d-\d\d$/.test(due) && realDate(due) ? due : null,
    budget: whole(o.budget, 100_000_000),
    address: text(o.address, 500),
  };
};

export type Said = { role: "assistant"; content: string | null; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[] };
export const chatCompletion = async (body: object, timeout?: number): Promise<Said | undefined> => (await call<{ choices?: { message?: Said }[] }>("/v2/chat/completions", body, timeout)).choices?.[0]?.message;

// Now and then it thinks until it runs out of room and never answers. A second careful try is worth the wait:
// measured on 24 chats, careful answers were all right and quick ones wrong in 7. The quick way always answers, so it comes last.
const twice = async (body: (quick: boolean) => object) => {
  const started = Date.now(), careful = async (timeout?: number) => parseAnswer((await chatCompletion(body(false), timeout))?.content);
  return (await careful()) ?? (Date.now() - started < 15_000 ? await careful(15_000).catch(() => null) : null) ?? parseAnswer((await chatCompletion(body(true)))?.content);
};

/** Which catalogue items the chat asks for. */
export async function matchItems(chat: string, items: Sellable[]) {
  const o = await twice((quick) => matchRequest(chat, items, quick));
  if (!o) throw new AiError("Sarvam couldn't match this chat to your catalogue. Please try again.");
  return cleanMatch(o, items);
}

/** What the customer still has to send for these items. `missed` is what the reading of the whole order thought was missing. */
export async function stillNeeded(chat: string, picked: { at: number }[], items: Sellable[], missed: string[]): Promise<string[]> {
  const files = filesGiven(chat, asksFor(picked, items)), open = asksFor(picked, items).filter((a) => !files.has(a)).slice(0, 20);
  if (!open.length) return [];
  const a = (await call<{ answers?: Record<string, { noul?: number }> }>("/v2/systemone", givenRequest(chat, open))).answers;
  return stillOpen(open, a, missed);
}

/** 0 to 1: how likely this chat needs more than one order. */
export async function needsSplit(chat: string): Promise<number> {
  const v = (await call<{ answers?: { apart?: { noul?: number } } }>("/v2/systemone", apartRequest(chat))).answers?.apart?.noul;
  if (typeof v !== "number") throw new AiError("Sarvam couldn't read this chat. Please try again.");
  return v;
}
/** One piece for each date and address the customer gave, or null when the readings don't agree. */
export const splitOrder = (chat: string, items: Sellable[], now: Date, counted: (p: Piece[]) => Promise<boolean>) => agreedSplit(async (quick) => {
  const o = await chatCompletion(splitRequest(chat, items, now, quick)).then((m) => parseAnswer(m?.content), () => null);
  return (Array.isArray(o?.orders) ? o.orders : []).filter((p) => p && typeof p === "object").map((p) => ({ ...cleanMatch(p, items), ...(({ details, due, address }) => ({ details, due, address }))(cleanFields(p)) })).filter((p) => p.picked.length || p.other.length);
}, counted);

/** What the customer is doing, how sure that is, and how much it needs a person. */
export async function classify(shop: string | null, customer: string, known?: Known): Promise<{ intent: Intent; sure: number; care: number; asks: boolean; gives: boolean; /** Only with `known`: how likely this is about a new order. */ separate: number; /** Only with `known.open`: the order they say yes to, from 0, or "all". Null when it isn't clear. */ which: number | "all" | null; language: Language }> {
  const { answers: a } = await call<{ answers?: Record<string, { choice?: string; confidence?: number; probabilities?: Partial<Record<Intent, number>>; noul?: number }> }>("/v2/systemone", decisionRequest(shop, customer, INTENTS, known));
  const intent = a?.intent?.choice, sure = a?.intent?.confidence, care = a?.care?.noul;
  if (!intent || !Object.hasOwn(INTENTS, intent) || typeof sure !== "number" || typeof care !== "number") throw new AiError("Sarvam couldn't tell what this message is about.");
  const pick = a?.which?.choice, at = Number(/^order_(\d+)$/.exec(pick ?? "")?.[1]) - 1, clear = (a?.which?.confidence ?? 0) >= 0.6;
  const which = !clear ? null : pick === "all" ? "all" : known?.open?.[at] ? at : null;
  return { intent: intent as Intent, ...weigh(intent as Intent, sure, a?.intent?.probabilities, a?.asks?.noul), care, separate: a?.separate?.noul ?? 0, which, language: languageOf(customer, a?.language?.choice) };
}

/** An answer in English, taken only from the shop's facts, and the questions they don't cover. */
export const answerFrom = async (chat: string, latest: string, facts: string) => cleanAnswers(parseAnswer((await chatCompletion(answerRequest(chat, facts, latest)))?.content), facts);

/** Reads the chat, one message per line, and returns the order it describes. */
export async function readOrder(chat: string, now: Date): Promise<Reading> {
  const o = await twice((quick) => orderRequest(chat, now, quick));
  if (!o) throw new AiError("Sarvam couldn't read this chat. Please try again.");
  return { ...cleanFields(o), isOrder: o.is_order === true, language: languageOf(chat, o.language) };
}

/** `roman` writes the answer in English letters, the way many people type Hindi or Gujarati. */
export async function translate(input: string, to: Language, roman = false): Promise<string> {
  const d = await call<{ translated_text?: string }>("/translate", { input, source_language_code: "auto", target_language_code: to, model: "mayura:v1", mode: "modern-colloquial", ...(roman && to !== "en-IN" ? { output_script: "roman" } : {}) });
  if (!d.translated_text) throw new AiError("Sarvam couldn't translate this. Please try again.");
  return d.translated_text;
}

/** Which language these words are in. Used to tell Hindi from Marathi, which share a script. */
export const spokenLanguage = async (input: string) => (await call<{ language_code?: string | null }>("/text-lid", { input: input.slice(0, 1000) }, 8_000)).language_code ?? null;

/** Reads a reply out, as the kind of recording WhatsApp plays as a voice note: mono Opus in an Ogg file. */
export async function speakOut(text: string, language: Language): Promise<Buffer> {
  const d = await call<{ audios?: string[] }>("/text-to-speech", { text, language_code: language, model: "bulbul:v4-flash", output_audio_codec: "opus", speech_sample_rate: "24000", enable_preprocessing: true }, 20_000);
  const audio = Buffer.from(d.audios?.[0] ?? "", "base64");
  if (audio.subarray(0, 4).toString("latin1") !== "OggS") throw new AiError("Sarvam couldn't read this out.");
  return audio;
}

/** The owner's speech as clean text: no "um", and only the corrected version. Knows the shop's own item names. */
export async function dictate(clip: Buffer, mime: string, names: string[]): Promise<string> {
  const f = new FormData(), words = names.filter((n) => n.length <= 64).slice(0, 200).map((word) => ({ word }));
  f.append("file", new Blob([new Uint8Array(clip)], { type: mime }), "clip");
  if (words.length) f.append("vocabulary", JSON.stringify(words));
  return ((await call<{ text?: string }>("/v2/dictate", f)).text ?? "").trim().slice(0, 4000);
}

/** The items on a photo or PDF of a price list. */
export async function readPriceList(file: Buffer, mime: string): Promise<Listed[]> {
  const f = new FormData(), until = Date.now() + 45_000;
  f.append("file", new Blob([new Uint8Array(file)], { type: mime }), `list.${mime.split("/")[1]}`);
  f.append("schema", JSON.stringify(PRICE_LIST));
  f.append("output_format", "json");
  f.append("mode", "advanced"); // the basic mode sometimes garbles small Gujarati print
  const { job_id } = await call<{ job_id?: string }>("/doc-ai/v1/job/extract", f);
  if (!job_id) throw new AiError("Sarvam couldn't read this file. Please try again.");
  const job = `/doc-ai/v1/job/${encodeURIComponent(job_id)}`;
  for (;;) {
    await new Promise((r) => setTimeout(r, 1000));
    const { status } = await call<{ status?: string }>(`${job}/status`, null, 10_000);
    if (status === "completed" || status === "partially_completed") break;
    if (status === "failed" || status === "rejected") throw new AiError("Sarvam couldn't read this file. Try a clearer photo.");
    if (Date.now() > until) throw new AiError("This list is taking too long to read. Try one page at a time.");
  }
  return cleanList((await call<{ result?: { items?: unknown } }>(`${job}/results`, null, 10_000)).result?.items);
}
