import "server-only";

// Orders: read from a chat by AI, or entered by the owner. Every function takes the business id and stays inside it.
// AI only fills in an enquiry the owner hasn't touched. What Docket then does about it is decided in agent.ts and lib/desk.ts.

import { randomUUID } from "node:crypto";
import { prepDays, type Draft } from "@/lib/desk";
import { isClosed, isMade, missing, SITE_ONLY, STAGE_LABEL, type Attention, type Order, type OrderCard, type OrderFields, type Overview, type QuoteCard, type Stage } from "@/lib/orders";
import { WINDOW_MS } from "@/lib/inbox";
import { allowAttempt } from "./auth";
import { indiaDay } from "./day";
import { findFile, writeOut } from "./files";
import { getSettings } from "./desk";
import { hasSecret, spoken } from "./order-prompt";
import { finishTask, latestQuote, latestQuotes, note, planOrder } from "./quotes";
import { AiError, readOrder, type Reading } from "./sarvam";
import { getDb } from "./sql";

const COLS = "o.id, o.conversation_id, o.number, o.status, o.product, o.quantity, o.details, o.due, o.budget, o.address, o.total, COALESCE(o.paid, 0) AS paid, o.edited, o.updated_at, o.external_id, o.personal";
const now = () => new Date().toISOString();
const NOT_SOLD: Stage[] = ["new", "quoted", "cancelled", "returned"];

/** Keeps one busy or abusive chat from using up the business's AI credits. */
export async function allowAi(business: string) {
  const [b] = await (await getDb()).query<{ demo_until: string | null }>("SELECT demo_until FROM businesses WHERE id = ?", [business]);
  if (!b?.demo_until) return allowAttempt(`ai:${business}`, 150);
  // Demo visitors share a second limit, so they can't use up the credits real shops need.
  return (await allowAttempt(`ai:${business}`, 40)) && (await allowAttempt("ai:demos", 200));
}

/* ---------- orders ---------- */

/** Still being discussed. Anything later in the list of stages is agreed. */
export const isEnquiry = (o: { status: Stage }) => o.status === "new" || o.status === "quoted";
/** This customer's open orders, or with `closed` all of them. Those being discussed come first, then the newest. */
export async function openOrders(business: string, conversation: string, closed = false): Promise<Order[]> {
  const all = await (await getDb()).query<Order>(`SELECT ${COLS} FROM orders o WHERE o.conversation_id = ? AND o.business_id = ? ${closed ? "" : "AND o.closed_at IS NULL"} ORDER BY o.closed_at IS NOT NULL, o.number DESC LIMIT 20`, [conversation, business]);
  return [...all.filter(isEnquiry).reverse(), ...all.filter((o) => !isEnquiry(o))];
}
/** The order this chat is about now. */
export const openOrder = async (business: string, conversation: string): Promise<Order | null> => (await openOrders(business, conversation))[0] ?? null;

export async function listOrders(business: string): Promise<OrderCard[]> {
  return (await getDb()).query<OrderCard>(
    `SELECT ${COLS}, COALESCE(c.name, '+' || c.phone, 'WhatsApp customer') AS customer,
       (SELECT CAST(COUNT(*) AS INTEGER) FROM tasks t WHERE t.order_id = o.id) AS tasks, (SELECT CAST(COUNT(*) AS INTEGER) FROM tasks t WHERE t.order_id = o.id AND t.done_at IS NOT NULL) AS tasks_done
     FROM orders o JOIN conversations c ON c.id = o.conversation_id
     WHERE o.business_id = ? ORDER BY o.closed_at IS NOT NULL, COALESCE(o.due, '9999'), o.number LIMIT 500`,
    [business],
  );
}

