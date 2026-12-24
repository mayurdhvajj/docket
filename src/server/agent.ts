import "server-only";

// What happens after a customer writes: read, match to the catalogue, decide, then send or ask the owner.
// AI reads and words things. Whether to act, and every figure, is decided by plain code in lib/desk.ts.

import { createHash } from "node:crypto";
import { decide, sums, type Action, type Draft, type Item, type Line, type Plan, type Quote, type Rules, type Settings } from "@/lib/desk";
import { missing, type Order } from "@/lib/orders";
import type { Language } from "@/lib/orders";
import { allowAttempt } from "./auth";
import { indiaDay } from "./day";
import { getSettings, listItems } from "./desk";
import { findFile, openFile } from "./files";
import { find, reply } from "./inbox";
import type { Arrived } from "./incoming";
import { hasSecret, sameNumbers } from "./order-prompt";
import { allowAi, loadChat, openOrder, said, saveReading, type Line as Message } from "./orders";
import { confirmQuote, expired, makeQuote, markSent, note, sentQuote } from "./quotes";
import { answerFrom, classify, matchItems, readOrder, translate } from "./sarvam";
import { getDb } from "./sql";

/* ---------- words ---------- */

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const date = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
type Voice = { language: Language; roman: boolean };
/** Amounts and dates are added afterwards, so AI can't change them. */
const speak = async (english: string, v: Voice) => (v.language === "en-IN" ? english : translate(english, v.language, v.roman).catch(() => english));

/** Short separate questions, because long ones lose their meaning in translation. */
export const askFor = (gaps: string[], thanks = true) => {
  const words: Record<string, string> = { product: "What would you like to order?", quantity: "How many do you need?", "delivery date": "On which date do you need it?", address: "What is your delivery address?" };
  return [...(thanks ? ["Thank you for your message!"] : []), ...gaps.slice(0, 3).map((g) => words[g] ?? `Please send us the ${g}.`)].join(" ");
};

function siteUrl() {
  const own = process.env.DOCKET_URL?.trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return /^https:\/\/[^\s/]+/.test(own) ? own.replace(/\/+$/, "") : null;
}

export async function quoteText(q: Quote & { token: string }, v: Voice) {
  const [hello, bye] = await Promise.all([speak("Thank you! Here is the price for your order.", v), speak("Please reply yes to confirm this order, or tell us what to change.", v)]);
  const link = siteUrl();
  return [
    hello, "",
    ...q.lines.map((l) => `${l.quantity} × ${l.name}: ${rupees(l.price * l.quantity)}`),
    ...(q.discount ? [`Discount: −${rupees(q.discount)}`] : []), ...(q.delivery ? [`Delivery: ${rupees(q.delivery)}`] : []),
    `Total: ${rupees(q.total)}`, ...(q.due ? [`Delivery by ${date(q.due)}`] : []), "",
    bye, ...(link ? [`${link}/q/${q.token}`] : []),
  ].join("\n");
}
export async function confirmText(number: number, total: number, due: string | null, rules: Rules, v: Voice) {
  const advance = Math.ceil((total * rules.advance) / 100), pay = advance > 0 && !!rules.upi;
  const [hello, ask] = await Promise.all([speak("Thank you! Your order is confirmed.", v), pay ? speak("Please pay the advance to the UPI ID below, so we can start.", v) : null]);
  return [hello, "", `Order #${number}`, `Total: ${rupees(total)}`, ...(due ? [`Delivery by ${date(due)}`] : []), ...(pay ? ["", ask, `Advance: ${rupees(advance)}`, `UPI: ${rules.upi}`] : [])].join("\n");
}

/* ---------- drafts waiting for the owner ---------- */

export async function getDraft(business: string, conversation: string): Promise<Draft | null> {
  const [c] = await (await getDb()).query<{ draft: string | null }>("SELECT draft FROM conversations WHERE id = ? AND business_id = ?", [conversation, business]);
  return c?.draft ? (JSON.parse(c.draft) as Draft) : null;
}
export async function setDraft(business: string, conversation: string, d: Draft | null) {
  await (await getDb()).query("UPDATE conversations SET draft = ? WHERE id = ? AND business_id = ?", [d && JSON.stringify(d), conversation, business]);
}
export const clearDraft = (business: string, conversation: string) => setDraft(business, conversation, null);
export const setPaused = async (business: string, conversation: string, paused: boolean) => {
  await (await getDb()).query("UPDATE conversations SET ai_paused = ? WHERE id = ? AND business_id = ?", [paused ? 1 : 0, conversation, business]);
  await note(business, conversation, "you", paused ? "Paused Docket in this chat" : "Let Docket reply in this chat again");
};

