import "server-only";

// The public demo. Every visitor gets a private temporary shop that runs the same code as a real one:
// the same AI, rules, quotes and screens. The only difference is that nothing goes to WhatsApp.

import { randomUUID } from "node:crypto";
import type { Line, Rules } from "@/lib/desk";
import { addDays } from "@/lib/desk";
import { inr } from "@/lib/format";
import { quoteText } from "./agent";
import type { Arrived } from "./incoming";
import { allowAttempt, NOBODY } from "./auth";
import { indiaDay } from "./day";
import { saveItems } from "./desk";
import { makeQuote, planOrder } from "./quotes";
import { hasAi } from "./sarvam";
import { getDb } from "./sql";

const HOURS = 24, MOST_SHOPS = 150, MOST_MESSAGES = 60, MOST_FILES = 4;
export const MOST_BYTES = 300_000;
export const DEMO_SHOP = "Northside Studio";
export const demoOn = () => hasAi();

type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string };
const fail = (status: number, error: string) => ({ ok: false as const, status, error });

const RULES: Rules = { minMargin: 25, maxDiscount: 10, advance: 50, approveAbove: 10_000, prepDays: 3, delivery: 100, overhead: 150, upi: "", voice: true };
const ABOUT = "We deliver anywhere in India by courier.\nOpen 10 am to 8 pm, closed on Sundays.\nMugs are dishwasher safe. T-shirts are 180 GSM.\nIf a print is wrong, we make it again for free within 7 days.";
const ITEMS = [
  { name: "Printed mug", price: 240, cost: 120, prep: 2 },
  { name: "Cotton T-shirt, one-side print", price: 180, cost: 105, prep: 3, needs: "logo file" },
  { name: "Dry-fit T-shirt, two-side print", price: 230, cost: 145, prep: 4, needs: "logo file, player names" },
  { name: "Photo cake, 1 kg", price: 750, cost: 420, prep: 1, needs: "photo for the cake" },
  { name: "Acrylic keychain", price: 90, cost: 40, prep: 4 },
];

/** Empties a shop: its chats, orders and items. The shop itself, its login and its limits stay. */
async function empty(business: string) {
  const db = await getDb();
  await db.query("DELETE FROM files WHERE message_id IN (SELECT id FROM messages WHERE business_id = ?)", [business]);
  await db.query("DELETE FROM message_status WHERE channel_id IN (SELECT id FROM channels WHERE business_id = ?)", [business]);
  for (const t of ["chat_history", "tasks", "quotes", "orders", "messages", "conversations", "catalogue"]) await db.query(`DELETE FROM ${t} WHERE business_id = ?`, [business]);
}

/** Removes shops whose day is over, with everything in them. */
export async function cleanDemos() {
  const db = await getDb(), now = new Date().toISOString();
  const old = await db.query<{ id: string }>("SELECT id FROM businesses WHERE demo_until IS NOT NULL AND demo_until < ? LIMIT 8", [now]);
  for (const { id } of old) {
    await empty(id);
    await db.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE business_id = ?)", [id]);
    for (const t of ["channels", "users", "voice_calls"]) await db.query(`DELETE FROM ${t} WHERE business_id = ?`, [id]);
    await db.query("DELETE FROM businesses WHERE id = ? AND demo_until IS NOT NULL", [id]);
  }
}