/** Orders that need a price, have one with the customer, or were agreed from a quote. */
export async function listQuotes(business: string): Promise<QuoteCard[]> {
  const [orders, quotes, chats] = await Promise.all([
    listOrders(business), latestQuotes(business),
    (await getDb()).query<{ id: string; draft: string }>("SELECT id, draft FROM conversations WHERE business_id = ? AND draft IS NOT NULL", [business]),
  ]);
  return orders.filter((o) => !isClosed(o.status) && (o.status === "new" || quotes.has(o.id))).map((order) => {
    const quote = quotes.get(order.id) ?? null, raw = chats.find((c) => c.id === order.conversation_id)?.draft, draft = raw ? (JSON.parse(raw) as Draft) : null;
    return { order, quote, draft: draft && quote && draft.action === "quote" && [draft.quote, ...(draft.also ?? [])].includes(quote.id) ? draft : null };
  });
}

const values = (f: OrderFields) => [f.product, f.quantity, f.details, f.due, f.budget, f.address];

/** The next free place among the orders this customer is discussing. */
const nextPart = async (business: string, conversation: string) => Number((await (await getDb()).query<{ n: number | string | null }>("SELECT MAX(COALESCE(part, 0)) AS n FROM orders WHERE conversation_id = ? AND business_id = ? AND closed_at IS NULL AND status IN ('new', 'quoted')", [conversation, business]))[0]?.n ?? -1) + 1;

/** Adds an order with the business's next number. Unless it's `another` one, returns null if this customer is already discussing an order. */
async function add(business: string, conversation: string, f: OrderFields, extra: { total?: number | null; upto?: string | null; since?: string | null; another?: boolean; edited: 0 | 1 }) {
  const db = await getDb();
  // Two orders added at once can pick the same number, so the loser picks again.
  for (let i = 0; i < 10; i++) {
    const part = await nextPart(business, conversation);
    if (part && !extra.another) return null;
    const [{ n }] = await db.query<{ n: number | string | null }>("SELECT MAX(number) AS n FROM orders WHERE business_id = ?", [business]);
    const at = now();
    const added = await db.query(
      `INSERT INTO orders (id, business_id, conversation_id, number, status, product, quantity, details, due, budget, address, total, read_upto, since, part, edited, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id`,
      [randomUUID(), business, conversation, Number(n ?? 1000) + 1, ...values(f), extra.total ?? null, extra.upto ?? null, extra.since ?? null, part, extra.edited, at, at],
    );
    if (added.length) return Number(n ?? 1000) + 1;
  }
  throw new Error("order was not saved");
}

/** Saves what the owner entered, in the order with this id, or in a new one if it's null. From then on AI leaves it alone. */
export async function saveOrder(business: string, conversation: string, id: string | null, f: OrderFields, total: number | null): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = await getDb(), all = await openOrders(business, conversation), before = all.find((o) => o.id === id);
  if (!before) {
    if (id) return { ok: false, status: 409, error: "This order has been delivered or cancelled. Reload the page." };
    const number = await add(business, conversation, f, { total, another: true, edited: 1 });
    await note(business, conversation, "you", `Added order #${number}`);
    return { ok: true };
  }
  // The customer holds a quote for something else now, so it no longer counts.
  if (before.status === "quoted" && (total !== before.total || f.quantity !== before.quantity || f.product !== before.product || f.due !== before.due)) {
    await db.query("UPDATE quotes SET status = 'replaced' WHERE order_id = ? AND business_id = ? AND status IN ('sent', 'draft')", [before.id, business]);
    await db.query("UPDATE orders SET status = 'new' WHERE id = ? AND business_id = ? AND status = 'quoted'", [before.id, business]);
  }
  await noteChanges(business, conversation, "you", before, f);
  await db.query(
    "UPDATE orders SET product = ?, quantity = ?, details = ?, due = ?, budget = ?, address = ?, total = ?, edited = 1, updated_at = ? WHERE id = ? AND business_id = ? AND closed_at IS NULL",
    [...values(f), total, now(), before.id, business],
  );
  return { ok: true };
}

