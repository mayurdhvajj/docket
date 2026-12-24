import "server-only";

// Calls to Sarvam AI: Saaras (voice notes to text), Sarvam 105B (chat to order details, answers), Sarvam Prism (what kind of message it is) and Mayura (replies in the customer's language).
// Customer names, phone numbers and account ids are never sent: only the words of the chat or the voice note itself.

import type { Language, OrderFields } from "@/lib/orders";
import { INTENTS, weigh, type Intent } from "@/lib/desk";
import { splitVoice } from "./ogg";
import { answerRequest, cleanAnswers, cleanMatch, decisionRequest, languageOf, matchRequest, orderRequest, parseAnswer, type Sellable } from "./order-prompt";

const key = () => process.env.SARVAM_API_KEY?.trim() || process.env.sarvam_api_key?.trim() || "";
export const hasAi = () => !!key();

function base() {
  // Tests point this at a fake server on this computer. Anything that isn't local is ignored.
  const fake = process.env.SARVAM_URL;
  return fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(fake) ? fake : "https://api.sarvam.ai";
}

export class AiError extends Error {}

async function call<T>(path: string, body: object | FormData, timeout = 30_000): Promise<T> {
  if (!key()) throw new AiError("The Sarvam API key isn't set on the server.");
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(base() + path, {
      method: "POST",
      headers: { "api-subscription-key": key(), ...(form ? {} : { "content-type": "application/json" }) },
      body: form ? body : JSON.stringify(body),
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
export const chatCompletion = async (body: object): Promise<Said | undefined> => (await call<{ choices?: { message?: Said }[] }>("/v2/chat/completions", body)).choices?.[0]?.message;

// Now and then it thinks until it runs out of room and never answers. The quick way always answers, a little less well.
const twice = async (body: (quick: boolean) => object) => parseAnswer((await chatCompletion(body(false)))?.content) ?? parseAnswer((await chatCompletion(body(true)))?.content);

/** Which catalogue items the chat asks for. */
export async function matchItems(chat: string, items: Sellable[]) {
  const o = await twice((quick) => matchRequest(chat, items, quick));
  if (!o) throw new AiError("Sarvam couldn't match this chat to your catalogue. Please try again.");
  return cleanMatch(o, items);
}

/** What the customer is doing, how sure that is, and how much it needs a person. */
export async function classify(shop: string | null, customer: string): Promise<{ intent: Intent; sure: number; care: number; asks: boolean; gives: boolean; language: Language }> {
  const { answers: a } = await call<{ answers?: Record<string, { choice?: string; confidence?: number; probabilities?: Partial<Record<Intent, number>>; noul?: number }> }>("/v2/systemone", decisionRequest(shop, customer, INTENTS));
  const intent = a?.intent?.choice, sure = a?.intent?.confidence, care = a?.care?.noul;
  if (!intent || !Object.hasOwn(INTENTS, intent) || typeof sure !== "number" || typeof care !== "number") throw new AiError("Sarvam couldn't tell what this message is about.");
  return { intent: intent as Intent, ...weigh(intent as Intent, sure, a?.intent?.probabilities, a?.asks?.noul), care, language: languageOf(customer, a?.language?.choice) };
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