/** Opens a new demo shop and returns its user, ready to be logged in. */
export async function createDemo(ip: string): Promise<Result<{ user: string }>> {
  if (!demoOn()) return fail(503, "The demo isn't switched on yet.");
  if (!(await allowAttempt(`demo:${ip}`, 8))) return fail(429, "You've opened several demos. Please wait a few minutes.");
  const db = await getDb(), now = Date.now();
  const [{ n }] = await db.query<{ n: number | string }>("SELECT COUNT(*) AS n FROM businesses WHERE demo_until > ?", [new Date(now).toISOString()]);
  if (Number(n) >= MOST_SHOPS) {
    // Full: close the oldest shop, unless even that one is less than an hour old.
    const closed = await db.query("UPDATE businesses SET demo_until = ? WHERE id = (SELECT id FROM businesses WHERE demo_until > ? AND created_at < ? ORDER BY created_at LIMIT 1) RETURNING id", [new Date(now).toISOString(), new Date(now).toISOString(), new Date(now - 3_600_000).toISOString()]);
    if (!closed.length) return fail(503, "Many people are trying the demo right now. Please come back a little later.");
  }
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000).toISOString();
  const business = randomUUID(), user = randomUUID(), channel = randomUUID();
  await db.query("INSERT INTO businesses (id, name, created_at, ai_mode, rules, about, demo_until) VALUES (?, ?, ?, 'auto', ?, ?, ?)", [business, DEMO_SHOP, at(0), JSON.stringify(RULES), ABOUT, new Date(now + HOURS * 3_600_000).toISOString()]);
  // Nobody knows this address or password. The session is the only way in.
  await db.query("INSERT INTO users (id, business_id, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)", [user, business, `${user}@demo.invalid`, NOBODY, at(0)]);
  await db.query("INSERT INTO channels (id, business_id, phone_number_id, waba_id, created_at) VALUES (?, ?, ?, 'demo-', ?)", [channel, business, `demo-${channel}`, at(0)]);
  await saveItems(business, ITEMS);
  await sampleOrders(business, channel, RULES, SAMPLES);
  return { ok: true, user };
}

type Goods = { name: string; price: number; cost: number; prep?: number };
/** What the made-up customers order: an item, how many, how it's written on the order, and their message. */
type Samples = Record<"made" | "paid" | "asked" | "big", { item: Goods; quantity: number; product: string; says: string }> & { complaint: string };
const SAMPLES: Samples = {
  made: { item: ITEMS[4], quantity: 40, product: "acrylic keychains", says: "Need 40 keychains with our cafe logo by this week" },
  paid: { item: ITEMS[0], quantity: 12, product: "printed mugs", says: "12 mugs please, same design as the photo I sent" },
  asked: { item: ITEMS[3], quantity: 2, product: "photo cakes", says: "Hi, do you make photo cakes? I need 2 for my daughter's birthday, in Pune" },
  big: { item: ITEMS[2], quantity: 60, product: "dry-fit T-shirts", says: "We need 60 dry-fit team T-shirts, printed on both sides, delivered to Pune in 9 days. Logo and names are attached." },
  complaint: "The print on my T-shirt came off after one wash. Very disappointed.",
};

const MOST_ITEMS = 40, COST_SHARE = 0.6;
/** Turns the visitor's demo into a shop of their own: their name, their items and prices. Everything else starts over. */
export async function stockDemo(business: string, input: { name?: unknown; items?: unknown } | null): Promise<Result<object>> {
  const chat = await visitorChat(business);
  if (!chat) return fail(404, "This demo has ended. Please start a new one.");
  const text = (v: unknown, most: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, most) : "");
  const seen = new Map<string, Goods>();
  for (const raw of Array.isArray(input?.items) ? input.items.slice(0, MOST_ITEMS) : []) {
    const name = text(raw?.name, 120), price = Number(raw?.price);
    // A price list never shows costs, so the demo takes a share of the price and says so.
    if (name && Number.isInteger(price) && price >= 1 && price <= 1_000_000 && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), { name, price, cost: Math.round(price * COST_SHARE) });
  }
  const items = [...seen.values()];
  if (!items.length) return fail(400, "Add at least one item with a price.");
  if (!(await allowAttempt(`stock:${business}`, 4))) return fail(429, "You've changed this shop several times. Please wait a few minutes.");
  // The fixed costs are lower and the limit higher than in the sample shop, so a small menu still makes a profit and an ordinary order in a costly shop doesn't wait.
  const rules: Rules = { ...RULES, overhead: 50, approveAbove: Math.max(10_000, Math.ceil(Math.max(...items.map((i) => i.price)) / 1000) * 5000) };
  const pick = (i: number) => items[i % items.length], of = (i: number, quantity: number, says: (what: string) => string) => ({ item: pick(i), quantity, product: pick(i).name, says: says(`${quantity} × ${pick(i).name}`) });
  const many = Math.ceil((rules.approveAbove * 1.2) / pick(3).price);
  await empty(business);
  await (await getDb()).query("UPDATE businesses SET name = ?, rules = ?, about = ?, ai_mode = 'auto' WHERE id = ? AND demo_until IS NOT NULL", [text(input?.name, 60) || "My shop", JSON.stringify(rules), ABOUT.split("\n").slice(0, 2).join("\n"), business]);
  const wrong = await saveItems(business, items);
  if (wrong) return fail(400, wrong);
  await sampleOrders(business, chat.channel_id, rules, {
    made: of(0, 5, (w) => `Need ${w} by this week please`), paid: of(1, 3, (w) => `${w} please, same as last time`),
    asked: of(2, 2, (w) => `Hi, I need ${w} for my daughter's birthday, in Pune`), big: of(3, many, (w) => `We need ${w} for an event, delivered to Pune in 9 days.`),
    complaint: "What I got isn't what I ordered. Very disappointed.",
  });
  return { ok: true };
}

