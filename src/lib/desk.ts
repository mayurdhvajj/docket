// The shop's rules, the sums behind a quote, and what Docket may do on its own.
// Plain code with no AI in it: prices, margins, discounts and permission to send are all decided here.

import type { Stage } from "./orders";

/* ---------- the three modes ---------- */

export const MODES = {
  copilot: { name: "Copilot", short: "Only helps", what: "Docket fills in orders and drafts every reply. Nothing is sent until you tap." },
  semi: { name: "Semi-auto", short: "Mix of both", what: "Docket asks for missing details and answers questions by itself. Quotes, orders and money wait for you." },
  auto: { name: "Autopilot", short: "Asks only when needed", what: "Docket also sends quotes and confirms orders inside your rules. It stops for complaints, refunds, payments and anything sensitive or unclear." },
} as const;
export type Mode = keyof typeof MODES | "off";

/* ---------- rules ---------- */

export type Rules = {
  /** Lowest profit, as a percentage of the price. */
  minMargin: number;
  maxDiscount: number;
  /** Percentage of the price to pay before work starts. */
  advance: number;
  /** Quotes above this always wait for the owner. */
  approveAbove: number;
  prepDays: number;
  /** What the customer pays for delivery, and what packing, delivery and labour cost the shop per order. */
  delivery: number;
  overhead: number;
  upi: string;
  /** Answer voice notes with a voice note too. */
  voice: boolean;
};
export const DEFAULT_RULES: Rules = { minMargin: 25, maxDiscount: 5, advance: 50, approveAbove: 10_000, prepDays: 3, delivery: 0, overhead: 0, upi: "", voice: true };
export const RULE_LIMITS: Record<Exclude<keyof Rules, "upi" | "voice">, [min: number, max: number]> = {
  minMargin: [0, 90], maxDiscount: [0, 90], advance: [0, 100], approveAbove: [0, 10_000_000], prepDays: [0, 90], delivery: [0, 1_000_000], overhead: [0, 1_000_000],
};
export const validUpi = (v: string) => /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z][a-zA-Z0-9]{1,30}$/.test(v);

/* ---------- catalogue and quotes ---------- */

export type Item = { id: string; name: string; price: number; cost: number; prep: number | null; /** What the customer must send, such as "logo file, player names". */ needs: string | null; available: number };
export type Line = { item: string | null; name: string; quantity: number; price: number; cost: number; prep: number | null };
export type Sums = { subtotal: number; discount: number; delivery: number; total: number; cost: number; profit: number; margin: number };

export function sums(lines: Line[], rules: Rules, discount = 0): Sums {
  const subtotal = lines.reduce((a, l) => a + l.price * l.quantity, 0);
  const cost = lines.reduce((a, l) => a + l.cost * l.quantity, 0) + rules.overhead;
  const off = Math.min(Math.max(0, Math.round(discount)), subtotal);
  const total = subtotal - off + rules.delivery;
  return { subtotal, discount: off, delivery: rules.delivery, total, cost, profit: total - cost, margin: total > 0 ? ((total - cost) / total) * 100 : 0 };
}

/** The lowest total the rules allow: the margin floor or the discount limit, whichever is higher. */
export function lowest(lines: Line[], rules: Rules) {
  const s = sums(lines, rules);
  const byMargin = Math.ceil(s.cost / (1 - rules.minMargin / 100));
  const byDiscount = Math.ceil(s.subtotal * (1 - rules.maxDiscount / 100)) + rules.delivery;
  return Math.max(byMargin, byDiscount);
}

const day = (d: string) => Date.parse(d + "T00:00:00Z") / 86_400_000;
export const addDays = (d: string, n: number) => new Date((day(d) + n) * 86_400_000).toISOString().slice(0, 10);
export const prepDays = (lines: Line[], rules: Rules) => Math.max(0, ...lines.map((l) => l.prep ?? rules.prepDays));

