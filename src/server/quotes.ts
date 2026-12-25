import "server-only";

// Quotes: made from the catalogue, sent once, and turned into a confirmed order when the customer says yes.
// Every figure comes from lib/desk.ts. Costs and margins never leave this server except to the owner.

import { randomBytes, randomUUID } from "node:crypto";
import { planTasks, prepDays, QUOTE_DAYS, sums, type HistoryItem, type Line, type Quote, type Rules, type Task } from "@/lib/desk";
import { indiaDay } from "./day";
import { getDb } from "./sql";

type Raw = Omit<Quote, "lines"> & { lines: string };
const COLS = "q.id, q.order_id, q.revision, q.status, q.lines, q.discount, q.delivery, q.total, q.cost, q.due, q.sent_at";
const open = (r: Raw): Quote => ({ ...r, lines: JSON.parse(r.lines) as Line[] });
const now = () => new Date().toISOString();
export const expired = (q: { sent_at: string | null }) => !!q.sent_at && Date.now() - Date.parse(q.sent_at) > QUOTE_DAYS * 86_400_000;

export async function note(business: string, conversation: string, who: HistoryItem["who"], what: string) {
  await (await getDb()).query("INSERT INTO chat_history (id, business_id, conversation_id, who, what, at) VALUES (?, ?, ?, ?, ?, ?)", [randomUUID(), business, conversation, who, what.slice(0, 500), now()]);
}

/** The newest quote for an order that hasn't been replaced. */
export async function latestQuote(business: string, order: string): Promise<Quote | null> {
  const [q] = await (await getDb()).query<Raw>(`SELECT ${COLS} FROM quotes q WHERE q.order_id = ? AND q.business_id = ? AND q.status <> 'replaced' ORDER BY q.revision DESC LIMIT 1`, [order, business]);
  return q ? open(q) : null;
}
/** The newest quote of every order, by order id. */
export async function latestQuotes(business: string) {
  const rows = await (await getDb()).query<Raw>(`SELECT ${COLS} FROM quotes q JOIN orders o ON o.id = q.order_id WHERE q.business_id = ? AND q.status <> 'replaced' AND o.closed_at IS NULL ORDER BY q.revision`, [business]);
  return new Map(rows.map((r) => [r.order_id, open(r)]));
}
/** The quote the customer has now, if any. */
export async function sentQuote(business: string, order: string): Promise<Quote | null> {
  const [q] = await (await getDb()).query<Raw>(`SELECT ${COLS} FROM quotes q WHERE q.order_id = ? AND q.business_id = ? AND q.status = 'sent' ORDER BY q.revision DESC LIMIT 1`, [order, business]);
  return q ? open(q) : null;
}

/** Saves a draft quote. An older draft is replaced; one the customer already has stays valid until this is sent. */
export async function makeQuote(business: string, order: string, lines: Line[], discount: number, due: string | null, rules: Rules): Promise<Quote & { token: string }> {
  const db = await getDb(), s = sums(lines, rules, discount);
  await db.query("UPDATE quotes SET status = 'replaced' WHERE order_id = ? AND business_id = ? AND status = 'draft'", [order, business]);
  const [{ n }] = await db.query<{ n: number | string | null }>("SELECT MAX(revision) AS n FROM quotes WHERE order_id = ?", [order]);
  const q = { id: randomUUID(), token: randomBytes(18).toString("base64url"), order_id: order, revision: Number(n ?? 0) + 1, status: "draft" as const, lines, discount: s.discount, delivery: s.delivery, total: s.total, cost: s.cost, due, sent_at: null };
  await db.query("INSERT INTO quotes (id, business_id, order_id, token, revision, status, lines, discount, delivery, total, cost, due, created_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?)", [
    q.id, business, order, q.token, q.revision, JSON.stringify(lines), q.discount, q.delivery, q.total, q.cost, due, now(),
  ]);
  return q;
}

/** Quotes with what a message about them needs, in order of order number. */
export async function quotesById(business: string, ids: string[]) {
  const rows = await (await getDb()).query<Raw & { token: string; number: number; address: string | null }>(`SELECT ${COLS}, q.token, o.number, o.address FROM quotes q JOIN orders o ON o.id = q.order_id WHERE q.business_id = ? AND q.id IN (${ids.map(() => "?").join(", ")}) ORDER BY o.number`, [business, ...ids]);
  return rows.map((r) => ({ ...open(r), token: r.token, number: r.number, address: r.address }));
}

/** Runs once the customer has been sent the quote. */
export async function markSent(business: string, id: string) {
  const db = await getDb();
  const [q] = await db.query<{ order_id: string; total: number }>("UPDATE quotes SET status = 'sent', sent_at = ? WHERE id = ? AND business_id = ? AND status = 'draft' RETURNING order_id, total", [now(), id, business]);
  if (!q) return;
  await db.query("UPDATE quotes SET status = 'replaced' WHERE order_id = ? AND business_id = ? AND status IN ('sent', 'draft') AND id <> ?", [q.order_id, business, id]);
  await db.query("UPDATE orders SET status = 'quoted', total = ?, updated_at = ? WHERE id = ? AND business_id = ? AND status IN ('new', 'quoted')", [q.total, now(), q.order_id, business]);
}