const shown = (v: string | number | null) => (v === null ? "nothing" : String(v).slice(0, 80));
/** Keeps a history of what changed. Returns true if anything did. */
async function noteChanges(business: string, conversation: string, who: "you" | "customer", a: OrderFields, b: OrderFields) {
  const names = { product: "Product", quantity: "Quantity", due: "Delivery date", budget: "Budget", address: "Address" } as const;
  const said = (Object.keys(names) as (keyof typeof names)[]).filter((k) => a[k] !== b[k] && b[k] !== null).map((k) => `${names[k]}: ${shown(a[k])} to ${shown(b[k])}`);
  if (said.length) await note(business, conversation, who, said.join("; "));
  return said.length > 0 || (b.details !== null && a.details !== b.details);
}

/**
 * Saves what AI read, unless the owner has edited the order or a newer reading is already there.
 * `since` starts another order for someone who already has an agreed one: the time of the first message about it.
 */
export async function saveReading(business: string, conversation: string, found: Reading & { upto: string }, since: string | null = null): Promise<{ order: Order | null; changed: boolean }> {
  const all = await openOrders(business, conversation), before = all.find(isEnquiry);
  // A second order goes to the same place unless they say otherwise. The quote shows the address, so they can correct it.
  const r = { ...found, address: found.address ?? all.find((o) => !isEnquiry(o) && o.address)?.address ?? null };
  if (before) {
    // A reading sometimes leaves out what they said earlier. "Cancel it" must not empty the order either: the owner still needs to see it.
    r.details ??= before.details;
    if (!r.isOrder) for (const k of ["product", "quantity", "due", "budget", "address"] as const) Object.assign(r, { [k]: r[k] ?? before[k] });
  }
  let changed = false;
  if (!before && r.isOrder) {
    const number = await add(business, conversation, r, { upto: r.upto, since, edited: 0 });
    if (number && since) await note(business, conversation, "customer", `Started another order, #${number}`);
    changed = !!number;
  }
  else if (before) {
    const saved = await (await getDb()).query(
      `UPDATE orders SET product = ?, quantity = ?, details = ?, due = ?, budget = ?, address = ?, read_upto = ?, updated_at = ?
       WHERE id = ? AND business_id = ? AND status IN ('new', 'quoted') AND edited = 0 AND COALESCE(read_upto, '') <= ? RETURNING id`,
      [...values(r), r.upto, now(), before.id, business, r.upto],
    );
    if (saved.length) changed = await noteChanges(business, conversation, "customer", before, r);
  }
  return { order: await openOrder(business, conversation), changed };
}

/** Every order made from the same messages as this one, whatever its stage. */
export async function madeTogether(business: string, conversation: string, o: Order): Promise<Order[]> {
  const db = await getDb();
  const all = await db.query<Order>(`SELECT ${COLS} FROM orders o WHERE o.conversation_id = ? AND o.business_id = ? AND o.since = (SELECT since FROM orders WHERE id = ?) ORDER BY o.number`, [conversation, business, o.id]);
  return all.length ? all : [o];
}
/**
 * Saves a message that was split into several orders. `order` is the existing order it belongs to, or null for a new one.
 * Returns null, with nothing changed, if the owner or another message got there first.
 */
export async function saveParts(business: string, conversation: string, parts: { fields: OrderFields; order: Order | null }[], since: string, upto: string): Promise<{ order: Order; changed: boolean }[] | null> {
  const db = await getDb(), ids: { id: string | null; number: number | null; changed: boolean }[] = [];
  const current = await openOrders(business, conversation);
  if (parts.some((p) => p.order && !current.some((o) => o.id === p.order!.id && isEnquiry(o) && !o.edited)) || current.filter(isEnquiry).some((o) => !parts.some((p) => p.order?.id === o.id))) return null;
  for (const { fields, order } of parts) {
    if (order) {
      await db.query(
        `UPDATE orders SET product = ?, quantity = ?, details = ?, due = ?, budget = ?, address = ?, read_upto = ?, since = COALESCE(since, ?), updated_at = ?
         WHERE id = ? AND business_id = ? AND status IN ('new', 'quoted') AND edited = 0 AND COALESCE(read_upto, '') <= ?`,
        [...values(fields), upto, since, now(), order.id, business, upto],
      );
      ids.push({ id: order.id, number: null, changed: await noteChanges(business, conversation, "customer", order, fields) });
    } else {
      const number = await add(business, conversation, fields, { upto, since, another: true, edited: 0 });
      await note(business, conversation, "customer", `Started order #${number}`);
      ids.push({ id: null, number, changed: true });
    }
  }
  const after = await openOrders(business, conversation);
  const found = ids.map((x) => ({ order: after.find((o) => o.id === x.id || o.number === x.number)!, changed: x.changed }));
  return found.every((x) => x.order) ? found : null;
}