export type Check = { label: string; ok: boolean; why?: string };
/** Everything a quote must pass before Docket may send it by itself. */
export function checks(lines: Line[], rules: Rules, discount: number, due: string | null, today: string): Check[] {
  const s = sums(lines, rules, discount), prep = prepDays(lines, rules);
  const limit = (s.subtotal * rules.maxDiscount) / 100;
  return [
    { label: `Margin at least ${rules.minMargin}%`, ok: s.margin >= rules.minMargin, why: `The margin is ${s.margin.toFixed(1)}%, below your ${rules.minMargin}% floor` },
    { label: `Discount up to ${rules.maxDiscount}%`, ok: s.discount <= limit + 1, why: `The discount is more than your ${rules.maxDiscount}% limit` },
    { label: due ? `${prep} days to make it` : "Delivery date known", ok: !!due && day(due) - day(today) >= prep, why: due ? `It's needed in ${Math.max(0, day(due) - day(today))} days and takes ${prep}` : "The delivery date isn't known" },
  ];
}

/** Tasks counted back from the delivery date. */
export function planTasks(due: string, today: string, prep: number): { title: string; due: string }[] {
  const on = (before: number) => { const d = addDays(due, -before); return d < today ? today : d; };
  return [
    { title: "Check artwork and names with the customer", due: on(Math.max(2, prep)) },
    { title: "Make the order", due: on(Math.max(2, Math.ceil(prep / 2))) },
    { title: "Check quality and pack", due: on(1) },
    { title: "Deliver", due: on(0) },
  ];
}

/* ---------- who decides ---------- */

export const INTENTS = {
  details: "Asks to order something, asks for a price, or gives details for an order such as size, quantity, date or address",
  accept: "Clearly says yes to the price or quote the shop sent",
  discount: "Wants a lower price than the shop quoted",
  change: "Wants to change something in an order already agreed",
  payment: "Says they have paid, or sends proof of payment",
  cancel: "Wants to cancel or wants money back",
  complaint: "Is unhappy, or reports a problem with quality, delivery or service",
  question: "Asks a general question about the shop, such as timing, location, delivery areas, materials or policies",
  person: "Asks to talk to a person or the owner",
  chat: "Only a greeting, thanks or small talk",
  other: "Anything else",
} as const;
export type Intent = keyof typeof INTENTS;

const SERIOUS: Intent[] = ["complaint", "cancel", "payment", "person"];
/**
 * People often give a detail and ask something in the same breath, which splits the score between the two.
 * A change is a detail too, until the order is agreed. All three are ordinary, so together they count as sure,
 * unless something serious is also likely.
 */
export function weigh(intent: Intent, confidence: number, p: Partial<Record<Intent, number>> = {}, asks = 0) {
  const gives = (p.details ?? 0) + (p.change ?? 0), all = gives + (p.question ?? 0);
  const ordinary = (intent === "details" || intent === "question" || intent === "change") && SERIOUS.every((k) => (p[k] ?? 0) < 0.15);
  return { sure: ordinary ? Math.min(1, Math.max(confidence, all)) : confidence, asks: intent === "question" || asks >= 0.6 || (p.question ?? 0) >= 0.25, gives: intent === "details" || intent === "change" || gives >= 0.25 };
}

/** Asking what an item costs counts as a detail for an order, because a quote answers it. When they ask only that, it's a question. */
export function asksPrice<K extends { intent: Intent; sure: number; gives: boolean }>(k: K, price = 0, adds = 1): K & { price: boolean } {
  if (price < 0.6 || !["details", "change", "question", "other"].includes(k.intent)) return { ...k, price: false };
  return adds < 0.5 ? { ...k, intent: "question", sure: Math.max(k.sure, price), gives: false, price: true } : { ...k, price: true };
}

/** Prism wasn't sure, so another model was asked. A clear answer counts. It can't say yes to a quote or confirm a payment by itself, because those need `sure` above 0.8. */
export function settled<K extends { intent: Intent; sure: number; gives: boolean; asks: boolean }>(k: K, o: Record<string, unknown> | null): K {
  if (!o || o.clear !== true || typeof o.type !== "string" || !Object.hasOwn(INTENTS, o.type) || o.type === "other") return k;
  const intent = o.type as Intent;
  return { ...k, intent, sure: Math.max(k.sure, 0.75), gives: k.gives || intent === "details" || intent === "change", asks: k.asks || intent === "question" };
}
/** Prism's own answer is good enough. */
export const isSure = (k: { intent: Intent; sure: number }) => k.sure >= 0.6 && k.intent !== "other";

/** They already have an agreed order, and clearly want something else as well. `separate` is 0 to 1, from Sarvam Prism. */
export const startsNew = (k: { intent: Intent; care: number; gives: boolean; separate: number }) =>
  k.separate >= 0.9 && k.care < 0.8 && (["details", "change", "other"].includes(k.intent) || (k.intent === "question" && k.gives));

