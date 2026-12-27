import "server-only";

// The shop right now, in plain words: who is waiting, what needs the owner, money, dates and sales.
// Written by code, so nothing in it is guessed. It has order numbers and what people wrote, never their names or phone numbers.

import { addDays, type Draft } from "@/lib/desk";
import { inr } from "@/lib/format";
import { WINDOW_MS } from "@/lib/inbox";
import { isClosed, isSold, missing, STAGE_LABEL, summary, type OrderCard } from "@/lib/orders";
import { indiaDay } from "./day";
import { hasSecret } from "./order-prompt";
import { listOrders, overview } from "./orders";
import { isInstagram } from "./instagram";
import { getDb } from "./sql";

const HOUR = 3_600_000;
export const ago = (iso: string, now = Date.now()) => { const h = (now - Date.parse(iso)) / HOUR; return h < 1 ? "less than an hour ago" : h < 48 ? `${Math.floor(h)} hour${h < 2 ? "" : "s"} ago` : `${Math.floor(h / 24)} days ago`; };
const day = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** A customer's words, safe to pass on: no cards, IDs, codes, links, emails or phone numbers. */
export function safeWords(body: string, most = 160) {
  if (hasSecret(body)) return "(something private, like a card, an ID or a code)";
  const t = body.replace(/https?:\/\/\S+/g, "(link)").replace(/\S+@\S+/g, "(email)").replace(/\+?\d(?:[ -]?\d){9,}/g, "(number)").replace(/[{}\s]+/g, " ").trim();
  return t.length > most ? `${t.slice(0, most)}…` : t;
}

export type Chat = { id: string; who: string; draft: Draft | null; fromCustomer: boolean; words: string; at: string; /** WhatsApp or Instagram still allows a free reply. */ open: boolean; /** On Instagram, where nothing can be sent once that closes. */ shut: boolean; orders: OrderCard[] };
/** Every chat of the last two weeks, with its latest message. */
export async function recentChats(business: string, orders: OrderCard[]): Promise<Chat[]> {
  const now = Date.now();
  const rows = await (await getDb()).query<{ id: string; who: string; draft: string | null; direction: string; body: string; transcript: string | null; at: string; last_in: string | null; channel: string }>(
    `SELECT c.id, COALESCE(c.name, '+' || c.phone, 'WhatsApp customer') AS who, c.draft, m.direction, m.body, m.transcript, m.sent_at AS at, ch.phone_number_id AS channel,
       (SELECT MAX(i.sent_at) FROM messages i WHERE i.conversation_id = c.id AND i.direction = 'in') AS last_in
     FROM conversations c JOIN channels ch ON ch.id = c.channel_id JOIN messages m ON m.id = (SELECT x.id FROM messages x WHERE x.conversation_id = c.id ORDER BY x.sent_at DESC, x.received_at DESC LIMIT 1)
     WHERE c.business_id = ? AND m.sent_at > ? ORDER BY m.sent_at DESC LIMIT 100`,
    [business, new Date(now - 14 * 24 * HOUR).toISOString()],
  );
  return rows.map((r) => ({
    id: r.id, who: r.who, draft: r.draft ? (JSON.parse(r.draft) as Draft) : null, fromCustomer: r.direction === "in", words: safeWords(r.transcript || r.body), at: r.at,
    shut: isInstagram(r.channel) && !(r.last_in && Date.parse(r.last_in) + WINDOW_MS > now), open: !!r.last_in && Date.parse(r.last_in) + WINDOW_MS > now, orders: orders.filter((o) => o.conversation_id === r.id && !isClosed(o.status)),
  }));
}
export const needsOwner = (c: Chat) => c.fromCustomer || !!c.draft;
export const nameless = (c: Chat) => (c.orders.length ? c.orders.map((o) => `Order #${o.number} (${summary(o)})`).join(" and ") : "Someone with no order yet");

export type Waiting = { chat: string; who: string; what: string };
export async function shopBrief(business: string): Promise<{ text: string; waiting: Waiting[]; people: { number: number; chat: string; customer: string }[] }> {
  const [orders, o] = await Promise.all([listOrders(business), overview(business)]);
  const chats = await recentChats(business, orders), waiting = chats.filter(needsOwner);
  const today = indiaDay(new Date()), week = addDays(today, 7), open = orders.filter((x) => !isClosed(x.status)), sold = open.filter((x) => isSold(x.status));
  const owing = orders.filter((x) => isSold(x.status) && (x.total ?? 0) > x.paid);
  const list = (title: string, lines: string[], most: number, none: string) => [`${title}: ${lines.length || none}`, ...lines.slice(0, most).map((l) => `- ${l}`), ...(lines.length > most ? [`- and ${lines.length - most} more`] : [])];
  const why = (c: Chat) => (c.draft ? `${c.draft.reason ?? "A reply is ready"}. ${c.draft.text ? "A reply is written and waits for the owner to check and send it" : "The owner has to answer this one"}` : "Nobody has replied yet");
  const other = o.attention.filter((a) => !waiting.some((c) => c.id === a.chat)).map((a) => { const n = orders.find((x) => x.conversation_id === a.chat && !isClosed(x.status)); return a.what.includes("#") || !n ? a.what : `Order #${n.number}: ${a.what}`; });
  const text = [
    `Today is ${day(today)}, ${new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}.`,
    ...list("Customers waiting for the owner", waiting.map((c) => `${nameless(c)}. ${c.fromCustomer ? `Wrote ${ago(c.at)}: "${c.words}"` : `Last message ${ago(c.at)}`}. ${why(c)}.`), 8, "nobody"),
    ...list("Other things to look at", other, 6, "nothing"),
    `Payments still to come: ${inr(o.owed.amount)} from ${o.owed.customers} customer${o.owed.customers === 1 ? "" : "s"}`,
    ...owing.slice(0, 8).map((x) => `- Order #${x.number} (${summary(x)}): ${inr((x.total ?? 0) - x.paid)} still to come of ${inr(x.total ?? 0)}`),
    ...list("Orders not delivered yet", open.map((x) => `#${x.number} ${summary(x)}: ${STAGE_LABEL[x.status]}${x.due ? `, due ${day(x.due)}${x.due < today ? " (late)" : x.due === today ? " (today)" : ""}` : ", no date yet"}${x.total ? `, ${inr(x.total)}` : ", no price yet"}${x.status === "new" && missing(x).length ? `, still missing: ${missing(x).join(", ")}` : ""}`), 14, "none"),
    `Confirmed orders due in the next 7 days: ${sold.filter((x) => x.due && x.due <= week).length}`,
    ...list("Jobs to do by tomorrow", o.tasks.map((t) => `${t.title}, order #${t.number}, by ${day(t.due)}`), 8, "none"),
    `Confirmed this month: ${inr(o.monthTotal)}. New customers in the last 7 days: ${o.newCustomers}. Quotes sent in the last 30 days: ${o.quotes.sent}, accepted: ${o.quotes.accepted}. Profit in quotes accepted in the last 7 days: ${inr(o.profit.total)}.`,
  ].join("\n");
  return { text: text.slice(0, 6000), waiting: waiting.slice(0, 5).map((c) => ({ chat: c.id, who: c.who, what: c.draft?.reason ?? (c.fromCustomer ? c.words : "A reply is ready to send") })), people: orders.filter((x) => !isClosed(x.status) || owing.includes(x)).slice(0, 200).map((x) => ({ number: x.number, chat: x.conversation_id, customer: x.customer })) };
}
