// Deterministic pricing, combination and rules engine.
// AI decides *what the customer means*; this file decides *what it costs* and *whether it's allowed*.

import { TODAY, daysBetween } from "../dates";
import { friendlyPrice, inr } from "../format";
import type { Product, Quote, QuoteItem, Requirements, Rules } from "../types";

export const FILLER_ID = "p25"; // demo catalogue's filler; real catalogues use any product in the "filler" category

/** The product used to top a box up to the requested count: the demo filler, else the cheapest "filler" product. */
export function pickFiller(products: Product[]): Product | undefined {
  return products.find((p) => p.id === FILLER_ID) ?? products.filter((p) => p.active && p.category === "filler").sort((a, b) => a.cost - b.cost)[0];
}
export const isFillerId = (id: string, products: Product[]) => id === FILLER_ID || products.find((p) => p.id === id)?.category === "filler";

export type Line = { item: QuoteItem; product: Product; unitCost: number; cost: number; unitValue: number };
export type Calc = {
  lines: Line[];
  itemCount: number;
  itemsCost: number;
  box: number;
  wrap: number;
  shipping: number;
  labour: number;
  overhead: number;
  totalCost: number;
  listPrice: number;
  discount: number;
  finalPrice: number;
  profit: number;
  margin: number; // %
  retailValue: number; // what items would cost the customer bought separately
};

const byId = (products: Product[]) => new Map(products.map((p) => [p.id, p]));

export function overheadFor(count: number, packaging: "standard" | "premium", wrapped: boolean, rules: Rules) {
  const box = packaging === "premium" ? rules.premiumBoxCost : rules.standardBoxCost;
  const wrap = wrapped ? rules.wrapPerItem * count : 0;
  const shipping = rules.shippingCost;
  const labour = rules.labourBase + rules.labourPerItem * count;
  return { box, wrap, shipping, labour, overhead: box + wrap + shipping + labour };
}

export function calcQuote(q: Pick<Quote, "items" | "packaging" | "individuallyWrapped" | "price" | "discountPct">, products: Product[], rules: Rules): Calc {
  const map = byId(products);
  const lines: Line[] = [];
  for (const item of q.items) {
    const product = map.get(item.productId);
    if (!product || item.customerStatus === "rejected") continue;
    lines.push({ item, product, unitCost: product.cost, cost: product.cost * item.qty, unitValue: product.price });
  }
  const itemCount = lines.reduce((s, l) => s + l.item.qty, 0);
  const itemsCost = lines.reduce((s, l) => s + l.cost, 0);
  const o = overheadFor(itemCount, q.packaging, q.individuallyWrapped, rules);
  const totalCost = itemsCost + o.overhead;
  const discount = Math.round((q.price * q.discountPct) / 100);
  const finalPrice = q.price - discount;
  const profit = finalPrice - totalCost;
  return {
    lines,
    itemCount,
    itemsCost,
    ...o,
    totalCost,
    listPrice: q.price,
    discount,
    finalPrice,
    profit,
    margin: finalPrice > 0 ? (profit / finalPrice) * 100 : 0,
    retailValue: lines.reduce((s, l) => s + l.unitValue * l.item.qty, 0),
  };
}

/** Lowest price that still meets the margin floor for a given cost. */
export const floorPrice = (totalCost: number, minMargin: number) => Math.ceil(totalCost / (1 - minMargin / 100));

/* ------------------------------------------------------------------ */
/* Rules check                                                          */
/* ------------------------------------------------------------------ */

export type RuleCheck = { id: string; label: string; ok: boolean; detail: string; blocking?: boolean; approval?: boolean };