/**
 * Docket asked for something and it's no longer missing, so this message was the answer, however short.
 * Or it `moved` the order: a new count, date or address, such as "also add 2 mugs" instead of an answer.
 * Anything serious keeps its own meaning. `last` is what Docket did last, such as "Asked for address, occasion".
 */
export function answered<K extends { intent: Intent; sure: number; care: number; gives: boolean }>(k: K, last: string | undefined, missing: string[], moved = false): K {
  const asked = /Asked for (.+)$/.exec(last ?? "")?.[1].split(", ") ?? [];
  if (k.care >= 0.7 || !["details", "change", "question", "chat", "other"].includes(k.intent) || !((moved && k.intent !== "chat") || asked.some((a) => !missing.includes(a)))) return k;
  return { ...k, intent: k.intent === "question" ? k.intent : "details", sure: Math.max(k.sure, 0.9), gives: true };
}

export type Facts = {
  mode: Exclude<Mode, "off">;
  intent: Intent;
  /** 0 to 1, from Sarvam Prism. */
  sure: number;
  care: number;
  /** There is a question to answer, whatever else the messages say. */
  asks?: boolean;
  /** They also gave or changed a detail. */
  gives?: boolean;
  /** Card, Aadhaar, OTP and similar, found by code. */
  secret: boolean;
  /** A photo or file is among the new messages. */
  photo: boolean;
  /** The shop hasn't written in this chat yet. */
  first: boolean;
  stage: Stage | null;
  missing: string[];
  lines: Line[];
  /** Things they want that aren't in the catalogue, or aren't available. */
  unpriced: string[];
  budget: number | null;
  due: string | null;
  today: string;
  /** The latest quote the customer has. */
  sent: { lines: Line[]; total: number; discount: number; due: string | null; expired: boolean } | null;
  rules: Rules;
  /** The owner edited this order by hand, so AI leaves it alone. */
  yours?: boolean;
  /** Asks what something costs. */
  price?: boolean;
  /** This message changed something in the order. */
  changed?: boolean;
  /** Something doesn't add up, in words for the owner. */
  unclear?: string | null;
  /** Other orders of theirs that are already agreed, such as "#1001", while a new one is being discussed. */
  older?: string | null;
  /** 0 to 1: how likely this is about the new order and not an older one. */
  separate?: number;
  /** The same question has already gone out twice. */
  askedTwice?: boolean;
};
export type Action = "ask" | "greet" | "answer" | "quote" | "accept" | "hold" | "paid" | "note" | "none";
export type Plan = { action: Action; /** Docket may send this by itself. */ auto: boolean; /** Why the owner is needed. */ reason: string | null; discount: number; /** Docket stays quiet in this chat until the owner replies. */ sticky: boolean; /** Answer their question in the same reply. */ answer?: boolean; /** The owner has to deal with this order, but Docket may still answer questions. It stays waiting until they do. */ rest?: boolean; /** What still waits for the owner after this answer goes out. */ later?: string; /** Questions the shop's notes don't cover. */ open?: string[] };

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const key = (lines: Line[]) => lines.map((l) => `${l.item}x${l.quantity}`).sort().join();

export function decide(f: Facts): Plan {
  const p = choose(f);
  // A quote already gives the price.
  const asks = f.asks || (f.price && p.action !== "quote");
  if (!asks || (p.action === "hold" && !p.rest) || p.action === "paid") return p;
  // "Yes, but can you…?" may not be a yes.
  if (p.action === "accept") return { ...p, auto: false, reason: p.reason ?? "Said yes, but also asked something" };
  if (p.action === "none" || p.action === "greet") return { ...p, action: "answer", auto: f.mode !== "copilot", answer: true };
  return { ...p, answer: true };
}