/** Confirms the order at the quoted price. Only the first call does anything. */
export async function confirmQuote(business: string, id: string, who: HistoryItem["who"], rules: Rules): Promise<boolean> {
  const db = await getDb();
  const [r] = await db.query<Raw>("UPDATE quotes AS q SET status = 'accepted', accepted_at = COALESCE(accepted_at, ?) WHERE id = ? AND business_id = ? AND status = 'sent' RETURNING *", [now(), id, business]);
  if (!r) return false;
  const q = open(r), at = now();
  const [o] = await db.query<{ conversation_id: string; number: number; due: string | null }>(
    "UPDATE orders SET status = 'confirmed', total = ?, confirmed_at = COALESCE(confirmed_at, ?), updated_at = ? WHERE id = ? AND business_id = ? AND closed_at IS NULL AND status IN ('new', 'quoted') RETURNING conversation_id, number, due",
    [q.total, at, at, q.order_id, business],
  );
  if (!o) return false;
  await planOrder(business, q.order_id, q.due ?? o.due, prepDays(q.lines, rules));
  await note(business, o.conversation_id, who, `Confirmed order #${o.number} at ₹${q.total.toLocaleString("en-IN")}`);
  return true;
}

export async function planOrder(business: string, order: string, due: string | null, prep: number) {
  if (!due) return;
  const db = await getDb();
  for (const t of planTasks(due, indiaDay(new Date()), prep))
    await db.query("INSERT INTO tasks (id, business_id, order_id, title, due) VALUES (?, ?, ?, ?, ?) ON CONFLICT (order_id, title) DO UPDATE SET due = excluded.due", [randomUUID(), business, order, t.title, t.due]);
}

export async function tasksFor(business: string, order: string): Promise<Task[]> {
  const rows = await (await getDb()).query<{ id: string; title: string; due: string; done_at: string | null }>("SELECT id, title, due, done_at FROM tasks WHERE order_id = ? AND business_id = ? ORDER BY due, title", [order, business]);
  return rows.map(({ done_at, ...t }) => ({ ...t, done: !!done_at }));
}
export async function finishTask(business: string, id: string, done: boolean) {
  return (await (await getDb()).query("UPDATE tasks SET done_at = ? WHERE id = ? AND business_id = ? RETURNING id", [done ? now() : null, id, business])).length > 0;
}
export const historyOf = async (business: string, conversation: string) =>
  (await getDb()).query<HistoryItem>("SELECT id, who, what, at FROM chat_history WHERE conversation_id = ? AND business_id = ? ORDER BY at DESC LIMIT 20", [conversation, business]);

/* ---------- the customer's link ---------- */

/** Everything the customer may see. No costs, margins, names or phone numbers. */
export type PublicQuote = { shop: string; phone: string | null; number: number; status: "open" | "approved" | "confirmed" | "expired" | "replaced"; lines: { name: string; quantity: number; amount: number }[]; discount: number; delivery: number; total: number; due: string | null; until: string | null; advance: number; upi: string | null };

type Found = Raw & { business_id: string; conversation_id: string; shop: string; display_phone: string | null; number: number; accepted_at: string | null; rules: string | null };
export async function quoteByToken(token: string): Promise<Found | null> {
  if (!/^[\w-]{24}$/.test(token)) return null;
  const [q] = await (await getDb()).query<Found>(
    `SELECT ${COLS}, q.business_id, q.accepted_at, o.conversation_id, o.number, b.name AS shop, b.rules, ch.display_phone
     FROM quotes q JOIN orders o ON o.id = q.order_id JOIN businesses b ON b.id = q.business_id JOIN conversations c ON c.id = o.conversation_id JOIN channels ch ON ch.id = c.channel_id
     WHERE q.token = ? AND q.sent_at IS NOT NULL`, // a draft isn't the customer's to see
    [token],
  );
  return q ?? null;
}
export function forCustomer(q: Found, rules: Rules): PublicQuote {
  const status = q.status === "accepted" ? "confirmed" : q.status === "replaced" ? "replaced" : q.accepted_at ? "approved" : expired(q) ? "expired" : "open";
  return {
    shop: q.shop, phone: q.display_phone?.replace(/\D/g, "") || null, number: q.number, status,
    lines: (JSON.parse(q.lines) as Line[]).map((l) => ({ name: l.name, quantity: l.quantity, amount: l.price * l.quantity })),
    discount: q.discount, delivery: q.delivery, total: q.total, due: q.due,
    until: q.sent_at && new Date(Date.parse(q.sent_at) + QUOTE_DAYS * 86_400_000).toISOString(),
    advance: Math.ceil((q.total * rules.advance) / 100), upi: rules.upi || null,
  };
}
/** Notes that the customer tapped Approve. True the first time only. */
export async function customerApproved(id: string) {
  return (await (await getDb()).query("UPDATE quotes SET accepted_at = ? WHERE id = ? AND status = 'sent' AND accepted_at IS NULL RETURNING id", [now(), id])).length > 0;
}