/** The visitor's own empty chat, and a few made-up customers so the other screens have something to show. */
async function sampleOrders(business: string, channel: string, rules: Rules, s: Samples) {
  const db = await getDb(), now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000).toISOString();
  const total = (x: { item: Goods; quantity: number }) => x.item.price * x.quantity + rules.delivery;
  const chat = async (name: string, hoursAgo: number, visitor = false) => {
    const id = randomUUID();
    await db.query("INSERT INTO conversations (id, business_id, channel_id, wa_user_id, name, created_at) VALUES (?, ?, ?, ?, ?, ?)", [id, business, channel, visitor ? "visitor" : id, name, at(hoursAgo)]);
    return id;
  };
  await chat("You, as a customer", 0, true);
  // A few made-up orders, a quote to approve and one unhappy customer, so the other screens have something to show.
  const says = (c: string, out: boolean, body: string, hoursAgo: number, ai = false) =>
    db.query("INSERT INTO messages (id, business_id, channel_id, conversation_id, wamid, direction, type, body, by_ai, sent_at, received_at) VALUES (?, ?, ?, ?, ?, ?, 'text', ?, ?, ?, ?)", [randomUUID(), business, channel, c, `demo.${randomUUID()}`, out ? "out" : "in", body, ai ? 1 : 0, at(hoursAgo), at(hoursAgo)]);
  const today = indiaDay(new Date(now));
  const order = async (c: string, number: number, status: string, product: string, quantity: number, total: number | null, paid: number, due: string | null, hoursAgo: number) => {
    const id = randomUUID();
    await db.query(
      `INSERT INTO orders (id, business_id, conversation_id, number, status, product, quantity, due, address, total, paid, edited, created_at, updated_at, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pune', ?, ?, 1, ?, ?, ?)`,
      [id, business, c, number, status, product, quantity, due, total, paid, at(hoursAgo), at(hoursAgo), status === "new" ? null : at(hoursAgo)],
    );
    return id;
  };
  const a = await chat("Sample: Neha", 50), b = await chat("Sample: Farhan", 23), c = await chat("Sample: Ritu", 3);
  await says(a, false, s.made.says, 50); await says(a, true, "Thank you! Your order is confirmed.", 49, true); await says(a, false, "Great, looking forward to seeing them", 22); await says(a, true, "Thank you! We'll message you when they're ready.", 21.9, true);
  await says(b, false, s.paid.says, 23); await says(b, true, "Thank you! Your order is confirmed.", 22, true);
  await says(c, false, s.complaint, 3);
  await db.query("UPDATE conversations SET draft = ? WHERE id = ?", [JSON.stringify({ text: "", action: "hold", quote: null, reason: "Is unhappy about something", sticky: true, at: at(3) }), c]);
  const o = await order(a, 1001, "making", s.made.product, s.made.quantity, total(s.made), Math.round(total(s.made) / 2), addDays(today, 2), 49);
  await order(b, 1002, "confirmed", s.paid.product, s.paid.quantity, total(s.paid), 0, addDays(today, 6), 22);
  await db.query("INSERT INTO tasks (id, business_id, order_id, title, due) VALUES (?, ?, ?, 'Check quality and pack', ?)", [randomUUID(), business, o, addDays(today, 1)]);
  // One new enquiry with a detail missing, and one quote above the shop's limit, so it waits for the owner.
  const d = await chat("Sample: Priya", 5), e = await chat("Sample: Karan", 2);
  await says(d, false, s.asked.says, 5); await says(d, true, "Thank you for your message! On which date do you need it?", 4.9, true);
  await order(d, 1003, "new", s.asked.product, s.asked.quantity, null, 0, null, 5);
  await says(e, false, s.big.says, 2);
  const big = await order(e, 1004, "new", s.big.product, s.big.quantity, null, 0, addDays(today, 9), 2);
  const shirt = await db.query<{ id: string }>("SELECT id FROM catalogue WHERE business_id = ? AND name = ?", [business, s.big.item.name]);
  const line: Line = { item: shirt[0].id, name: s.big.item.name, quantity: s.big.quantity, price: s.big.item.price, cost: s.big.item.cost, prep: s.big.item.prep ?? null };
  const q = await makeQuote(business, big, [line], 0, addDays(today, 9), rules);
  await db.query("UPDATE conversations SET draft = ? WHERE id = ?", [JSON.stringify({ text: await quoteText(q, { language: "en-IN", roman: true }), action: "quote", quote: q.id, reason: `This quote is ${inr(q.total)}, above your ${inr(rules.approveAbove)} limit`, sticky: false, at: at(2) }), e]);
  await planOrder(business, o, addDays(today, 2), 4);
}