/** Money the owner has checked and entered. A customer saying "paid" never gets here. */
export async function setPaid(business: string, id: string, paid: number) {
  const db = await getDb();
  const [o] = await db.query<{ conversation_id: string; number: number }>("UPDATE orders SET paid = ?, updated_at = ? WHERE id = ? AND business_id = ? RETURNING conversation_id, number", [paid, now(), id, business]);
  if (o) await tellSite(business, id);
  if (o) await note(business, o.conversation_id, "you", `Money received for order #${o.number}: ₹${paid.toLocaleString("en-IN")}`);
  return !!o;
}
export { finishTask };

/** Marks a website order as changed here, so its website hears about it. Does nothing for other orders. */
const tellSite = async (business: string, id: string, wait = 0) => {
  await (await getDb()).query("UPDATE orders SET hook_due = ?, hook_tries = 0 WHERE id = ? AND business_id = ? AND external_id IS NOT NULL AND EXISTS (SELECT 1 FROM businesses b WHERE b.id = orders.business_id AND b.site_url IS NOT NULL)", [new Date(Date.now() + wait).toISOString(), id, business]);
};
/** How long a move can be undone before the shop's website hears of it. The button shows for a little less. */
export const UNDO_MS = 7000;
type Before = { at: number; to: Stage; status: Stage; part: number | null; confirmed_at: string | null; closed_at: string | null; quote: string | null; /** The website still had to hear something else. */ owed: boolean };

/** `site` is set when the shop's website made the change, so it isn't told about it again. `undo` keeps how the order was, and waits before telling the website. */
export async function moveOrder(business: string, id: string, to: Stage, site = false, undo = false): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = await getDb();
  const [o] = await db.query<Order & { closed_at: string | null; confirmed_at: string | null; part: number | null; hook_due: string | null }>(`SELECT ${COLS}, o.closed_at, o.confirmed_at, o.part, o.hook_due FROM orders o WHERE o.id = ? AND o.business_id = ?`, [id, business]);
  if (!o) return { ok: false, status: 404, error: "That order wasn't found." };
  if (!NOT_SOLD.includes(to) && !o.total) return { ok: false, status: 409, error: "Set the price in the order first." };
  if (SITE_ONLY.includes(to) && !o.external_id) return { ok: false, status: 409, error: "Only orders from your website have this stage." };
  // Coming back to be discussed again, next to any others.
  if (isEnquiry({ status: to }) && (o.closed_at || !isEnquiry(o))) await db.query("UPDATE orders SET part = ? WHERE id = ? AND business_id = ?", [await nextPart(business, o.conversation_id), id, business]);
  const at = now();
  // Confirmed the first time it moves past "new". Moving it back, or cancelling, takes it out of the takings.
  await db.query("UPDATE orders SET status = ?, edited = 1, updated_at = ?, confirmed_at = CASE WHEN ? = 1 THEN COALESCE(confirmed_at, ?) ELSE NULL END, closed_at = ?, undo = NULL WHERE id = ? AND business_id = ?", [
    to, at, NOT_SOLD.includes(to) ? 0 : 1, at, isClosed(to) ? (o.closed_at ?? at) : null, id, business,
  ]);
  if (o.status !== to) {
    if (!site) await tellSite(business, id, undo ? UNDO_MS : 0);
    await note(business, o.conversation_id, site ? "docket" : "you", `${site ? "Your website moved" : "Moved"} order #${o.number} to ${STAGE_LABEL[to].toLowerCase()}`);
  }
  let quote: string | null = null;
  if (!NOT_SOLD.includes(to) && NOT_SOLD.includes(o.status)) {
    const q = await latestQuote(business, id), { rules } = await getSettings(business);
    if (q) quote = (await db.query<{ id: string }>("UPDATE quotes SET status = 'accepted', accepted_at = COALESCE(accepted_at, ?) WHERE id = ? AND business_id = ? AND status = 'sent' RETURNING id", [at, q.id, business]))[0]?.id ?? null;
    await planOrder(business, id, o.due, q ? prepDays(q.lines, rules) : rules.prepDays);
  }
  if (undo && o.status !== to) {
    const was: Before = { at: Date.now(), to, status: o.status, part: o.part, confirmed_at: o.confirmed_at, closed_at: o.closed_at, quote, owed: !!o.hook_due };
    await db.query("UPDATE orders SET undo = ? WHERE id = ? AND business_id = ? AND status = ?", [JSON.stringify(was), id, business, to]);
  }
  return { ok: true };
}