function choose(f: Facts): Plan {
  const talk = f.mode !== "copilot"; // may send ordinary replies
  const money = f.mode === "auto"; // may also send quotes and confirm orders
  const plan = (action: Action, auto: boolean, reason: string | null = null, discount = 0): Plan => ({ action, auto: auto && !reason, reason, discount, sticky: false });
  const owner = (reason: string, action: Action = "hold", discount = 0) => plan(action, false, reason, discount);
  const rest = (reason: string): Plan => ({ ...owner(reason), rest: true });
  const serious = (reason: string, action: Action = "hold"): Plan => ({ ...owner(reason, action), sticky: true });

  if (f.secret) return serious("Shared a card, ID or one-time code. Handle this yourself");
  if (f.intent === "complaint") return serious("Is unhappy about something");
  if (f.intent === "cancel") return serious("Wants to cancel or get money back");
  if (f.intent === "person") return serious("Asked to talk to you");
  if (f.intent === "payment") return serious("Says they've paid. Check your account first", "paid");
  if (f.care >= ((f.separate ?? 0) >= 0.9 ? 0.8 : 0.7)) return serious("This looks sensitive");
  if (f.sure < 0.6) return owner("Not clear what they mean");

  // With two orders going, never put a change or a photo on the wrong one.
  if (f.older && f.photo) return owner(`Sent a photo or file. It may be for order ${f.older}`);
  if (f.older && (f.separate ?? 0) < 0.5 && (["details", "change", "discount", "other"].includes(f.intent) || (f.intent === "question" && f.gives))) return rest(`Wants to change order ${f.older}, which is already agreed`);

  const agreed = f.stage === "confirmed" || f.stage === "making" || f.stage === "ready";
  if ((agreed || f.stage === "quoted") && f.photo) return owner("Sent a photo or file. It may be artwork or payment proof");
  if (agreed && (["details", "change", "discount"].includes(f.intent) || (f.intent === "question" && f.gives))) return f.unclear ? owner(f.unclear) : rest("Wants to change or add to an agreed order");
  // A question that also brought new details goes on, so the order moves forward in the same reply.
  if (f.intent === "question" && (agreed || f.yours || !f.changed || f.askedTwice)) return plan("answer", talk);
  if (f.intent === "other") return owner("Not clear what they mean");
  if (agreed) return plan("none", true);
  if (f.intent === "chat") return f.first ? plan("greet", talk) : plan("none", true);

  if (f.intent === "accept" && f.sent) {
    if (f.sent.expired) return owner("Said yes to a quote that has expired");
    // Something about the order moved after the quote went out, so "yes" may not mean the same thing.
    if ((f.lines.length && key(f.lines) !== key(f.sent.lines)) || (f.due && f.due !== f.sent.due)) return owner("Said yes, but the order has changed since the quote");
    if (f.sure < 0.8) return owner("Seems to say yes to the quote. Please check", "accept");
    return plan("accept", money);
  }

  if (f.yours) return rest("You edited this order yourself, so check their new message");
  if (f.missing.length) return f.askedTwice ? owner(`Asked twice and still missing: ${f.missing.join(", ")}`, "ask") : plan("ask", talk);
  if (f.unclear) return owner(f.unclear);
  if (f.unpriced.length) return owner(`Not in your catalogue: ${f.unpriced.join(", ")}`);
  if (!f.lines.length) return owner("Nothing in your catalogue matches. Set a price");

  const full = sums(f.lines, f.rules), floor = lowest(f.lines, f.rules);
  let total = full.total;
  if (f.budget !== null && f.budget < total) {
    if (f.budget < floor) return owner(`Wants to pay ${rupees(f.budget)}. Your rules allow ${rupees(floor)} at the lowest`, "quote", Math.max(0, full.total - floor));
    total = f.budget;
  } else if (f.intent === "discount") {
    if (f.sent && f.sent.discount > 0) return owner("Wants a second discount");
    if (floor >= full.total) return owner("Wants a discount, but your rules leave no room", "quote");
    total = floor;
  }
  const discount = full.total - total;
  // Same quote again: they've already got it.
  if (f.sent && !f.sent.expired && f.sent.total === total && f.sent.due === f.due && key(f.sent.lines) === key(f.lines)) return f.intent === "discount" ? owner("Wants a lower price than your last quote") : f.changed ? plan("note", talk) : plan("none", true);
  // AI sometimes gets the year wrong, and few people order this far ahead.
  if (f.due && f.due > addDays(f.today, 365)) return owner(`The delivery date is over a year away: ${f.due.split("-").reverse().join("/")}. Check it first`, "quote", discount);
  const failed = checks(f.lines, f.rules, discount, f.due, f.today).find((c) => !c.ok);
  if (failed) return owner(failed.why!, "quote", discount);
  if (total > f.rules.approveAbove) return owner(`This quote is ${rupees(total)}, above your ${rupees(f.rules.approveAbove)} limit`, "quote", discount);
  return plan("quote", money, null, discount);
}