export function checkRules(calc: Calc, q: Pick<Quote, "discountPct">, req: Requirements | undefined, rules: Rules): RuleCheck[] {
  const out: RuleCheck[] = [];
  out.push({
    id: "margin",
    label: `Margin at least ${rules.minMargin}%`,
    ok: calc.margin >= rules.minMargin,
    detail: `${calc.margin.toFixed(1)}% · lowest allowed price ${inr(floorPrice(calc.totalCost, rules.minMargin))}`,
    blocking: true,
  });
  out.push({
    id: "discount",
    label: `Discount within ${rules.maxAutoDiscount}%`,
    ok: q.discountPct <= rules.maxAutoDiscount,
    detail: q.discountPct ? `${q.discountPct}% (${inr(calc.discount)})` : "No discount",
    approval: true,
  });
  out.push({ id: "min", label: `Order value above ${inr(rules.minOrderValue)}`, ok: calc.finalPrice >= rules.minOrderValue, detail: inr(calc.finalPrice), blocking: true });
  if (req?.budget) {
    out.push({ id: "budget", label: "Within customer's budget", ok: calc.finalPrice <= req.budget, detail: `Budget ${inr(req.budget)}` });
  }
  const outOfStock = calc.lines.filter((l) => l.item.qty > l.product.stock);
  out.push({
    id: "stock",
    label: "All items in stock",
    ok: outOfStock.length === 0,
    detail: outOfStock.length ? outOfStock.map((l) => `${l.product.name} (${l.product.stock} left)`).join(", ") : "Stock reserved on approval",
    blocking: true,
  });
  const maxLead = Math.max(0, ...calc.lines.map((l) => l.product.leadDays));
  if (req?.deliverBy) {
    const days = daysBetween(TODAY, req.deliverBy);
    const need = Math.max(rules.prepDays, maxLead + 2);
    out.push({
      id: "time",
      label: "Prep time fits delivery date",
      ok: days >= need,
      detail: days < rules.noRushDays ? `Only ${days} days. Never guarantee under ${rules.noRushDays} days` : `${days} days available, ${need} needed`,
      blocking: days < rules.noRushDays,
      approval: days >= rules.noRushDays && days < need,
    });
  } else {
    out.push({ id: "time", label: "Delivery date confirmed", ok: false, detail: req?.deliverByText ? `Only “${req.deliverByText}”. Ask for exact date` : "Ask for the date", approval: false });
  }
  if (calc.finalPrice > rules.approvalAbove) {
    out.push({ id: "big", label: `Orders above ${inr(rules.approvalAbove)} need owner approval`, ok: false, detail: inr(calc.finalPrice), approval: true });
  }
  return out;
}

export function sendDecision(checks: RuleCheck[], mode: Rules["mode"]) {
  const blocking = checks.filter((c) => !c.ok && c.blocking);
  const approvals = checks.filter((c) => !c.ok && c.approval);
  if (blocking.length) return { canSend: false, auto: false, reason: blocking[0].label + " fails" };
  if (approvals.length) return { canSend: true, auto: false, reason: approvals[0].label };
  if (mode !== "autopilot") return { canSend: true, auto: false, reason: "Quotes need your approval in " + (mode === "copilot" ? "Copilot" : "Semi-auto") + " mode" };
  return { canSend: true, auto: true, reason: "Within all rules" };
}

/* ------------------------------------------------------------------ */
/* Combination builder                                                  */
/* ------------------------------------------------------------------ */

export type Style = "balanced" | "romantic" | "personalised" | "premium" | "fun";
export const STYLE_LABEL: Record<Style, string> = { balanced: "Recommended", romantic: "Romantic", personalised: "Personalised", premium: "Premium essentials", fun: "Fun & quirky" };

const LIKE_TAGS: Record<string, string[]> = {
  cricket: ["cricket", "sports"],
  sports: ["sports"],
  perfume: ["perfume"],
  wallet: ["wallet"],
  watch: ["watch"],
  romantic: ["romantic"],
  chocolate: ["sweet"],
  sweets: ["sweet"],
  coffee: ["food"],
  plants: ["home"],
  music: ["romantic"],
  tshirt: ["clothing"],
  clothes: ["clothing"],
  jewellery: ["jewellery"],
  photos: ["personalised"],
};
const MALE = ["husband", "boyfriend", "father", "dad", "papa", "brother", "bhai", "him"];
const FEMALE = ["wife", "girlfriend", "mother", "mom", "mummy", "sister", "behen", "her"];