/** Puts an order back exactly as it was before the last move, if nothing has happened to it since. */
export async function undoMove(business: string, id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = await getDb(), [o] = await db.query<{ undo: string | null; number: number; conversation_id: string }>("SELECT undo, number, conversation_id FROM orders WHERE id = ? AND business_id = ?", [id, business]);
  if (!o) return { ok: false, status: 404, error: "That order wasn't found." };
  const late = { ok: false, status: 409, error: "It's too late to undo. Move the order instead." } as const, was = o.undo ? (JSON.parse(o.undo) as Before) : null;
  if (!was || Date.now() - was.at > 60_000) return late;
  // Only one press counts, and only while the order is still where that move left it.
  const [done] = await db.query("UPDATE orders SET status = ?, part = ?, confirmed_at = ?, closed_at = ?, updated_at = ?, undo = NULL WHERE id = ? AND business_id = ? AND undo = ? AND status = ? RETURNING id", [was.status, was.part, was.confirmed_at, was.closed_at, now(), id, business, o.undo, was.to]);
  if (!done) return late;
  if (was.quote) await db.query("UPDATE quotes SET status = 'sent', accepted_at = NULL WHERE id = ? AND business_id = ? AND status = 'accepted'", [was.quote, business]);
  // Still waiting to be sent: then the website never hears of it. Already sent, or on its way: it is told the old stage again.
  const [kept] = was.owed ? [] : await db.query("UPDATE orders SET hook_due = NULL WHERE id = ? AND site_status = ? AND hook_due <= ? RETURNING id", [id, was.status, new Date(Date.now() + UNDO_MS).toISOString()]);
  if (!kept) await tellSite(business, id);
  await note(business, o.conversation_id, "you", `Moved order #${o.number} to ${STAGE_LABEL[was.status].toLowerCase()}`);
  return { ok: true };
}

/* ---------- reading a chat ---------- */

export type Line = { id: string; direction: string; type: string; body: string; transcript: string | null; sent_at: string; received_at: string };