/** The chat where the visitor plays the customer, or null outside a demo. */
export async function visitorChat(business: string): Promise<{ id: string; channel_id: string } | null> {
  const [c] = await (await getDb()).query<{ id: string; channel_id: string }>(
    "SELECT c.id, c.channel_id FROM conversations c JOIN businesses b ON b.id = c.business_id WHERE c.business_id = ? AND c.wa_user_id = 'visitor' AND b.demo_until > ?", [business, new Date().toISOString()]);
  return c ?? null;
}

const FILE_TYPES: Record<string, [type: string, label: string]> = { "image/jpeg": ["image", "Photo"], "audio/webm": ["audio", "Voice note"], "audio/mp4": ["audio", "Voice note"], "audio/ogg": ["audio", "Voice note"] };

/** Saves what the visitor "sent from their phone", exactly as a WhatsApp message would be saved. */
export async function sayAsCustomer(business: string, input: { text: string } | { mime: string; data: Buffer }): Promise<Result<{ arrived: Arrived }>> {
  const c = await visitorChat(business);
  if (!c) return fail(404, "This demo has ended. Please start a new one.");
  const file = "data" in input ? FILE_TYPES[input.mime] : null;
  if ("data" in input && (!file || !input.data.length || input.data.length > MOST_BYTES)) return fail(400, "This file can't be used here. Try a smaller photo or a shorter voice note.");
  const db = await getDb();
  const [{ n, f }] = await db.query<{ n: number | string; f: number | string | null }>("SELECT COUNT(*) AS n, SUM(CASE WHEN media_id IS NULL THEN 0 ELSE 1 END) AS f FROM messages WHERE conversation_id = ? AND direction = 'in'", [c.id]);
  if (Number(n) >= MOST_MESSAGES) return fail(429, "That's the most messages for one demo. Start a new one to go on.");
  if (file && Number(f ?? 0) >= MOST_FILES) return fail(429, "That's the most files for one demo. You can still type.");
  const id = randomUUID(), at = new Date().toISOString();
  await db.query("INSERT INTO messages (id, business_id, channel_id, conversation_id, wamid, direction, type, body, media_id, sent_at, received_at) VALUES (?, ?, ?, ?, ?, 'in', ?, ?, ?, ?, ?)", [
    id, business, c.channel_id, c.id, `demo.${id}`, file?.[0] ?? "text", file?.[1] ?? ("text" in input ? input.text : ""), file ? `demo-${id}` : null, at, at,
  ]);
  if ("data" in input) await db.query("INSERT INTO files (message_id, mime, data) VALUES (?, ?, ?)", [id, input.mime, input.data.toString("base64")]);
  return { ok: true, arrived: { business, conversation: c.id, message: id, wait: 1500 } };
}