function score(p: Product, req: Requirements, style: Style) {
  let s = 0;
  if (req.include.includes(p.id)) s += 10;
  for (const like of req.likes) {
    const tags = LIKE_TAGS[like] ?? [like];
    if (tags.some((t) => p.tags.includes(t)) || p.name.toLowerCase().includes(like)) s += 3;
  }
  if (req.personalisation && p.category === "personalised") s += 1.5;
  const rec = (req.recipient ?? "").toLowerCase();
  if (MALE.some((m) => rec.includes(m)) && p.tags.includes("men")) s += 1.2;
  if (FEMALE.some((m) => rec.includes(m)) && p.tags.includes("women")) s += 1.2;
  if (["husband", "wife", "boyfriend", "girlfriend"].some((m) => rec.includes(m)) && p.tags.includes("romantic")) s += 1;
  if (style === "romantic" && p.tags.includes("romantic")) s += 2.5;
  if (style === "personalised" && p.category === "personalised") s += 2.5;
  if (style === "premium" && p.tags.includes("premium")) s += 2.5;
  if (style === "fun" && p.tags.includes("fun")) s += 2.5;
  return s;
}

export type Combo = { items: QuoteItem[]; price: number; feasible: boolean; label: string; style: Style; targetMargin: number };

export function buildCombination(req: Requirements, products: Product[], rules: Rules, style: Style = "balanced", priceOverride?: number): Combo {
  const count = Math.max(1, req.quantity ?? 10);
  const price = priceOverride ?? friendlyPrice(req.budget ?? count * 160);
  const packaging = req.packaging ?? (req.individuallyWrapped ? "premium" : "standard");
  const o = overheadFor(count, packaging, !!req.individuallyWrapped, rules);
  const buffer = { balanced: 4, romantic: 6, personalised: 2, premium: 5, fun: 4 }[style];
  const targetMargin = rules.minMargin + buffer;
  const budgetForItems = price * (1 - targetMargin / 100) - o.overhead;
  const pool = products
    .filter((p) => p.active && (p.category === "gift" || p.category === "personalised") && p.stock > 0 && !req.exclude.includes(p.id))
    .map((p) => ({ p, s: score(p, req, style) }))
    .sort((a, b) => b.s - a.s || b.p.cost - a.p.cost);
  // No filler in the catalogue: top up with the cheapest gift instead.
  const filler = pickFiller(products) ?? [...pool].sort((a, b) => a.p.cost - b.p.cost)[0]?.p;
  if (!filler) return { items: [], price, feasible: false, label: STYLE_LABEL[style], style, targetMargin };

  const picked: Product[] = [];
  let spent = 0;
  const heroCap = Math.min(count, Math.max(4, Math.round(count * 0.45)));
  for (const { p } of pool) {
    if (picked.length >= heroCap) break;
    if (p.id === filler.id) continue;
    const slotsAfter = count - picked.length - 1;
    if (spent + p.cost + slotsAfter * filler.cost <= budgetForItems) {
      picked.push(p);
      spent += p.cost;
    }
  }
  const fillers = count - picked.length;
  const items: QuoteItem[] = picked.map((p) => ({ productId: p.id, qty: 1, note: req.include.includes(p.id) ? "requested" : undefined }));
  if (fillers > 0) items.push({ productId: filler.id, qty: fillers });
  return { items, price, feasible: spent + fillers * filler.cost <= budgetForItems + 1, label: STYLE_LABEL[style], style, targetMargin };
}

/* ------------------------------------------------------------------ */
/* Margin optimiser: "Increase my margin to 35% without removing X"     */
/* ------------------------------------------------------------------ */

export type Change = { from: string; to: string; saving: number };

