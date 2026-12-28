import "server-only";
import { after } from "next/server";

// What happens after a customer writes: read, match to the catalogue, decide, then send or ask the owner.
// AI reads and words things. Whether to act, and every figure, is decided by plain code in lib/desk.ts.

import { createHash } from "node:crypto";
import { answered, apart, decide, MAX_NOTES, pair, startsNew, sums, together, toNotes, type Action, type Draft, type Item, type Line, type Plan, type Quote, type Rules, type Settings } from "@/lib/desk";
import { missing, STAGE_LABEL, summary, type Order } from "@/lib/orders";
import type { Language } from "@/lib/orders";
import { allowAttempt } from "./auth";
import { indiaDay } from "./day";
import { addAbout, getSettings, listItems } from "./desk";
import { findFile, keepShared, openFile } from "./files";
import { find, reply } from "./inbox";
import type { Arrived } from "./incoming";
import { isInstagram } from "./instagram";
import { adds, asksFor, customerSaid, hasSecret, isFile, sameNumbers, type Piece } from "./order-prompt";
import { allowAi, isEnquiry, loadChat, madeTogether, openOrders, said, saveParts, saveReading, written, type Line as Message } from "./orders";
import { confirmQuote, expired, makeQuote, markSent, note, quotesById, sentQuote } from "./quotes";
import { answerFrom, classify, matchItems, needsSplit, readOrder, splitOrder, stillNeeded, translate } from "./sarvam";
import { siteFacts } from "./site-orders";
import { getDb } from "./sql";
import { voiceReply } from "./voice";

/* ---------- words ---------- */

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const date = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
type Voice = { language: Language; roman: boolean };
/** Amounts and dates are added afterwards, so AI can't change them. */
const speak = async (english: string, v: Voice) => (v.language === "en-IN" ? english : translate(english, v.language, v.roman).catch(() => english));

/** Short separate questions, because long ones lose their meaning in translation. */
export const askFor = (gaps: string[], thanks: "" | "first" | "again" = "first") => {
  const words: Record<string, string> = { product: "What would you like to order?", quantity: "How many do you need?", "delivery date": "On which date do you need it?", address: "What is your delivery address?" };
  // What an item needs is asked in one sentence: things to send, and things to tell.
  const own = gaps.filter((g) => !words[g]).slice(0, 3), send = own.filter(isFile), tell = own.filter((g) => !isFile(g));
  const list = (l: string[]) => l.map((g) => (/^(\d|the |a |an |your )/i.test(g) ? g : `the ${g}`)).join(" and ");
  return [
    ...(thanks ? [thanks === "first" ? "Thank you for your message!" : "Thank you!"] : []), ...gaps.filter((g) => words[g]).slice(0, 3).map((g) => words[g]),
    ...(tell.length ? [`Could you tell us ${list(tell)}?`] : []), ...(send.length ? [`Please send us ${list(send)}.`] : []),
  ].join(" ");
};

function siteUrl() {
  const own = process.env.DOCKET_URL?.trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return /^https:\/\/[^\s/]+/.test(own) ? own.replace(/\/+$/, "") : null;
}

/** `address` is given when it was carried over from an earlier order, so the customer can correct it. */
export async function quoteText(q: Quote & { token: string }, v: Voice, address: string | null = null) {
  const [hello, bye] = await Promise.all([speak("Thank you! Here is the price for your order.", v), speak("Please reply yes to confirm this order, or tell us what to change.", v)]);
  const link = siteUrl();
  return [
    hello, "",
    ...q.lines.map((l) => `${l.quantity} × ${l.name}: ${rupees(l.price * l.quantity)}`),
    ...(q.discount ? [`Discount: −${rupees(q.discount)}`] : []), ...(q.delivery ? [`Delivery: ${rupees(q.delivery)}`] : []),
    `Total: ${rupees(q.total)}`, ...(q.due ? [`Delivery by ${date(q.due)}`] : []), ...(address ? [`Deliver to: ${address}`] : []), "",
    bye, ...(link ? [`${link}/q/${q.token}`] : []),
  ].join("\n");
}
export async function confirmText(number: number, total: number, due: string | null, rules: Rules, v: Voice) {
  const advance = Math.ceil((total * rules.advance) / 100), pay = advance > 0 && !!rules.upi;
  const [hello, ask] = await Promise.all([speak("Thank you! Your order is confirmed.", v), pay ? speak("Please pay the advance to the UPI ID below, so we can start.", v) : null]);
  return [hello, "", `Order #${number}`, `Total: ${rupees(total)}`, ...(due ? [`Delivery by ${date(due)}`] : []), ...(pay ? ["", ask, `Advance: ${rupees(advance)}`, `UPI: ${rules.upi}`] : [])].join("\n");
}

