import "server-only";

// Talk to Docket: a spoken conversation through Sarvam Voice Agents.
// The browser talks to Sarvam directly. For every question, Sarvam's agent asks /api/voice/ask, and the answer comes from the same look-ups as Ask Docket.
// Each call gets its own random code. Sarvam sends it back with every question, so Docket knows whose orders to look at. We keep only its fingerprint.

import { createHash, randomBytes } from "node:crypto";
import type { User } from "./auth";
import { indiaDay } from "./day";
import { AiError } from "./sarvam";
import { ask, type Turn } from "./ask";
import { shopBrief, type Waiting } from "./brief";
import { getDb } from "./sql";

const env = (k: string) => process.env[k]?.trim() ?? "";
const settings = () => ({ org: env("SARVAM_ORG_ID"), workspace: env("SARVAM_WORKSPACE_ID"), agent: env("SARVAM_AGENT_ID"), key: env("SARVAM_VOICE_KEY") });
/** The agent has been made at Sarvam and its details are on the server. */
export const canTalk = () => Object.values(settings()).every(Boolean);

// Sarvam charges by the minute, so calls are short and counted.
const LENGTH = { shop: 180, demo: 120 }, A_DAY = { shop: 20, demo: 2, demos: 30 };
const HERTZ = { in: 16_000, out: 22_050 };

function base() {
  const fake = process.env.SARVAM_URL; // only for tests on this computer, as in sarvam.ts
  return fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(fake) ? fake : "https://apps.sarvam.ai";
}
const fingerprint = (code: string) => createHash("sha256").update(code).digest("hex");