export function optimiseMargin(
  q: Quote,
  target: number,
  products: Product[],
  rules: Rules,
  protect: (p: Product) => boolean = (p) => p.category === "personalised",
): { quote: Quote; changes: Change[]; reached: boolean; calc: Calc } {
  const map = byId(products);
  let items = q.items.map((i) => ({ ...i }));
  const changes: Change[] = [];
  const tried = new Set<string>();
  for (let guard = 0; guard < 40; guard++) {
    const calc = calcQuote({ ...q, items }, products, rules);
    if (calc.margin >= target) return { quote: { ...q, items }, changes, reached: true, calc };
    const candidates = items
      .map((i) => ({ i, p: map.get(i.productId)! }))
      .filter(({ i, p }) => p && !isFillerId(p.id, products) && !protect(p) && !tried.has(i.productId) && i.customerStatus !== "rejected")
      .sort((a, b) => b.p.cost - a.p.cost);
    const top = candidates[0];
    if (!top) break;
    tried.add(top.p.id);
    const inQuote = new Set(items.map((i) => i.productId));
    const alt = products
      .filter((p) => p.active && p.stock > 0 && !inQuote.has(p.id) && p.cost < top.p.cost && p.category === top.p.category && p.tags.some((t) => top.p.tags.includes(t)))
      .sort((a, b) => b.cost - a.cost)[0];
    const replacement = alt ?? pickFiller(products);
    if (!replacement) break;
    items = items.flatMap((i) => (i.productId === top.p.id ? (i.qty > 1 ? [{ ...i, qty: i.qty - 1 }] : []) : [i]));
    const existing = items.find((i) => i.productId === replacement.id);
    if (existing) existing.qty += 1;
    else items.push({ productId: replacement.id, qty: 1, note: "substituted" });
    changes.push({ from: top.p.name, to: isFillerId(replacement.id, products) ? "a smaller gift" : replacement.name, saving: top.p.cost - replacement.cost });
  }
  const calc = calcQuote({ ...q, items }, products, rules);
  return { quote: { ...q, items }, changes, reached: calc.margin >= target, calc };
}

/* ------------------------------------------------------------------ */
/* Budget revision: "Customer reduced the budget to ₹4,000"             */
/* ------------------------------------------------------------------ */

export function reviseForBudget(q: Quote, req: Requirements, newBudget: number, products: Product[], rules: Rules) {
  const map = byId(products);
  const keep = q.items.filter((i) => map.get(i.productId)?.category === "personalised").map((i) => i.productId);
  const combo = buildCombination({ ...req, budget: newBudget, include: Array.from(new Set([...req.include, ...keep])) }, products, rules, "balanced");
  const before = new Set(q.items.map((i) => i.productId));
  const after = new Set(combo.items.map((i) => i.productId));
  const removed = [...before].filter((id) => !after.has(id) && !isFillerId(id, products)).map((id) => map.get(id)?.name ?? id);
  const added = [...after].filter((id) => !before.has(id) && !isFillerId(id, products)).map((id) => map.get(id)?.name ?? id);
  const quote: Quote = { ...q, items: combo.items, price: combo.price, discountPct: 0 };
  return { quote, removed, added, kept: keep.map((id) => map.get(id)?.name ?? id), calc: calcQuote(quote, products, rules) };
}

/* ------------------------------------------------------------------ */
/* Negotiation assistant                                                */
/* ------------------------------------------------------------------ */

export type Negotiation = {
  kind: "accept" | "discount" | "swap" | "counter";
  price: number;
  discountPct: number;
  changes: Change[];
  quote: Quote;
  calc: Calc;
  needsApproval: boolean;
  message: string;
  rationale: string;
};