/** One message for one or several quotes. A customer with several can say yes to all of them at once. */
export async function quotesText(business: string, ids: string[], v: Voice, address = false) {
  const all = await quotesById(business, ids);
  if (all.length < 2) return all[0] ? quoteText(all[0], v, address ? all[0].address : null) : "";
  const [hello, bye] = await Promise.all([speak(`Thank you! Here are the prices for your ${all.length} orders.`, v), speak("Please reply yes to confirm all of them, or tell us which one you want or what to change.", v)]);
  const link = siteUrl();
  return [
    hello,
    ...all.flatMap((q) => [
      "", `Order #${q.number}`, ...q.lines.map((l) => `${l.quantity} × ${l.name}: ${rupees(l.price * l.quantity)}`),
      ...(q.discount ? [`Discount: −${rupees(q.discount)}`] : []), ...(q.delivery ? [`Delivery: ${rupees(q.delivery)}`] : []), `Total: ${rupees(q.total)}`,
      ...(q.due ? [`Delivery by ${date(q.due)}`] : []), ...(q.address ? [`Deliver to: ${q.address}`] : []), ...(link ? [`${link}/q/${q.token}`] : []),
    ]),
    "", `Total for all: ${rupees(all.reduce((a, q) => a + q.total, 0))}`, "", bye,
  ].join("\n");
}
async function confirmsText(business: string, ids: string[], rules: Rules, v: Voice) {
  const all = await quotesById(business, ids);
  if (all.length < 2) return all[0] ? confirmText(all[0].number, all[0].total, all[0].due, rules, v) : "";
  const total = all.reduce((a, q) => a + q.total, 0), advance = all.reduce((a, q) => a + Math.ceil((q.total * rules.advance) / 100), 0), pay = advance > 0 && !!rules.upi;
  const [hello, ask] = await Promise.all([speak("Thank you! Your orders are confirmed.", v), pay ? speak("Please pay the advance to the UPI ID below, so we can start.", v) : null]);
  return [hello, "", ...all.map((q) => `Order #${q.number}: ${rupees(q.total)}${q.due ? `, delivery by ${date(q.due)}` : ""}`), `Total: ${rupees(total)}`, ...(pay ? ["", ask, `Advance: ${rupees(advance)}`, `UPI: ${rules.upi}`] : [])].join("\n");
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
async function afterSending(business: string, action: Action, quotes: string[], who: "docket" | "you", rules: Rules) {
  for (const q of quotes) {
    if (action === "quote") await markSent(business, q);
    if (action === "accept") await confirmQuote(business, q, who, rules);
  }
}
/** Every quote a draft is about. */
export const quotesIn = (d: Draft | null) => (d?.quote ? [d.quote, ...(d.also ?? [])] : []);

/** The owner approved a draft, perhaps after editing it. `answers` are their answers to the open questions, in order, to keep in the shop's notes. */
export async function approve(business: string, conversation: string, at: string, text: string, answers: string[] = []) {
  const d = await getDraft(business, conversation);
  if (!d || d.at !== at) return { ok: false as const, status: 409, error: "This draft has changed. Check the new one." };
  const lines = toNotes(d.open ?? [], answers);
  // Say so before anything goes out, so the owner can still choose to send it once.
  if (lines && hasSecret(lines)) return { ok: false as const, status: 400, error: "This looks like a card, ID or code, so it can't be saved for other customers. You can still send it once." };
  if (lines && (await getSettings(business)).about.length + lines.length + 1 > MAX_NOTES) return { ok: false as const, status: 409, error: "Your shop notes are full. Shorten them in Rules & automation, or send this once." };
  const id = idFrom(`approve:${conversation}:${at}`), r = await reply(business, conversation, id, text);
  if (!r.ok) return r;
  after(() => voiceReply(business, conversation, id, text)); // the owner needn't wait for the recording
  if (lines && (await addAbout(business, lines))) await note(business, conversation, "you", "Saved an answer to the shop notes");
  await afterSending(business, d.action, quotesIn(d), "you", (await getSettings(business)).rules);
  if (d.action === "quote") await note(business, conversation, "you", d.also?.length ? `Sent ${d.also.length + 1} quotes` : "Sent a quote");
  await clearDraft(business, conversation);
  return r;
}

/* ---------- new messages ---------- */

/** Runs after new WhatsApp messages are saved: keeps their files, then lets Docket handle each chat. `sent` is what the owner sent from their phone, which needs no answer. */
export async function handleNewMessages(arrived: Arrived[], sent: Arrived[] = []) {
  const latest = new Map(arrived.map((a) => [a.conversation, a]));
  await Promise.all([...arrived, ...sent].map(async (a) => {
    const m = await findFile(a.business, a.conversation, a.message);
    if (m && ["image", "audio", "sticker", "document"].includes(m.type)) await openFile(m);
    else if (m && ["share", "reel"].includes(m.type)) await keepShared(m);
  }).map((p) => p.catch((e) => console.error("[docket] couldn't keep a file from a chat", e instanceof Error ? e.message : e))));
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

async function hold(a: Arrived, plan: Plan, text = "", quotes: string[] = []) {
  const old = await getDraft(a.business, a.conversation);
  // A complaint or refund stays on top until the owner has dealt with it.
  const keep = (old?.sticky && !plan.sticky) || (old?.keep && !plan.reason);
  await setDraft(a.business, a.conversation, { text, action: plan.action, quote: quotes[0] ?? null, ...(quotes.length > 1 ? { also: quotes.slice(1) } : {}), reason: keep ? old.reason : plan.reason, sticky: plan.sticky || !!old?.sticky, ...(plan.rest || old?.keep ? { keep: true } : {}), ...(plan.open?.length ? { open: plan.open } : {}), at: new Date().toISOString() });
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
  const mine = await openOrders(business, conversation), before = mine[0] ?? null;

  const { rows, chat, roman, upto } = await loadChat(business, conversation, before?.id ?? null);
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

  const agreed = !!before && !isEnquiry(before), older = mine.filter((o) => !isEnquiry(o)), yours = mine.some((o) => isEnquiry(o) && !!o.edited);
  const items = await listItems(business);
  const site = await siteFacts(business, (await find(business, conversation))?.phone ?? null, rows.filter((r) => r.direction === "in").map((r) => r.transcript || r.body));
  const shopSaid = lastOut && said(lastOut), latest = fresh.map(said).join("\n").slice(-3000);
  const enquiries = mine.filter(isEnquiry), made = before && !agreed ? await madeTogether(business, conversation, before) : [];
  const look = async (from: Message[], text: string): Promise<Look> => {
    const counts = items.length ? matchItems(text, items) : Promise.resolve(null);
    // Below 0.25 it's one order. Above that, the pieces themselves decide.
    const divide = async () => {
      const split = items.length ? await needsSplit(text) : 0;
      return { split, pieces: items.length && (split >= 0.25 || made.length > 1 || enquiries.length > 1) ? await splitOrder(text, items, new Date(), async (p) => adds(p, (await counts)?.picked ?? [])) : [] };
    };
    const [reading, match, d] = await Promise.all([readOrder(text, new Date()), counts, divide()]);
    const wanted = [...(match?.picked ?? []), ...(d.pieces ?? []).flatMap((p) => p.picked)];
    const needs = await stillNeeded(text, wanted, items, [...(match?.needs ?? []), ...(d.pieces ?? []).flatMap((p) => p.needs)]);
    if (match) match.needs = needs;
    for (const p of d.pieces ?? []) p.needs = asksFor(p.picked, items).filter((n) => needs.includes(n));
    // The total of our own quote is not their budget.
    const words = (way: string) => from.filter((r) => r.direction === way).map(said).join("\n");
    return { ...d, match, reading: reading.budget && !customerSaid(reading.budget, words("in"), words("out")) ? { ...reading, budget: null } : reading };
  };
  const known = older.length || enquiries.length > 1 ? { agreed: older.length ? older.map(summary).join("; ") : null, now: enquiries.length ? enquiries.map(summary).join("; ") : null, open: enquiries.length > 1 ? enquiries.map(label) : undefined } : undefined;
  const [seen, first] = await Promise.all([classify(shopSaid && shopSaid.slice(0, 1500), latest || "(sent a file)", known), agreed || yours ? null : look(rows, chat)]);
  let kind = seen, seenIn = first, since: string | null = null, vague: string | null = null;
  // They have an agreed order and want something else too. Read only the new messages, so the two don't mix.
  if (agreed && startsNew(seen) && !fresh.some((r) => ["image", "video", "document"].includes(r.type))) {
    const l = await look(fresh, written(fresh));
    if (l.reading.isOrder && l.reading.product) [kind, seenIn, since] = [{ ...seen, intent: "details", gives: true, sure: Math.max(seen.sure, seen.separate) }, l, fresh.reduce((a, x) => (x.received_at < a ? x.received_at : a), fresh[0].received_at)];
    else vague = "Seems to want another order, but it's not clear what";
  }
  const { reading, match } = seenIn ?? { reading: null, match: null };
  const pieces = seenIn?.pieces ?? [], photo = fresh.some((r) => ["image", "video", "document"].includes(r.type));
  if (enquiries.length > 1 || made.length > 1 || (pieces.length > 1 && apart(pieces.map((p) => ({ ...p, product: "" }))))) {
    return several(a, { mode, rules, about, items, site, kind, look: seenIn, enquiries, made, older, yours, photo, since, start: rows.reduce((t, r) => (r.received_at < t ? r.received_at : t), rows[0].received_at), upto, chat, latest, mine, first: !lastOut, voice: { language: reading?.language ?? kind.language, roman }, unheard: fresh.some((r) => r.type === "audio" && !r.transcript) });
  }
  // It sounded like several orders, but the pieces don't show how to divide them.
  if (seenIn && seenIn.split >= 0.7) vague = "Seems to want different dates or addresses. Check how to divide the order";
  // A message about an older order must not change the new one.
  const mixed = !agreed && older.length > 0 && kind.separate < 0.5;
  const { order, changed } = reading && !mixed ? await saveReading(business, conversation, { ...reading, upto }, since) : { order: before, changed: false };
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
  const moved = !!before && order?.id === before.id && (["quantity", "due", "address"] as const).some((f) => before[f] !== null && order[f] !== null && order[f] !== before[f]);
  kind = answered(kind, history[0]?.what, gaps, moved);
  const plan = decide({
    mode, intent: kind.intent, sure: kind.sure, care: kind.care, asks: kind.asks, price: kind.price, gives: kind.gives, secret: false,
    photo, first: !lastOut,
    stage: order?.status ?? null, missing: gaps, lines,
    unpriced: [...(match?.other ?? []), ...picked.filter((p) => !p.item.available).map((p) => `${p.item.name} (not available now)`)],
    budget: order?.budget ?? null, due: order?.due ?? null, today: indiaDay(new Date()),
    sent: sent && { ...sent, expired: expired(sent) }, rules, yours, changed, unclear: fresh.some((r) => r.type === "audio" && !r.transcript) ? "Couldn't hear their voice note" : (doubt ?? vague),
    older: (agreed && !since) || !older.length ? null : older.map((o) => `#${o.number}`).join(" or "), separate: known && kind.separate,
    askedTwice: history.length === 2 && history.every((h) => h.what.endsWith(asked)),
  });
  await carryOut(a, plan, { first: !lastOut, order, lines, sent, rules, voice, gaps, asked, chat, latest, about, items, site, mine: order && !mine.some((o) => o.id === order.id) ? [order, ...mine] : mine, again: older.length > 0 });
}

type Around = { /** Nobody has answered them yet. */ first: boolean; order: Order | null; lines: Line[]; sent: Quote | null; rules: Rules; voice: Voice; gaps: string[]; asked: string; chat: string; latest: string; about: string; items: Item[]; /** All their open orders. */ mine: Order[]; /** What they may hear about orders from the shop's website. */ site: string[]; /** They had an agreed order before this one. */ again: boolean };
async function carryOut(a: Arrived, plan: Plan, x: Around) {
  const { business, conversation } = a;
  if (plan.action === "none") { const d = await getDraft(business, conversation); if (!d?.sticky && !d?.keep) await clearDraft(business, conversation); return; }

  let text = "", quotes: string[] = [], did = "";
  if (plan.action === "greet") [text, did] = [await speak("Hello! Thank you for your message. What would you like to order, and when do you need it?", x.voice), "Said hello"];
  if (plan.action === "note") [text, did] = [await speak("Thank you, we have added this to your order.", x.voice), "Told the customer their change is noted"];
  if (plan.action === "paid") text = await speak("Thank you! We will check the payment and confirm soon.", x.voice);
  if (plan.action === "ask") [text, did] = [await speak(askFor(x.gaps, plan.answer ? "" : x.first ? "first" : "again"), x.voice), x.asked];
  if (plan.action === "quote" && x.order && x.lines.length) {
    const q = await makeQuote(business, x.order.id, x.lines, plan.discount, x.order.due, x.rules);
    [text, quotes, did] = [await quoteText(q, x.voice, x.again ? x.order.address : null), [q.id], `Sent a quote for ${rupees(q.total)}, margin ${sums(x.lines, x.rules, plan.discount).margin.toFixed(1)}%`];
  }
  if (plan.answer) [text, did, plan] = await withAnswer(text, did, plan, x);
  if (plan.action === "accept" && x.order && x.sent) [text, quotes] = [await confirmText(x.order.number, x.sent.total, x.sent.due, x.rules, x.voice), [x.sent.id]];
  await finish(a, plan, { text, quotes, did, rules: x.rules });
}

/** Puts the answer to their question in front of the rest of the reply. */
async function withAnswer(text: string, did: string, plan: Plan, x: Partial<Pick<Around, "order">> & Pick<Around, "about" | "items" | "rules" | "mine" | "site" | "chat" | "latest" | "voice">): Promise<[string, string, Plan]> {
    // The owner has to look at the order, but the question needn't wait for that.
    if (plan.action === "hold") plan = { action: "answer", auto: true, reason: null, discount: 0, sticky: false, answer: true, later: plan.reason ?? undefined };
    // Selling prices, days and what to send are public. Costs and margins stay here.
    const line = (i: Item) => `${i.name}: ${i.price} rupees each, takes ${i.prep ?? x.rules.prepDays} days to make before delivery${i.needs ? `, the customer must send: ${i.needs}` : ""}`;
    // The rules have already checked this date, and the quote states it.
    const by = plan.action === "quote" && plan.auto && x.order?.due && `We can deliver this order by ${date(x.order.due)}, the date the customer asked for.`;
    const facts = [x.about, by, ...x.items.filter((i) => i.available).map(line), x.rules.delivery > 0 && `Delivery charge: ${x.rules.delivery} rupees per order`, ...x.mine.map((o) => `The customer's order #${o.number}, ${summary(o)}, is at this stage: ${STAGE_LABEL[o.status]}.`), ...x.site].filter(Boolean).join("\n");
    const { answer, open, none } = await answerFrom(x.chat, x.latest, facts, plan.action === "quote" || plan.action === "ask", plan.action === "quote" && plan.discount > 0);
    const own = answer && (await speak(answer, x.voice));
    // Figures must come through the translation unchanged. If not, English is safer.
    text = [own && answer && (sameNumbers(answer, own) ? own : answer), text].filter(Boolean).join("\n\n");
    if (answer) did = did ? `Answered a question. ${did}` : "Answered a question";
    // The owner sees exactly what is left to answer, with the rest of the reply ready.
    if (open.length || (!answer && !(none && text))) plan = { ...plan, auto: false, open, reason: plan.reason ?? (open.length ? `Your shop notes don't cover: ${open.join(", ")}` : "Asked something your shop notes don't cover") };
  return [text, did, plan];
}

/** Sends the reply if Docket may, or leaves it for the owner. */
async function finish(a: Arrived, plan: Plan, { text, quotes, did, rules }: { text: string; quotes: string[]; did: string; rules: Rules }) {
  const { business, conversation } = a, old = await getDraft(business, conversation);

  // Things may have moved while AI was thinking: a newer message, the owner's own reply, or a changed setting.
  if (!(await stillLatest(a))) return;
  const s = await active(business, conversation);
  if (!s) return;
  const unchanged = JSON.stringify(s.rules) === JSON.stringify(rules);
  const allowed = s.mode === "auto" || (s.mode === "semi" && !["quote", "accept"].includes(plan.action));
  // The last limit stops two automatic systems from answering each other for ever.
  if (!plan.auto || !text || old?.sticky || !allowed || !unchanged || !(await allowAttempt(`auto:${conversation}`, 12))) return hold(a, plan.later ? { ...plan, reason: [plan.later, plan.reason].filter(Boolean).join(". "), rest: true } : plan, text, quotes);

  // Confirm before saying so. If the quote was replaced a moment ago, the owner should look.
  if (plan.action === "accept") {
    const left = [];
    for (const q of quotes) if (!(await confirmQuote(business, q, "docket", rules))) left.push(q);
    if (left.length || !quotes.length) return hold(a, { ...plan, auto: false, reason: left.length < quotes.length ? "Said yes, but one of the quotes has changed. The others are confirmed" : "Said yes, but the quote has changed" }, text, left);
  }
  const id = idFrom(`auto:${a.message}`), r = await reply(business, conversation, id, text, true);
  if (!r.ok) return hold(a, { ...plan, auto: false, reason: isInstagram((await find(business, conversation))?.phone_number_id ?? "") ? "Instagram didn't take Docket's reply. Check the chat before sending again" : "WhatsApp didn't take Docket's reply. Check the chat before sending again" }, text, quotes);
  await afterSending(business, plan.action, quotes, "docket", rules);
  if (did) await note(business, conversation, "docket", did);
  if (plan.later) await hold(a, { action: "hold", auto: false, reason: plan.later, discount: 0, sticky: false, rest: true });
  else if (!old?.keep) await clearDraft(business, conversation);
  await voiceReply(business, conversation, id, text);
}

/* ---------- several orders in one chat ---------- */

type Look = { reading: Awaited<ReturnType<typeof readOrder>>; match: Awaited<ReturnType<typeof matchItems>> | null; /** Null when the readings didn't agree. */ pieces: Piece[] | null; split: number };
type Several = {
  mode: "copilot" | "semi" | "auto"; rules: Rules; about: string; items: Item[]; site: string[]; kind: Awaited<ReturnType<typeof classify>>; look: Look | null; voice: Voice; mine: Order[];
  /** Orders being discussed, all orders made from the same messages, and agreed ones. */
  enquiries: Order[]; made: Order[]; older: Order[];
  yours: boolean; photo: boolean; first: boolean; unheard: boolean; since: string | null; start: string; upto: string; chat: string; latest: string;
};
const names = (orders: { number: number }[]) => orders.map((o) => `#${o.number}`).join(" or ");
const linesKey = (l: Line[]) => l.map((x) => `${x.item}x${x.quantity}`).sort().join();
const linesOf = (p: Piece, items: Item[]) => p.picked.filter((x) => x.quantity && items[x.at].available).map((x) => lineFor(items[x.at], x.quantity!));
const fieldsOf = (p: Piece, items: Item[]) => ({ product: [...p.picked.map((x) => items[x.at].name), ...p.other].join(", ").slice(0, 200), quantity: p.picked.every((x) => x.quantity) && !p.other.length ? p.picked.reduce((a, x) => a + x.quantity!, 0) : null, details: p.details, due: p.due, budget: null, address: p.address });

/** Different dates or addresses need different orders. Each gets its own quote, sent in one message. */
async function several(a: Arrived, x: Several) {
  const { business, conversation } = a, { kind, enquiries, rules, items } = x, today = indiaDay(new Date());
  const fail = (reason: string) => hold(a, { action: "hold", auto: false, reason, discount: 0, sticky: false });
  const facts = { mode: x.mode, intent: kind.intent, sure: kind.sure, care: kind.care, asks: kind.asks, price: kind.price, gives: kind.gives, secret: false, photo: false, first: x.first, missing: [], lines: [], unpriced: [], budget: null, due: null, today, sent: null, rules, stage: "new" as const, older: x.older.length && !x.since ? names(x.older) : null, separate: x.older.length ? kind.separate : undefined };
  const send = async (plan: Plan, text = "", quotes: string[] = [], did = "") => {
    if (plan.action === "none") { const d = await getDraft(business, conversation); if (!d?.sticky && !d?.keep) await clearDraft(business, conversation); return; }
    if (plan.answer) [text, did, plan] = await withAnswer(text, did, plan, x);
    return finish(a, plan, { text, quotes, did, rules });
  };

  // Things that don't depend on which order it is: complaints, payments, greetings, questions, or the owner's own edits.
  const general = decide({ ...facts, yours: x.yours, missing: ["product"], unclear: x.unheard ? "Couldn't hear their voice note" : null });
  if (general.sticky) return send(general, general.action === "paid" ? await speak("Thank you! We will check the payment and confirm soon.", x.voice) : "");
  if (x.photo && enquiries.length > 1) return fail(`Sent a photo or file. It may be for order ${names(enquiries)}`);
  const pieces = x.look?.pieces ?? [], quoted = new Map(await Promise.all(enquiries.map(async (o) => [o.id, await sentQuote(business, o.id)] as const)));
  const at = pair(pieces.map((p) => fieldsOf(p, items)), x.made.map((o) => ({ ...o, product: o.product ?? "" })));
  // "Ok, only the mugs": what they want now is exactly some of the quotes they have, with nothing changed in them.
  const like = pieces.map((p, i) => {
    const o = at[i] === null ? undefined : x.made[at[i]!], q = o && quoted.get(o.id);
    return o && q && linesKey(linesOf(p, items)) === linesKey(q.lines) && !p.other.length && (!p.due || p.due === q.due) && (!p.address || !o.address || p.address.trim().toLowerCase() === o.address.trim().toLowerCase()) ? o : null;
  });
  const only = enquiries.length > 1 && pieces.length > 0 && like.every((o) => o) && ["accept", "details", "change"].includes(kind.intent)
    ? like.length < enquiries.length ? (like as Order[]) : typeof kind.which === "number" ? [enquiries[kind.which]] : null : null;
  const picks = !!only && (kind.intent !== "accept" || kind.which === null);
  if (kind.intent === "accept" || picks) {
    const chosen = picks ? only! : enquiries.length === 1 || kind.which === "all" ? enquiries : typeof kind.which === "number" ? [enquiries[kind.which]] : [];
    const sent = chosen.map((o) => quoted.get(o.id));
    if (enquiries.length && kind.intent === "accept" && !chosen.length) return fail("Said yes, but it's not clear to which order");
    if (chosen.length && sent.every((q) => !!q)) {
      const plan = together(chosen.map((o, i) => {
        const p = pieces[at.indexOf(x.made.findIndex((m) => m.id === o.id))], q = sent[i]!;
        return { name: `#${o.number}`, plan: decide({ ...facts, intent: "accept", sure: picks ? 1 : kind.sure, stage: "quoted", lines: p ? linesOf(p, items) : [], due: p?.due ?? null, sent: { ...q, expired: expired(q) } }) };
      }));
      const quotes = sent.map((q) => q!.id), checked = picks && !plan.reason ? { ...plan, auto: false, reason: `Seems to want only order ${names(chosen)}. Check before confirming` } : plan;
      return send(checked, checked.action === "accept" ? await confirmsText(business, quotes, rules, x.voice) : "", quotes);
    }
    if (kind.intent === "accept" && enquiries.length) return fail("Said yes, but not every order has a price yet");
  }
  if (kind.intent === "discount" && enquiries.length > 1) return fail(`Wants a lower price. It may be for order ${names(enquiries)}`);
  if (general.reason && (x.yours || (facts.older && kind.separate < 0.5) || kind.sure < 0.6)) return send(general);
  if (enquiries.length && (kind.intent === "chat" || (kind.intent === "question" && !kind.gives))) return send(general);

  // Every order they already have must still be there.
  const reading = x.look?.reading ?? null;
  const owner = async (reason: string) => {
    // Keep what was understood, so the owner has something to work from.
    if (!enquiries.length && reading) await saveReading(business, conversation, { ...reading, upto: x.upto }, x.since);
    return fail(reason);
  };
  if (!pieces.length || pieces.length > 5 || !apart(pieces.map((p) => ({ ...p, product: "" }))) || x.made.some((o, i) => isEnquiry(o) && !at.includes(i))) return owner("Wants different dates or addresses, and it's not clear how to divide the orders");
  if (reading?.budget) return owner(`Gave one budget, ₹${reading.budget.toLocaleString("en-IN")}, for several orders`);
  // Orders from the same messages that are already agreed stay as they are.
  const live = pieces.map((piece, i) => ({ piece, order: at[i] === null ? null : x.made[at[i]!] })).filter((p) => !p.order || isEnquiry(p.order));
  const saved = await saveParts(business, conversation, live.map((p) => ({ order: p.order, fields: fieldsOf(p.piece, items) })), x.since ?? x.start, x.upto);
  if (!saved) return fail("The orders changed while Docket was reading. Please check them");

  const jobs = await Promise.all(saved.map(async ({ order, changed }, i) => {
    const { piece } = live[i], lines = linesOf(piece, items), sent = await sentQuote(business, order.id);
    const gaps = [...missing(order).filter((g) => g !== "quantity"), ...(piece.picked.some((p) => !p.quantity) ? ["quantity"] : []), ...piece.needs];
    const unpriced = [...piece.other, ...piece.picked.filter((p) => !items[p.at].available).map((p) => `${items[p.at].name} (not available now)`)];
    return { order, lines, sent, gaps, plan: decide({ ...facts, stage: order.status, missing: gaps, lines, unpriced, due: order.due, sent: sent && { ...sent, expired: expired(sent) }, changed }) };
  }));
  let plan = together(jobs.map((j) => ({ name: `#${j.order.number}`, plan: j.plan })));
  if (plan.action === "ask") {
    const open = jobs.filter((j) => j.gaps.length), alike = open.length === jobs.length && open.every((j) => j.gaps.join() === open[0].gaps.join());
    const did = `Asked for ${[...new Set(open.flatMap((j) => j.gaps))].join(", ")}`;
    const last = await (await getDb()).query<{ what: string }>("SELECT what FROM chat_history WHERE conversation_id = ? AND who = 'docket' ORDER BY at DESC LIMIT 2", [conversation]);
    if (last.length === 2 && last.every((h) => h.what.endsWith(did))) plan = { ...plan, auto: false, reason: `Asked twice and still missing: ${did.slice(10)}` };
    const text = alike ? await speak(askFor(open[0].gaps, plan.answer ? "" : x.first ? "first" : "again"), x.voice) : (await Promise.all(open.map(async (j) => `${label(j.order)}:\n${await speak(askFor(j.gaps, ""), x.voice)}`))).join("\n\n");
    return send(plan, text, [], did);
  }
  if (plan.action === "quote") {
    const quotes: string[] = [];
    let total = 0;
    // Every order is in the message, also those whose price stays the same, so one yes can cover them all.
    for (const j of jobs) { const q = j.plan.action === "quote" || !j.sent ? await makeQuote(business, j.order.id, j.lines, j.plan.discount, j.order.due, rules) : j.sent; quotes.push(q.id); total += q.total; }
    if (!plan.reason && total > rules.approveAbove) plan = { ...plan, auto: false, reason: `These quotes come to ${rupees(total)} together, above your ${rupees(rules.approveAbove)} limit` };
    return send(plan, await quotesText(business, quotes, x.voice, x.older.length > 0), quotes, `Sent ${quotes.length} quote${quotes.length > 1 ? "s" : ""} for ${rupees(total)} together`);
  }
  return send(plan, plan.action === "note" ? await speak("Thank you, we have added this to your order.", x.voice) : "", [], plan.action === "note" ? "Told the customer their change is noted" : "");
}
const label = (o: Order) => `${summary(o)}${o.due ? `, ${date(o.due)}` : ""}${o.address ? `, ${o.address}` : ""}`;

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
  await hold(a, { action: "accept", auto: false, reason: "Approved your quote on the link", discount: 0, sticky: false }, text, [q.id]);
}