/** The part of the chat that belongs to one order, or to none yet if `id` is null, with voice notes written out. */
export async function loadChat(business: string, conversation: string, id: string | null) {
  const db = await getDb();
  const all = await db.query<{ id: string; number: number; since: string | null; created_at: string; confirmed_at: string | null; closed_at: string | null }>("SELECT id, number, since, created_at, confirmed_at, closed_at FROM orders WHERE conversation_id = ? AND business_id = ?", [conversation, business]);
  const own = all.find((o) => o.id === id);
  // An order's messages start where the one before it was settled, and end where the next one began.
  const settled = all.filter((o) => o !== own && (!own || o.number < own.number)).flatMap((o) => [o.confirmed_at, o.closed_at]).filter((t): t is string => !!t && (!own || t <= own.created_at));
  const from = own?.since ?? settled.sort().at(-1) ?? "";
  // Orders split from the same messages share their start, so they don't end each other.
  const start = own?.since ?? own?.created_at ?? "";
  const to = own ? all.filter((o) => o.number > own.number).map((o) => o.since ?? o.created_at).filter((t) => t > start).sort()[0] : undefined;
  const rows = (
    await db.query<Line>(
      `SELECT id, direction, type, body, transcript, sent_at, received_at FROM messages
       WHERE conversation_id = ? AND business_id = ? AND error IS NULL AND received_at ${own?.since ? ">=" : ">"} ? AND received_at < ? ORDER BY sent_at DESC, received_at DESC LIMIT 60`,
      [conversation, business, from, to ?? "9999"],
    )
  ).reverse();
  if (!rows.some((r) => r.direction === "in")) throw new AiError("There are no new customer messages to read.");

  // Write out the latest voice notes first. One that fails is left out instead of stopping the rest.
  await Promise.all(rows.filter((r) => r.type === "audio" && r.transcript === null).slice(-6).map(async (r) => {
    const m = await findFile(business, conversation, r.id);
    if (m) r.transcript = await writeOut(m).catch(() => null);
  }));
  const typed = rows.findLast((r) => r.direction === "in" && (r.type === "text" || r.transcript));
  return { rows, chat: written(rows), roman: !/[\u0900-\u0d7f]/.test(typed?.transcript || typed?.body || ""), upto: rows.reduce((a, r) => (r.received_at > a ? r.received_at : a), "") };
}
/** Messages as AI sees them, one per line. */
export const written = (rows: Line[]) => rows.map((r) => `[${spoken(r.sent_at)}] ${r.direction === "in" ? "Customer" : "Shop"}: ${said(r).slice(0, 2000)}`).join("\n").slice(-24_000);
/** One message as AI sees it. Our own links and payment addresses are left out. */
export const said = (r: Line) => (r.transcript ? `(voice note) ${r.transcript}` : r.body).replace(/https?:\/\/\S+/g, "").replace(/\S+@\S+/g, "").replace(/\s+/g, " ").trim();

export async function readChat(business: string, conversation: string, id: string | null): Promise<Reading & { upto: string }> {
  const { chat, upto, rows } = await loadChat(business, conversation, id);
  if (rows.some((r) => r.direction === "in" && hasSecret(r.transcript || r.body))) throw new AiError("This chat has a card, ID or one-time code in it, so Docket didn't send it to AI.");
  return { ...(await readOrder(chat, new Date())), upto };
}

/* ---------- home screen ---------- */