/** The same input always gives the same message id, so nothing can go out twice. */
const idFrom = (s: string) => createHash("sha256").update(s).digest("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/, "$1-$2-$3-$4-$5");

/** What a sent message sets in motion. */
async function afterSending(business: string, conversation: string, action: Action, quote: string | null, who: "docket" | "you", rules: Rules) {
  if (action === "quote" && quote) await markSent(business, quote);
  if (action === "accept" && quote) await confirmQuote(business, quote, who, rules);
}

/** The owner approved a draft, perhaps after editing it. */
export async function approve(business: string, conversation: string, at: string, text: string) {
  const d = await getDraft(business, conversation);
  if (!d || d.at !== at) return { ok: false as const, status: 409, error: "This draft has changed. Check the new one." };
  const r = await reply(business, conversation, idFrom(`approve:${conversation}:${at}`), text);
  if (!r.ok) return r;
  await afterSending(business, conversation, d.action, d.quote, "you", (await getSettings(business)).rules);
  if (d.action === "quote") await note(business, conversation, "you", "Sent a quote");
  await clearDraft(business, conversation);
  return r;
}

/* ---------- new messages ---------- */

/** Runs after new WhatsApp messages are saved: keeps their files, then lets Docket handle each chat. */
export async function handleNewMessages(arrived: Arrived[]) {
  const latest = new Map(arrived.map((a) => [a.conversation, a]));
  await Promise.all(arrived.map(async (a) => {
    const m = await findFile(a.business, a.conversation, a.message);
    if (m && ["image", "audio", "sticker", "document"].includes(m.type)) await openFile(m);
  }).map((p) => p.catch((e) => console.error("[docket] couldn't keep a customer's file", e instanceof Error ? e.message : e))));
  await Promise.all([...latest.values()].map((a) => handle(a).catch(async (e) => {
    console.error("[docket] couldn't handle a chat", e instanceof Error ? e.message : e);
    // Someone is waiting for an answer that Docket can't give, so say so.
    if (await stillLatest(a)) await hold(a, { action: "hold", auto: false, reason: "Docket couldn't read this one. Please reply yourself", discount: 0, sticky: false });
  }).catch((e) => console.error("[docket]", e instanceof Error ? e.message : e))));
}

/** True while no newer message has come in and nobody has replied. */
async function stillLatest({ conversation, message }: Arrived) {
  const [last] = await (await getDb()).query<{ id: string }>("SELECT id FROM messages WHERE conversation_id = ? AND (direction = 'in' OR error IS NULL) ORDER BY received_at DESC, id DESC LIMIT 1", [conversation]);
  return last?.id === message;
}

async function active(business: string, conversation: string): Promise<Settings | null> {
  const s = await getSettings(business);
  if (s.mode === "off") return null;
  const [c] = await (await getDb()).query<{ ai_paused: number | null }>("SELECT ai_paused FROM conversations WHERE id = ? AND business_id = ?", [conversation, business]);
  return c && !c.ai_paused ? s : null;
}

async function hold(a: Arrived, plan: Plan, text = "", quote: string | null = null) {
  const old = await getDraft(a.business, a.conversation);
  // A complaint or refund stays on top until the owner has dealt with it.
  const keep = old?.sticky && !plan.sticky;
  await setDraft(a.business, a.conversation, { text, action: plan.action, quote, reason: keep ? old.reason : plan.reason, sticky: plan.sticky || !!keep, at: new Date().toISOString() });
  if (plan.reason && plan.reason !== old?.reason) await note(a.business, a.conversation, "docket", `Asked you: ${plan.reason}`);
}

const lineFor = (i: Item, quantity: number): Line => ({ item: i.id, name: i.name, quantity, price: i.price, cost: i.cost, prep: i.prep });
const byWeight = /\d\s*(kg|g|gm|gram|grams|l|ml|litre|liter|m|cm|ft|feet|metre|meter|inch|pack|set|dozen|box)\b|\b(per|pack|set|dozen|box)\b/i;

async function handle(a: Arrived) {
  if (!(await active(a.business, a.conversation))) return;
  // People send several short messages in a row. Wait a moment, and let only the last one start.
  await new Promise((r) => setTimeout(r, Number(process.env.DOCKET_READ_WAIT_MS) || a.wait || 5000));
  if (!(await stillLatest(a))) return;
  const { business, conversation } = a;
  const { mode, rules, about } = (await active(business, conversation)) ?? { mode: "off" as const };
  if (mode === "off" || !rules) return;
  const before = await openOrder(business, conversation);

  const { rows, chat, roman, upto } = await loadChat(business, conversation);
  // By arrival, because WhatsApp's own times can be late or out of order.
  const lastOut = rows.filter((r) => r.direction === "out").reduce<Message | null>((a, r) => (!a || r.received_at > a.received_at ? r : a), null);
  const fresh = rows.filter((r) => r.direction === "in" && r.type !== "reaction" && (!lastOut || r.received_at > lastOut.received_at));
  if (!fresh.length) return;
  const secret = rows.some((r) => r.direction === "in" && hasSecret(r.transcript || r.body));
  if (secret) {
    // Only when it's new: an old one was already handled, but the chat still never goes to AI.
    return hold(a, { action: "hold", auto: false, reason: fresh.some((r) => hasSecret(r.transcript || r.body)) ? "Shared a card, ID or one-time code. Handle this yourself" : "This chat has a card, ID or one-time code in it, so Docket keeps it away from AI", discount: 0, sticky: true });
  }
  if (!(await allowAi(business))) return hold(a, { action: "hold", auto: false, reason: "Too many AI requests right now. Please reply yourself", discount: 0, sticky: false });

  const agreed = !!before && !["new", "quoted"].includes(before.status), yours = !!before?.edited;
  const items = agreed ? [] : await listItems(business);
  const shopSaid = lastOut && said(lastOut);
  const [kind, reading, match] = await Promise.all([
    classify(shopSaid && shopSaid.slice(0, 1500), fresh.map(said).join("\n").slice(-3000) || "(sent a file)"),
    agreed || yours ? null : readOrder(chat, new Date()),
    agreed || yours || !items.length ? null : matchItems(chat, items),
  ]);
  const { order, changed } = reading ? await saveReading(business, conversation, { ...reading, upto }) : { order: before, changed: false };
  const voice: Voice = { language: reading?.language ?? kind.language, roman };

  const picked = (match?.picked ?? []).map((p) => ({ item: items[p.at], quantity: p.quantity }));
  // One product: the count from the order form and the count from the catalogue match should agree.
  if (picked.length === 1 && picked[0].quantity === null && order?.quantity) picked[0].quantity = order.quantity;
  const doubt = picked.length === 1 && picked[0].quantity && order?.quantity && picked[0].quantity !== order.quantity && !byWeight.test(picked[0].item.name) ? `Not sure how many they want: ${picked[0].quantity} or ${order.quantity}` : null;
  const lines = picked.filter((p) => p.item.available && p.quantity).map((p) => lineFor(p.item, p.quantity!));
  const gaps = order ? missing(order).filter((g) => !(g === "quantity" && picked.length && picked.every((p) => p.quantity))) : ["product"];
  if (picked.some((p) => !p.quantity) && !gaps.includes("quantity")) gaps.push("quantity");
  gaps.push(...(match?.needs ?? []));

  const sent = order ? await sentQuote(business, order.id) : null;
  const history = await (await getDb()).query<{ what: string }>("SELECT what FROM chat_history WHERE conversation_id = ? AND who = 'docket' ORDER BY at DESC LIMIT 2", [conversation]);
  const asked = `Asked for ${gaps.join(", ")}`;
  const plan = decide({
    mode, intent: kind.intent, sure: kind.sure, care: kind.care, asks: kind.asks, gives: kind.gives, secret: false,
    photo: fresh.some((r) => ["image", "video", "document"].includes(r.type)), first: !lastOut,
    stage: order?.status ?? null, missing: gaps, lines,
    unpriced: [...(match?.other ?? []), ...picked.filter((p) => !p.item.available).map((p) => `${p.item.name} (not available now)`)],
    budget: order?.budget ?? null, due: order?.due ?? null, today: indiaDay(new Date()),
    sent: sent && { ...sent, expired: expired(sent) }, rules, yours, changed, unclear: fresh.some((r) => r.type === "audio" && !r.transcript) ? "Couldn't hear their voice note" : doubt,
    askedTwice: history.length === 2 && history.every((h) => h.what.endsWith(asked)),
  });
  await carryOut(a, plan, { order, lines, sent, rules, voice, gaps, asked, chat, latest: fresh.map(said).join("\n").slice(-3000), about, items: items.length ? items : await listItems(business) });
}

type Around = { order: Order | null; lines: Line[]; sent: Quote | null; rules: Rules; voice: Voice; gaps: string[]; asked: string; chat: string; latest: string; about: string; items: Item[] };
async function carryOut(a: Arrived, plan: Plan, x: Around) {
  const { business, conversation } = a;
  const old = await getDraft(business, conversation);
  if (plan.action === "none") { if (!old?.sticky) await clearDraft(business, conversation); return; }

  let text = "", quote: string | null = null, did = "";
  if (plan.action === "greet") [text, did] = [await speak("Hello! Thank you for your message. What would you like to order, and when do you need it?", x.voice), "Said hello"];
  if (plan.action === "note") [text, did] = [await speak("Thank you, we have added this to your order.", x.voice), "Told the customer their change is noted"];
  if (plan.action === "paid") text = await speak("Thank you! We will check the payment and confirm soon.", x.voice);
  if (plan.action === "ask") [text, did] = [await speak(askFor(x.gaps, !plan.answer), x.voice), x.asked];
  if (plan.action === "quote" && x.order && x.lines.length) {
    const q = await makeQuote(business, x.order.id, x.lines, plan.discount, x.order.due, x.rules);
    [text, quote, did] = [await quoteText(q, x.voice), q.id, `Sent a quote for ${rupees(q.total)}, margin ${sums(x.lines, x.rules, plan.discount).margin.toFixed(1)}%`];
  }
  if (plan.answer) {
    // Selling prices, days and what to send are public. Costs and margins stay here.
    const line = (i: Item) => `${i.name}: ${i.price} rupees each, takes ${i.prep ?? x.rules.prepDays} days to make before delivery${i.needs ? `, the customer must send: ${i.needs}` : ""}`;
    const facts = [x.about, ...x.items.filter((i) => i.available).map(line), x.rules.delivery > 0 && `Delivery charge: ${x.rules.delivery} rupees per order`, x.order && `The customer's order is "${x.order.status}".`].filter(Boolean).join("\n");
    const { answer, open } = await answerFrom(x.chat, x.latest, facts);
    const own = answer && (await speak(answer, x.voice));
    // Figures must come through the translation unchanged. If not, English is safer.
    text = [own && answer && (sameNumbers(answer, own) ? own : answer), text].filter(Boolean).join("\n\n");
    did = did ? `Answered a question. ${did}` : "Answered a question";
    // The owner sees exactly what is left to answer, with the rest of the reply ready.
    if (open.length || !answer) plan = { ...plan, auto: false, reason: plan.reason ?? (open.length ? `Your shop notes don't cover: ${open.join(", ")}` : "Asked something your shop notes don't cover") };
  }
  if (plan.action === "accept" && x.order && x.sent) [text, quote] = [await confirmText(x.order.number, x.sent.total, x.sent.due, x.rules, x.voice), x.sent.id];

  // Things may have moved while AI was thinking: a newer message, the owner's own reply, or a changed setting.
  if (!(await stillLatest(a))) return;
  const s = await active(business, conversation);
  if (!s) return;
  const unchanged = JSON.stringify(s.rules) === JSON.stringify(x.rules);
  const allowed = s.mode === "auto" || (s.mode === "semi" && !["quote", "accept"].includes(plan.action));
  // The last limit stops two automatic systems from answering each other for ever.
  if (!plan.auto || !text || old?.sticky || !allowed || !unchanged || !(await allowAttempt(`auto:${conversation}`, 12))) return hold(a, plan, text, quote);

  // Confirm before saying so. If the quote was replaced a moment ago, the owner should look.
  if (plan.action === "accept" && !(quote && (await confirmQuote(business, quote, "docket", x.rules)))) return hold(a, { ...plan, auto: false, reason: "Said yes, but the quote has changed" }, text, quote);
  const r = await reply(business, conversation, idFrom(`auto:${a.message}`), text, true);
  if (!r.ok) return hold(a, { ...plan, auto: false, reason: "WhatsApp didn't take Docket's reply. Check the chat before sending again" }, text, quote);
  await afterSending(business, conversation, plan.action, quote, "docket", x.rules);
  if (did) await note(business, conversation, "docket", did);
  await clearDraft(business, conversation);
}

/** The customer tapped Approve on their quote link. */
export async function approvedOnLink(business: string, conversation: string, q: { id: string; total: number; due: string | null; number: number }) {
  await note(business, conversation, "customer", "Approved the quote on the link");
  const s = await getSettings(business);
  const c = await find(business, conversation);
  const old = await getDraft(business, conversation);
  const text = await confirmText(q.number, q.total, q.due, s.rules, { language: "en-IN", roman: true });
  const a = { business, conversation, message: "" };
  if (c && s.mode === "auto" && !old?.sticky && (await active(business, conversation)) && (await confirmQuote(business, q.id, "docket", s.rules))) {
    // The page already told them. The message is a copy for their chat, and may be too late to send freely.
    await reply(business, conversation, idFrom(`link:${q.id}`), text, true);
    return clearDraft(business, conversation);
  }
  await hold(a, { action: "accept", auto: false, reason: "Approved your quote on the link", discount: 0, sticky: false }, text, q.id);
}