export function negotiate(q: Quote, ask: number, products: Product[], rules: Rules): Negotiation {
  const base = calcQuote(q, products, rules);
  if (ask >= base.finalPrice) {
    return { kind: "accept", price: base.finalPrice, discountPct: q.discountPct, changes: [], quote: q, calc: base, needsApproval: false, message: `Great news, we can do it at ${inr(base.finalPrice)} as quoted! 🎁`, rationale: "Customer's ask is at or above the current price." };
  }
  const discountPct = Math.ceil(((q.price - ask) / q.price) * 100);
  const withDiscount: Quote = { ...q, discountPct };
  const dCalc = calcQuote(withDiscount, products, rules);
  if (discountPct <= rules.maxAutoDiscount && dCalc.margin >= rules.minMargin) {
    return {
      kind: "discount",
      price: dCalc.finalPrice,
      discountPct,
      changes: [],
      quote: withDiscount,
      calc: dCalc,
      needsApproval: false,
      message: `We can do a special ${discountPct}% off. Your box comes to ${inr(dCalc.finalPrice)}, same items, same wrapping. Shall I confirm it?`,
      rationale: `A ${discountPct}% discount is within your ${rules.maxAutoDiscount}% limit and keeps a ${dCalc.margin.toFixed(1)}% margin.`,
    };
  }
  // Re-shape the box at the asked price, protecting personalised items
  const atAsk: Quote = { ...q, price: ask, discountPct: 0 };
  const opt = optimiseMargin(atAsk, rules.minMargin + 1, products, rules);
  if (opt.reached) {
    const swaps = opt.changes.slice(0, 3).map((c) => `${c.from} → ${c.to}`);
    return {
      kind: "swap",
      price: ask,
      discountPct: 0,
      changes: opt.changes,
      quote: opt.quote,
      calc: opt.calc,
      needsApproval: false,
      message: `We can accommodate your ${inr(ask)} budget by swapping ${opt.changes.length} item${opt.changes.length > 1 ? "s" : ""} for lovely alternatives, while keeping all the personalised gifts and the individual wrapping. ${swaps.length ? "Changes: " + swaps.join(", ") + "." : ""}`,
      rationale: `Keeps a ${opt.calc.margin.toFixed(1)}% margin without a discount.`,
    };
  }
  const counter = friendlyPrice(floorPrice(base.totalCost, rules.minMargin) + 99);
  const cQuote: Quote = { ...q, price: counter, discountPct: 0 };
  return {
    kind: "counter",
    price: counter,
    discountPct: 0,
    changes: [],
    quote: cQuote,
    calc: calcQuote(cQuote, products, rules),
    needsApproval: true,
    message: `The best we can do for this box is ${inr(counter)}. Everything is personalised and hand-wrapped. Or we can put together a smaller box within ${inr(ask)}. Would you like to see it?`,
    rationale: `${inr(ask)} would break your ${rules.minMargin}% margin floor even after substitutions. Needs your call.`,
  };
}

/* ------------------------------------------------------------------ */
/* Missing information                                                  */
/* ------------------------------------------------------------------ */

export type MissingField = { key: keyof Requirements | "photos" | "size"; label: string; why: string };

export function missingInfo(req: Requirements, items: QuoteItem[] = [], products: Product[] = []): MissingField[] {
  const map = byId(products);
  const out: MissingField[] = [];
  if (!req.quantity) out.push({ key: "quantity", label: "Number of gifts", why: "needed to build the box" });
  if (!req.budget) out.push({ key: "budget", label: "Budget", why: "needed to price the box" });
  if (!req.deliverBy) out.push({ key: "deliverBy", label: req.deliverByText ? `Exact date (said “${req.deliverByText}”)` : "Delivery date", why: "plan production backwards" });
  if (!req.pin) out.push({ key: "pin", label: "PIN code", why: "shipping cost & time" });
  if (!req.address) out.push({ key: "address", label: "Delivery address", why: "to deliver the box" });
  const ps = items.map((i) => map.get(i.productId)).filter(Boolean) as Product[];
  if (ps.some((p) => p.needsPhoto) && (req.photosReceived ?? 0) < 2) out.push({ key: "photos", label: "Photographs", why: "for personalised items" });
  if (ps.some((p) => p.needsSize) && !req.sizes) out.push({ key: "size", label: "Clothing size", why: "for the T-shirt" });
  if (req.personalisation && !req.recipientName) out.push({ key: "recipientName", label: "Recipient's name", why: "for engraving & prints" });
  if (req.personalisation && !req.message) out.push({ key: "message", label: "Personal message", why: "for the card" });
  return out;
}