export async function overview(business: string): Promise<Overview> {
  const db = await getDb();
  const time = Date.now(), DAY = 86_400_000;
  const ago = (days: number) => new Date(time - days * DAY).toISOString();
  const [orders, people, chats, failed, confirmed, quoted, tasks, out, won] = await Promise.all([
    listOrders(business),
    db.query<{ created_at: string }>("SELECT created_at FROM conversations WHERE business_id = ? AND created_at > ?", [business, ago(14)]),
    // The latest message in each chat, and when the customer last wrote.
    db.query<{ id: string; who: string; direction: string; at: string; draft: string | null; last_in: string | null }>(
      `SELECT c.id, COALESCE(c.name, '+' || c.phone, 'WhatsApp customer') AS who, m.direction, m.sent_at AS at, c.draft,
         (SELECT MAX(i.sent_at) FROM messages i WHERE i.conversation_id = c.id AND i.direction = 'in') AS last_in
       FROM conversations c JOIN messages m ON m.id = (SELECT x.id FROM messages x WHERE x.conversation_id = c.id ORDER BY x.sent_at DESC, x.received_at DESC LIMIT 1)
       WHERE c.business_id = ? AND m.sent_at > ?`,
      [business, ago(14)],
    ),
    db.query<{ id: string; chat: string; who: string }>(
      `SELECT m.id, c.id AS chat, COALESCE(c.name, '+' || c.phone, 'WhatsApp customer') AS who
       FROM messages m JOIN conversations c ON c.id = m.conversation_id LEFT JOIN message_status s ON s.channel_id = m.channel_id AND s.wamid = m.wamid
       WHERE m.business_id = ? AND m.direction = 'out' AND m.sent_at > ? AND (m.error IS NOT NULL OR s.status = 'failed')
         AND NOT EXISTS (SELECT 1 FROM messages l WHERE l.conversation_id = m.conversation_id AND l.direction = 'out' AND l.sent_at > m.sent_at)`,
      [business, ago(3)],
    ),
    db.query<{ confirmed_at: string; total: number | null }>("SELECT confirmed_at, total FROM orders WHERE business_id = ? AND confirmed_at > ?", [business, ago(32)]),
    db.query<{ status: string; total: number; cost: number; order_id: string }>("SELECT status, total, cost, order_id FROM quotes WHERE business_id = ? AND sent_at > ? AND status IN ('sent', 'accepted')", [business, ago(30)]),
    db.query<Overview["tasks"][number]>(
      `SELECT t.id, t.title, t.due, o.conversation_id AS chat, o.number, COALESCE(c.name, '+' || c.phone, 'WhatsApp customer') AS who
       FROM tasks t JOIN orders o ON o.id = t.order_id JOIN conversations c ON c.id = o.conversation_id
       WHERE t.business_id = ? AND t.done_at IS NULL AND o.closed_at IS NULL AND o.status IN ('confirmed', 'making', 'ready') AND t.due <= ? ORDER BY t.due, o.number LIMIT 12`,
      [business, indiaDay(new Date(time + DAY))],
    ),
    db.query<{ day: string; ai: number; n: number }>("SELECT SUBSTR(sent_at, 1, 10) AS day, COALESCE(by_ai, 0) AS ai, CAST(COUNT(*) AS INTEGER) AS n FROM messages WHERE business_id = ? AND direction = 'out' AND error IS NULL AND sent_at > ? GROUP BY SUBSTR(sent_at, 1, 10), COALESCE(by_ai, 0)", [business, ago(7)]),
    db.query<{ total: number; cost: number; accepted_at: string }>("SELECT q.total, q.cost, q.accepted_at FROM quotes q JOIN orders o ON o.id = q.order_id WHERE q.business_id = ? AND q.status = 'accepted' AND q.accepted_at > ? AND o.status NOT IN ('new', 'quoted', 'cancelled', 'returned')", [business, ago(7)]),
  ]);

  const today = indiaDay(new Date(time)), soon = indiaDay(new Date(time + 2 * DAY));
  const open = orders.filter((o) => !isClosed(o.status));
  const made = open.filter((o) => !NOT_SOLD.includes(o.status));
  const waiting = chats.filter((c) => c.direction === "in");

  const attention: Attention[] = failed.map((f) => ({ id: f.id, chat: f.chat, who: f.who, what: "Your last message didn't reach them", tone: "bad" }));
  const held = new Set<string>();
  for (const c of chats) if (c.draft) {
    const d = JSON.parse(c.draft) as Draft;
    held.add(c.id);
    attention.push({ id: c.id, chat: c.id, who: c.who, what: d.reason ?? "A reply is ready for you to send", tone: d.sticky ? "bad" : d.reason ? "warn" : "neutral" });
  }
  attention.sort((a, b) => ["bad", "warn", "neutral"].indexOf(a.tone) - ["bad", "warn", "neutral"].indexOf(b.tone));
  for (const o of made) if (o.due && o.due < today && !isMade(o.status)) attention.push({ id: o.id, chat: o.conversation_id, who: o.customer, what: `Order #${o.number} is past its delivery date`, tone: "bad" });
  for (const c of waiting) {
    const left = c.last_in ? Date.parse(c.last_in) + WINDOW_MS - time : 0;
    if (left > 0 && left < 6 * 3_600_000) attention.push({ id: c.id, chat: c.id, who: c.who, what: `Free replies close in ${left < 3_600_000 ? "under an hour" : `${Math.floor(left / 3_600_000)} h`}`, tone: "warn" });
  }
  for (const o of made) if (o.due && o.due >= today && o.due <= soon && !isMade(o.status)) attention.push({ id: o.id, chat: o.conversation_id, who: o.customer, what: `Order #${o.number} is due ${o.due === today ? "today" : "within 2 days"} and ${o.status === "making" ? "still being made" : "not started"}`, tone: "warn" });
  for (const o of open) if (o.status === "quoted" && !held.has(o.conversation_id)) {
    const c = chats.find((x) => x.id === o.conversation_id), hours = c ? (time - Date.parse(c.at)) / 3_600_000 : 0;
    if (c?.direction === "out" && hours >= 4) attention.push({ id: o.id, chat: o.conversation_id, who: o.customer, what: `No answer to your quote for ${hours < 48 ? `${Math.floor(hours)} h` : `${Math.floor(hours / 24)} days`}`, tone: "neutral" });
  }
  // Once someone has answered, it's the customer's turn.
  for (const o of open) if (o.status === "new" && !held.has(o.conversation_id) && chats.find((c) => c.id === o.conversation_id)?.direction !== "out") {
    const gaps = missing(o);
    attention.push({ id: o.id, chat: o.conversation_id, who: o.customer, what: gaps.length ? `Still to ask: ${gaps.join(", ")}` : "All details are in. Send a price", tone: "neutral" });
  }

  const days = Array.from({ length: 14 }, (_, i) => ({ day: indiaDay(new Date(time - (13 - i) * DAY)), total: 0 }));
  let monthTotal = 0;
  for (const c of confirmed) {
    const day = indiaDay(c.confirmed_at);
    if (day.slice(0, 7) === today.slice(0, 7)) monthTotal += c.total ?? 0;
    const d = days.find((x) => x.day === day);
    if (d) d.total += c.total ?? 0;
  }
  const week = Array.from({ length: 7 }, (_, i) => indiaDay(new Date(time - (6 - i) * DAY)));
  const add = (rows: number[]) => rows.reduce((a, n) => a + n, 0);
  const owing = orders.filter((o) => !NOT_SOLD.includes(o.status) && (o.total ?? 0) > o.paid), asked = open.filter((o) => o.status === "quoted");
  const profit = add(won.map((q) => q.total - q.cost)), sold = add(won.map((q) => q.total));
  const newCustomers = people.filter((p) => p.created_at > ago(7)).length;
  return {
    newCustomers, newCustomersBefore: people.length - newCustomers, waiting: waiting.length, active: made.length, monthTotal, days,
    attention: attention.slice(0, 8),
    quotes: { sent: new Set(quoted.map((q) => q.order_id)).size, accepted: quoted.filter((q) => q.status === "accepted").length, margin: quoted.length ? (1 - quoted.reduce((a, q) => a + q.cost, 0) / Math.max(1, quoted.reduce((a, q) => a + q.total, 0))) * 100 : null },
    tasks,
    due: made.filter((o) => o.due && o.due <= soon).slice(0, 6),
    enquiries: week.map((d) => people.filter((p) => indiaDay(p.created_at) === d).length),
    replies: { all: add(out.map((r) => r.n)), docket: add(out.filter((r) => r.ai).map((r) => r.n)), days: week.map((d) => add(out.filter((r) => r.ai && r.day === d).map((r) => r.n))) },
    owed: { amount: add(owing.map((o) => (o.total ?? 0) - o.paid)), customers: new Set(owing.map((o) => o.conversation_id)).size },
    profit: { total: profit, margin: sold ? (profit / sold) * 100 : null, days: week.map((d) => add(won.filter((q) => indiaDay(q.accepted_at) === d).map((q) => q.total - q.cost))) },
    open: { count: asked.length, worth: add(asked.map((o) => o.total ?? 0)) },
    risk: made.filter((o) => o.due && o.due <= soon && !isMade(o.status)).map((o) => ({ number: o.number, customer: o.customer })),
    drafts: chats.filter((c) => c.draft && (JSON.parse(c.draft) as Draft).text).length,
  };
}