/** Order numbers as they are said: "order 1005", not "#1005". */
const spoken = (answer: string) => answer.replace(/(\borders?\s+)#(\d+)/gi, "$1$2").replace(/(^|[.!?]\s+)?(?:order\s*)?#(\d+)/gi, (_, start: string | undefined, n: string) => (start === undefined ? "order " : `${start}Order `) + n);

/** Without this it writes amounts as words in Hindi and other languages, and the screen can't link "order one thousand one" to its order. */
const DIGITS = "HOW TO WRITE NUMBERS: in every language, always write numbers with the digits 0 to 9, never in words. Write \"order 1001\" and \"₹1,850\".";

/** `facts` goes to the assistant when it starts, so it can answer most questions at once. The names are only for the owner's own screen. */
export type Opened = { url: string; code: string; seconds: number; facts: string; waiting: Waiting[]; people: { number: number; chat: string; customer: string }[] };
export async function openCall(u: User): Promise<Opened | { error: string; status: number }> {
  const db = await getDb(), now = new Date(), today = indiaDay(now), seconds = u.demo ? LENGTH.demo : LENGTH.shop;
  const code = randomBytes(32).toString("base64url"), id = fingerprint(code);
  await db.query("DELETE FROM voice_calls WHERE day < ?", [indiaDay(new Date(now.getTime() - 2 * 86_400_000))]);
  // Counted before it's opened, so pressing twice can't get past the limit.
  await db.query("INSERT INTO voice_calls (id, business_id, demo, day, ends_at, turns) VALUES (?, ?, ?, ?, ?, '[]')", [id, u.business_id, u.demo ? 1 : 0, today, new Date(now.getTime() + (seconds + 60) * 1000).toISOString()]);
  const undo = () => db.query("DELETE FROM voice_calls WHERE id = ?", [id]);
  const [n] = await db.query<{ mine: number | string; demos: number | string }>("SELECT COALESCE(SUM(CASE WHEN business_id = ? THEN 1 ELSE 0 END), 0) AS mine, COALESCE(SUM(demo), 0) AS demos FROM voice_calls WHERE day = ?", [u.business_id, today]);
  if (Number(n.mine) > (u.demo ? A_DAY.demo : A_DAY.shop)) { await undo(); return { status: 429, error: u.demo ? "You've used both demo calls. You can still type your questions." : "You've reached today's limit for calls. You can still type your questions." }; }
  if (u.demo && Number(n.demos) > A_DAY.demos) { await undo(); return { status: 429, error: "The demo's calls for today are used up. You can still type your questions." }; }

  const s = settings(), path = `/api/app-runtime/orgs/${encodeURIComponent(s.org)}/workspaces/${encodeURIComponent(s.workspace)}/apps/${encodeURIComponent(s.agent)}/url?interaction_type=call`;
  let status = 0, url = "";
  const briefing = shopBrief(u.business_id);
  briefing.catch(() => {}); // awaited below, after the address
  try {
    const r = await fetch(base() + path, { headers: { "X-API-Key": s.key }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    status = r.status;
    if (r.ok) url = ((await r.json()) as { url?: string }).url ?? "";
  } catch { /* handled below */ }
  if (!/^wss:\/\//.test(url) && !(base().startsWith("http:") && url.startsWith("ws://127.0.0.1"))) {
    await undo();
    console.error("[docket] Sarvam voice agent didn't open", status);
    throw new AiError(status === 401 || status === 403 ? "Sarvam didn't accept the voice agent's key. Check it on the server." : status === 404 ? "Sarvam couldn't find the voice agent. Check its ids, and that a version is saved." : "The call couldn't start. Please try again.");
  }
  const brief = await briefing, u2 = new URL(url);
  // A random name for the caller. Sarvam doesn't need to know which shop it is.
  for (const [k, v] of Object.entries({ user_identifier: id.slice(0, 16), user_identifier_type: "custom", input_sample_rate: HERTZ.in, output_sample_rate: HERTZ.out, interaction_type: "call" })) u2.searchParams.set(k, String(v));
  return { url: u2.toString(), code, seconds, facts: `${DIGITS}\n\n${spoken(brief.text)}`, waiting: brief.waiting, people: brief.people };
}

/** Whose call this is, or null when the code is wrong or the call is over. */
export async function callFor(code: string) {
  if (!/^[\w-]{43}$/.test(code)) return null;
  const [c] = await (await getDb()).query<{ id: string; business_id: string; turns: string }>("SELECT id, business_id, turns FROM voice_calls WHERE id = ? AND ends_at > ?", [fingerprint(code), new Date().toISOString()]);
  return c ?? null;
}

/** What Sarvam sent: { question }, or { transcript } with the whole call so far. Sarvam pastes the transcript in as it is, so quotes in it can break the JSON. Then the text itself is used. */
export function heardIn(raw: string): { question: string; transcript: string } {
  const plain = (x: unknown) => (typeof x === "string" ? x : x && typeof x === "object" ? JSON.stringify(x) : "").trim();
  try {
    const b = JSON.parse(raw) as { question?: unknown; transcript?: unknown } | null;
    return { question: (typeof b?.question === "string" ? b.question.trim() : "").slice(0, 1000), transcript: plain(b?.transcript).slice(-6000) };
  } catch { return { question: "", transcript: raw.trim().slice(-6000) }; }
}

/** Answers from the whole call so far, which already holds the earlier questions. */
export async function answerTranscript(c: { business_id: string }, transcript: string) {
  const { answer } = await ask(c.business_id, [{ role: "user", content: `This is my call with you so far, oldest first. Answer the last thing I asked, in the language I asked it in.\n\n${transcript}` }], true);
  return spoken(answer);
}

/** Answers one spoken question. Remembers the last few, so "and tomorrow?" makes sense. */
export async function answerCall(c: { id: string; business_id: string; turns: string }, question: string) {
  const before = JSON.parse(c.turns) as Turn[], turns: Turn[] = [...before, { role: "user", content: question }];
  const { answer } = await ask(c.business_id, turns, true);
  const said = spoken(answer);
  await (await getDb()).query("UPDATE voice_calls SET turns = ? WHERE id = ?", [JSON.stringify([...turns, { role: "assistant", content: answer }].slice(-6)), c.id]);
  return said;
}