/* ---------- several orders at once ---------- */

/** One order out of a message that needs several. `product` is written from the catalogue names. */
export type Part = { product: string; due: string | null; address: string | null };
const same = (a: string | null, b: string | null) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
/** Parts for the same date and place are one order. */
export const apart = <T extends Part>(parts: T[]) => new Set(parts.map((p) => `${p.due}|${(p.address ?? "").trim().toLowerCase()}`)).size === parts.length;

/** Which existing order each part belongs to: its position in `orders`, or null for a new one. */
export function pair(parts: Part[], orders: Part[]): (number | null)[] {
  const scores = parts.flatMap((p, i) => orders.map((o, j) => ({ i, j, score: (same(p.product, o.product) ? 4 : 0) + (p.address && same(p.address, o.address) ? 2 : 0) + (p.due && p.due === o.due ? 2 : 0) + (i === j ? 1 : 0) })));
  const out: (number | null)[] = parts.map(() => null), used = new Set<number>();
  for (const { i, j } of scores.sort((a, b) => b.score - a.score)) if (out[i] === null && !used.has(j)) { out[i] = j; used.add(j); }
  return out;
}

/** One decision for several orders. Whatever needs the owner in one of them makes the whole reply wait. */
export function together(all: { name: string; plan: Plan }[]): Plan {
  const plans = all.map((x) => x.plan), sticky = plans.find((p) => p.sticky);
  if (sticky || plans.length === 1) return sticky ?? plans[0];
  const does = (a: Action) => plans.some((p) => p.action === a), every = (a: Action) => plans.every((p) => p.action === a);
  const reasons = all.filter((x) => x.plan.reason), one = new Set(reasons.map((x) => x.plan.reason)).size === 1;
  // Something missing is asked first. A quote goes out only once every order can have one.
  const action: Action = does("ask") ? "ask" : does("hold") ? "hold" : every("accept") ? "accept" : does("accept") ? "hold" : does("quote") ? "quote" : does("answer") ? "answer" : does("note") ? "note" : (plans.find((p) => p.action !== "none")?.action ?? "none");
  const reason = reasons.length ? (one && reasons.length === plans.length ? reasons[0].plan.reason : reasons.map((x) => `${x.name}: ${x.plan.reason}`).join(". ")) : does("accept") && !every("accept") ? "Said yes, but not every order is ready to confirm" : null;
  return { action, auto: !reason && plans.every((p) => p.auto), reason, discount: 0, sticky: false, ...(plans.some((p) => p.answer) ? { answer: true } : {}) };
}

/* ---------- what screens and the API share ---------- */

/** A message waiting for the owner. text is empty when Docket has nothing to suggest. */
export type Draft = { /** Waits for the owner even while Docket goes on answering questions. */ keep?: boolean; text: string; action: Action; quote: string | null; /** Other quotes in the same message, when the customer has several orders. */ also?: string[]; /** Null when it only waits because of the mode. */ reason: string | null; sticky: boolean; /** Questions the owner is asked to answer. */ open?: string[]; at: string };
export type HistoryItem = { id: string; who: "docket" | "you" | "customer"; what: string; at: string };
export type Quote = { id: string; order_id: string; revision: number; status: "draft" | "sent" | "accepted" | "replaced"; lines: Line[]; discount: number; delivery: number; total: number; cost: number; due: string | null; sent_at: string | null };
export type Task = { id: string; title: string; due: string; done: boolean };
/** The most the shop's notes can hold. */
export const MAX_NOTES = 4000;
/** A lower price is agreed with one customer. Saved to the notes, it would be offered to everyone. */
export const canRemember = (question: string) => !/discount|\bless\b|lower|cheap|reduce|best price|last price|bargain/i.test(question);
/** The owner's answers as lines for the shop's notes. The question is kept, so a plain "yes" still means something later. */
export const toNotes = (open: string[], answers: string[]) =>
  open.flatMap((q, i) => { const a = (answers[i] ?? "").replace(/\s+/g, " ").trim(); return a && canRemember(q) ? [`Q: ${q}? A: ${a}`] : []; }).join("\n");
export type Settings = { mode: Mode; rules: Rules; about: string; canAi: boolean };
export const QUOTE_DAYS = 7;
