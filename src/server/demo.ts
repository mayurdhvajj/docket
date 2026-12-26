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

/** Removes shops whose day is over, with everything in them. */
export async function cleanDemos() {
  const db = await getDb(), now = new Date().toISOString();
  const old = await db.query<{ id: string }>("SELECT id FROM businesses WHERE demo_until IS NOT NULL AND demo_until < ? LIMIT 8", [now]);
  for (const { id } of old) {
    await db.query("DELETE FROM files WHERE message_id IN (SELECT id FROM messages WHERE business_id = ?)", [id]);
    await db.query("DELETE FROM message_status WHERE channel_id IN (SELECT id FROM channels WHERE business_id = ?)", [id]);
    await db.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE business_id = ?)", [id]);
    for (const t of ["chat_history", "tasks", "quotes", "orders", "messages", "conversations", "catalogue", "channels", "users", "voice_calls"]) await db.query(`DELETE FROM ${t} WHERE business_id = ?`, [id]);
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
  await says(a, false, "Need 40 keychains with our cafe logo by this week", 50); await says(a, true, "Thank you! Your order is confirmed.", 49, true); await says(a, false, "Great, looking forward to seeing them", 22); await says(a, true, "Thank you! We'll message you when they're ready.", 21.9, true);
  await says(b, false, "12 mugs please, same design as the photo I sent", 23); await says(b, true, "Thank you! Your order is confirmed.", 22, true);
  await says(c, false, "The print on my T-shirt came off after one wash. Very disappointed.", 3);
  await db.query("UPDATE conversations SET draft = ? WHERE id = ?", [JSON.stringify({ text: "", action: "hold", quote: null, reason: "Is unhappy about something", sticky: true, at: at(3) }), c]);
  const o = await order(a, 1001, "making", "acrylic keychains", 40, 3700, 1850, addDays(today, 2), 49);
  await order(b, 1002, "confirmed", "printed mugs", 12, 2980, 0, addDays(today, 6), 22);
  await db.query("INSERT INTO tasks (id, business_id, order_id, title, due) VALUES (?, ?, ?, 'Check quality and pack', ?)", [randomUUID(), business, o, addDays(today, 1)]);
  // One new enquiry with a detail missing, and one quote above the shop's limit, so it waits for the owner.
  const d = await chat("Sample: Priya", 5), e = await chat("Sample: Karan", 2);
  await says(d, false, "Hi, do you make photo cakes? I need 2 for my daughter's birthday, in Pune", 5); await says(d, true, "Thank you for your message! On which date do you need it?", 4.9, true);
  await order(d, 1003, "new", "photo cakes", 2, null, 0, null, 5);
  await says(e, false, "We need 60 dry-fit team T-shirts, printed on both sides, delivered to Pune in 9 days. Logo and names are attached.", 2);
  const big = await order(e, 1004, "new", "dry-fit T-shirts", 60, null, 0, addDays(today, 9), 2);
  const shirt = await db.query<{ id: string }>("SELECT id FROM catalogue WHERE business_id = ? AND name = ?", [business, ITEMS[2].name]);
  const line: Line = { item: shirt[0].id, name: ITEMS[2].name, quantity: 60, price: ITEMS[2].price, cost: ITEMS[2].cost, prep: ITEMS[2].prep };
  const q = await makeQuote(business, big, [line], 0, addDays(today, 9), RULES);
  await db.query("UPDATE conversations SET draft = ? WHERE id = ?", [JSON.stringify({ text: await quoteText(q, { language: "en-IN", roman: true }), action: "quote", quote: q.id, reason: `This quote is ${inr(q.total)}, above your ${inr(RULES.approveAbove)} limit`, sticky: false, at: at(2) }), e]);
  await planOrder(business, o, addDays(today, 2), 4);
  return { ok: true, user };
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
