// Domain commands, shared by the browser and the server.
// message in → understand → update order (with history & conflicts) → draft reply → rules decide auto-send.
//
// Every exported command mutates the State passed to runCommand(). The browser runs them for instant
// feedback; the live server runs the same command on the stored workspace, so both agree. Commands
// must only use the draft, the clock in ./dates and the injected helpers below (no window, no fetch).

import { LIVE_CLOCK, NOW, TODAY, addDays, daysBetween, fmtDate, tickClock } from "./dates";
import { extract as rawExtract, extractConversation as rawExtractConversation, PRODUCT_WORDS, type Extraction } from "./engine/extract";
import { orderFinancials } from "./engine/metrics";
import { buildCombination, calcQuote, checkRules, missingInfo, negotiate, sendDecision, isFillerId, pickFiller, type Style } from "./engine/pricing";
import { generateTasks } from "./engine/production";
import * as R from "./engine/replies";
import { answer } from "./engine/assistant";
import { friendlyPrice, inr } from "./format";
import type { Channel, Conflict, Customer, Enquiry, Lang, Message, Product, Quote, Requirements, Rules, State, Task } from "./types";

/* ------------------------------------------------------------------ */
/* Runner and injected helpers                                          */
/* ------------------------------------------------------------------ */

let current: State | null = null;
/** Inside a command: apply fn to the draft being changed. */
function mutate(fn: (draft: State) => void) {
  if (!current) throw new Error("Command run outside runCommand()");
  fn(current);
}
export const newId = (draft: State, prefix: string) => `${prefix}${++draft.seq}`;

type Links = { quote: (token: string) => string; pay: (orderId: string, token: string) => string; token: () => string };
let links: Links = {
  quote: (t) => `docket.in/q/${t}`,
  pay: (_orderId, token) => `docket.in/q/${token}#pay`,
  token: () => Math.random().toString(36).slice(2, 8),
};
/** The live server swaps in real links and unguessable tokens. */
export function configureCommands(next: Partial<Links>) {
  links = { ...links, ...next };
}

const label = (s: State, id: string) => s.products.find((p) => p.id === id)?.name ?? id;
const enquiryOf = (s: State, convId: string) => s.enquiries.find((e) => e.convId === convId);
const quoteLink = (q: Quote) => links.quote(q.token);
const latestQuote = (s: State, e: Enquiry) => s.quotes.filter((q) => e.quoteIds.includes(q.id) && q.status !== "superseded").at(-1);
const nowPlus = (min: number) => {
  const [h, m] = NOW.slice(11).split(":").map(Number);
  const t = h * 60 + m + min;
  return `${TODAY}T${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
let clock = 0;
const stamp = () => {
  if (LIVE_CLOCK) { tickClock(); return NOW; }
  return nowPlus(++clock);
};

/* ------------------------------------------------------------------ */
/* Matching mentioned items to this business's own catalogue             */
/* ------------------------------------------------------------------ */

// The extractor knows product words ("mug", "watch") and maps them to the demo catalogue's ids.
// For any other catalogue, map each word to the business's own product with a matching name or tag.
function resolveIds(s: State, ids: string[]) {
  const out: string[] = [];
  for (const id of ids) {
    if (s.products.some((p) => p.id === id)) { out.push(id); continue; }
    const re = PRODUCT_WORDS.find(([, pid]) => pid === id)?.[0];
    const match = re && s.products.find((p) => p.active && (re.test(p.name.toLowerCase()) || p.tags.some((t) => re.test(t))));
    if (match && !out.includes(match.id)) out.push(match.id);
  }
  return out;
}
const withCatalogue = (s: State, x: Extraction): Extraction => ({ ...x, add: resolveIds(s, x.add), remove: resolveIds(s, x.remove) });
const extract = (text: string, s?: State) => (s ? withCatalogue(s, rawExtract(text)) : rawExtract(text));
const extractConversation = (raw: string, s: State) => withCatalogue(s, rawExtractConversation(raw));

/* ------------------------------------------------------------------ */
/* Applying an extraction to an enquiry: revisions + conflicts          */
/* ------------------------------------------------------------------ */

const FIELD_LABEL: Partial<Record<keyof Requirements, string>> = {
  occasion: "Occasion", recipient: "Recipient", quantity: "Quantity", budget: "Budget", packaging: "Packaging", individuallyWrapped: "Individually wrapped",
  location: "Location", pin: "PIN code", address: "Address", deliverBy: "Deliver by", deliverByText: "Delivery (approx.)", personalisation: "Personalisation", sizes: "Size", language: "Language",
};
const show = (k: string, v: unknown) => (v === undefined || v === null || v === "" ? "-" : k === "budget" ? inr(Number(v)) : k === "deliverBy" ? fmtDate(String(v)) : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));

export function applyExtraction(s: State, e: Enquiry, x: Extraction, source: string, rules: Rules): string[] {
  const changes: string[] = [];
  for (const [k, v] of Object.entries(x.req) as [keyof Requirements, unknown][]) {
    if (v === undefined || k === "likes" || k === "include" || k === "exclude") continue;
    const prev = e.req[k];
    if (JSON.stringify(prev) === JSON.stringify(v)) continue;
    (e.req as Record<string, unknown>)[k] = v;
    if (FIELD_LABEL[k]) {
      e.revisions.push({ id: newId(s, "r"), at: stamp(), field: FIELD_LABEL[k]!, from: show(k, prev), to: show(k, v), source });
      if (prev !== undefined) changes.push(`${FIELD_LABEL[k]} → ${show(k, v)}`);
    }
    // Conflicts worth flagging for the owner
    if (k === "deliverBy" && typeof v === "string") {
      const days = daysBetween(TODAY, v);
      if (days < rules.prepDays) {
        e.conflicts.push({ id: newId(s, "x"), at: stamp(), field: "Deliver by", message: `New date ${fmtDate(v)} is ${days} day(s) away, under your ${rules.prepDays}-day prep time${days < rules.noRushDays ? ` and ${rules.noRushDays}-day no-rush rule` : ""}.`, options: prev ? [`Keep ${show("deliverBy", prev)} and explain`, "Accept with a rush fee", "Offer a ready-stock box"] : ["Explain earliest possible date", "Accept with a rush fee", "Offer a ready-stock box"] });
      }
    }
    if (k === "budget" && typeof prev === "number" && typeof v === "number" && v < prev && ["quoted", "confirmed"].includes(e.stage)) {
      e.conflicts.push({ id: newId(s, "x"), at: stamp(), field: "Budget", message: `Budget dropped from ${inr(prev)} to ${inr(v)} after a quote was ${e.stage === "confirmed" ? "accepted" : "sent"}.`, options: ["Revise the box to fit", "Keep the original quote", "Offer a discount within rules"] });
    }
  }
  if (x.req.likes?.length) e.req.likes = Array.from(new Set([...e.req.likes, ...x.req.likes]));
  for (const id of x.remove) {
    if (!e.req.exclude.includes(id)) {
      e.req.exclude.push(id);
      e.req.include = e.req.include.filter((i) => i !== id);
      e.revisions.push({ id: newId(s, "r"), at: stamp(), field: "Items", from: label(s, id), to: "removed", source });
      changes.push(`${label(s, id)} removed`);
    }
  }
  for (const id of x.add) {
    if (e.req.exclude.includes(id) && !x.remove.includes(id)) {
      e.conflicts.push({ id: newId(s, "x"), at: stamp(), field: "Items", message: `${label(s, id)} was removed earlier but is now requested again.`, options: ["Add it back", "Keep it removed"] });
      continue;
    }
    if (!e.req.include.includes(id)) {
      e.req.include.push(id);
      e.revisions.push({ id: newId(s, "r"), at: stamp(), field: "Items", from: "-", to: `${label(s, id)} added`, source });
      changes.push(`${label(s, id)} added`);
    }
  }
  e.updatedAt = stamp();
  return changes;
}

/** Apply include/exclude to the current quote (swap removed items for requested ones). */
function applyItemsToQuote(s: State, q: Quote, e: Enquiry) {
  const items = q.items.filter((i) => !e.req.exclude.includes(i.productId));
  const removedCount = q.items.length - items.length;
  for (const id of e.req.include) {
    if (!items.some((i) => i.productId === id)) items.splice(Math.max(0, items.length - 1), 0, { productId: id, qty: 1, note: "requested" });
  }
  // keep total gift count stable by adjusting fillers
  const target = e.req.quantity ?? q.items.reduce((a, i) => a + i.qty, 0);
  const nonFiller = items.filter((i) => !isFillerId(i.productId, s.products)).reduce((a, i) => a + i.qty, 0);
  const fillerId = pickFiller(s.products)?.id;
  const filler = items.find((i) => i.productId === fillerId);
  if (filler) filler.qty = Math.max(0, target - nonFiller);
  q.items = items.filter((i) => i.qty > 0);
  return removedCount;
}

function pushMessage(s: State, m: Omit<Message, "id">) {
  const msg = { ...m, id: newId(s, "m") };
  s.messages.push(msg);
  return msg;
}

function draftOrSend(s: State, convId: string, text: string, opts: { needsApproval?: string; kind?: "reply" | "quote" | "money" } = {}) {
  const conv = s.conversations.find((c) => c.id === convId)!;
  const mode = s.rules.mode;
  const autoAllowed =
    !conv.aiPaused && !conv.takenOver && s.rules.autoReply &&
    (opts.kind === "money" ? mode === "autopilot" && !opts.needsApproval : opts.kind === "quote" ? mode === "autopilot" && !opts.needsApproval : mode !== "copilot" && !opts.needsApproval);
  return pushMessage(s, { convId, from: "ai", kind: "text", text, at: stamp(), status: autoAllowed ? "sent" : "draft", needsApproval: autoAllowed ? undefined : opts.needsApproval ?? (mode === "copilot" ? "Copilot mode: every reply waits for you" : opts.kind === "quote" || opts.kind === "money" ? "Quotes & payment links need approval in this mode" : "Paused") });
}

/* ------------------------------------------------------------------ */
/* Incoming customer message                                            */
/* ------------------------------------------------------------------ */

export function receiveCustomerMessage(convId: string, text: string, kind: Message["kind"] = "text", meta: { externalId?: string; attachmentName?: string } = {}) {
  mutate((s) => {
    const conv = s.conversations.find((c) => c.id === convId)!;
    const cust = s.customers.find((c) => c.id === conv.customerId)!;
    const x = extract(text, s);
    pushMessage(s, { convId, from: "customer", kind, text, at: stamp(), intents: x.intents, ...meta });
    conv.unread += 1;
    conv.lastInboundAt = stamp();
    let e = enquiryOf(s, convId);
    if (!e) {
      e = { id: newId(s, "e"), customerId: cust.id, convId, channel: conv.channel, title: "New enquiry", stage: "new", req: { likes: [], include: [], exclude: [], language: x.language }, revisions: [], conflicts: [], quoteIds: [], createdAt: stamp(), updatedAt: stamp() };
      s.enquiries.push(e);
      conv.enquiryId = e.id;
    }
    const lang: Lang = e.req.language ?? x.language;
    const changes = applyExtraction(s, e, x, kind === "voice" ? "voice note" : "message", s.rules);
    if (e.title === "New enquiry" && (e.req.quantity || e.req.occasion)) e.title = [e.req.quantity ? `${e.req.quantity} gifts` : "", e.req.occasion ? `for ${e.req.occasion.toLowerCase()}` : "", e.req.recipient ? `(${e.req.recipient.toLowerCase()})` : ""].filter(Boolean).join(" ");

    // Payment claim: record, never mark paid on words alone
    if (x.intents.includes("payment_claim")) {
      const order = s.orders.find((o) => o.enquiryId === e!.id);
      if (order) {
        const f = orderFinancials(s, order);
        s.payments.push({ id: newId(s, "pay"), orderId: order.id, amount: x.paymentAmount ?? f.advanceDue, kind: f.paid ? "balance" : "advance", method: "upi", status: "claimed", at: stamp(), screenshot: kind === "image" });
      }
      draftOrSend(s, convId, R.paymentClaimReceived(x.paymentAmount, lang));
      return;
    }
    if (x.intents.includes("delivery_enquiry")) {
      const order = s.orders.find((o) => o.enquiryId === e!.id);
      if (order) draftOrSend(s, convId, R.deliveryStatus(order.id, order.status.replace(/_/g, " "), order.shipment?.eta ?? order.deliverBy, lang));
      else draftOrSend(s, convId, R.generic(lang));
      return;
    }
    if (x.intents.includes("negotiation") && x.askPrice) {
      const q = latestQuote(s, e);
      if (q) {
        const n = negotiate(q, x.askPrice, s.products, s.rules);
        draftOrSend(s, convId, n.message, { kind: "quote", needsApproval: n.needsApproval ? `Counter-offer below your margin floor: ${n.rationale}` : `Negotiation: ${n.rationale}` });
        return;
      }
    }
    if (x.intents.includes("confirmation")) {
      const q = latestQuote(s, e);
      if (q && q.status === "sent") {
        acceptQuoteDraft(s, q.id);
        return;
      }
    }

    // Modifications to an existing quote
    const q = latestQuote(s, e);
    if (q && changes.length && (x.add.length || x.remove.length || x.req.quantity || x.req.budget)) {
      const nq: Quote = { ...structuredClone(q), id: newId(s, "q"), version: q.version + 1, status: "draft", createdAt: stamp() };
      applyItemsToQuote(s, nq, e);
      if (x.req.budget) nq.price = friendlyPrice(x.req.budget);
      const calc = calcQuote(nq, s.products, s.rules);
      const checks = checkRules(calc, nq, e.req, s.rules);
      const d = sendDecision(checks, s.rules.mode);
      q.status = "superseded";
      nq.status = d.auto ? "sent" : "awaiting_approval";
      if (d.auto) nq.sentAt = stamp();
      s.quotes.push(nq);
      e.quoteIds.push(nq.id);
      const msg = R.changeAck(changes, calc.finalPrice, lang);
      draftOrSend(s, convId, msg, { kind: "quote", needsApproval: d.auto ? undefined : `${d.reason} · margin ${calc.margin.toFixed(1)}%` });
      return;
    }

    // New enquiry: ask for what's missing, or prepare a quote
    const miss = missingInfo(e.req).filter((m) => ["quantity", "budget", "deliverBy", "pin"].includes(m.key));
    if (miss.length) {
      e.stage = e.stage === "new" && (e.req.quantity || e.req.budget) ? "collecting" : e.stage;
      draftOrSend(s, convId, R.askMissing(miss, lang, cust.name.split(" ")[0]));
      return;
    }
    if (!q && s.rules.autoQuote) {
      const nq = createQuoteDraft(s, e, "balanced");
      const calc = calcQuote(nq, s.products, s.rules);
      const d = sendDecision(checkRules(calc, nq, e.req, s.rules), s.rules.mode);
      if (d.auto) { nq.status = "sent"; nq.sentAt = stamp(); e.stage = "quoted"; }
      const highlights = nq.items.filter((i) => !isFillerId(i.productId, s.products)).slice(0, 4).map((i) => label(s, i.productId).toLowerCase());
      draftOrSend(s, convId, R.quoteReady(calc.itemCount, calc.finalPrice, highlights, quoteLink(nq), lang), { kind: "quote", needsApproval: d.auto ? undefined : d.reason });
      return;
    }
    draftOrSend(s, convId, R.generic(lang));
  });
}

/* ------------------------------------------------------------------ */
/* Enquiries                                                            */
/* ------------------------------------------------------------------ */

export function createEnquiryFromPaste(raw: string, customerName: string, channel: Channel) {
  let enquiryId = "";
  mutate((s) => {
    const x = extractConversation(raw, s);
    const cust = { id: newId(s, "c"), name: customerName || "New customer", language: x.language };
    s.customers.push(cust);
    const conv = { id: newId(s, "v"), customerId: cust.id, channel, aiPaused: false, takenOver: false, unread: 0, enquiryId: "" };
    s.conversations.push(conv);
    const lines = raw.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const mine = /^(me|tadaa|you|business|shop)\s*:/i.test(line.replace(/^\[?[\d/:,\s]+(am|pm)?\]?\s*-?\s*/i, ""));
      const text = line.replace(/^\[?[\d/:,\s]+(am|pm)?\]?\s*-?\s*/i, "").replace(/^[^:]{1,25}:\s*/, "");
      pushMessage(s, { convId: conv.id, from: mine ? "owner" : "customer", kind: "text", text, at: stamp(), intents: mine ? undefined : extract(text).intents, status: mine ? "sent" : undefined, delivery: mine ? { status: "imported" } : undefined });
    }
    const req: Requirements = { likes: [], include: [], exclude: [], ...x.req, language: x.language } as Requirements;
    req.include = x.add;
    req.exclude = x.remove;
    const e: Enquiry = {
      id: newId(s, "e"), customerId: cust.id, convId: conv.id, channel, title: [req.quantity ? `${req.quantity} gifts` : "Custom order", req.occasion ? `· ${req.occasion}` : "", req.recipient ? `for ${req.recipient.toLowerCase()}` : ""].filter(Boolean).join(" "),
      stage: missingInfo(req).some((m) => ["quantity", "budget", "deliverBy"].includes(m.key)) ? "collecting" : "new",
      req, revisions: Object.entries(x.req).filter(([k]) => FIELD_LABEL[k as keyof Requirements]).map(([k, v]) => ({ id: newId(s, "r"), at: stamp(), field: FIELD_LABEL[k as keyof Requirements]!, from: "-", to: show(k, v), source: "pasted chat" })),
      conflicts: [], quoteIds: [], createdAt: stamp(), updatedAt: stamp(),
    };
    s.enquiries.push(e);
    conv.enquiryId = e.id;
    enquiryId = e.id;
  });
  return enquiryId;
}

export function setStage(enquiryId: string, stage: Enquiry["stage"], lostReason?: Enquiry["lostReason"]) {
  mutate((s) => {
    const e = s.enquiries.find((x) => x.id === enquiryId)!;
    e.stage = stage;
    if (lostReason) e.lostReason = lostReason;
    e.updatedAt = stamp();
  });
}

export function updateRequirements(enquiryId: string, patch: Partial<Requirements>, source = "owner edit") {
  mutate((s) => {
    const e = s.enquiries.find((x) => x.id === enquiryId)!;
    applyExtraction(s, e, { language: e.req.language ?? "en", intents: [], req: patch, add: [], remove: [], confidence: 1, summary: [] }, source, s.rules);
  });
}

export function resolveConflict(enquiryId: string, conflictId: string, option: string) {
  mutate((s) => {
    const e = s.enquiries.find((x) => x.id === enquiryId)!;
    const c = e.conflicts.find((x) => x.id === conflictId) as Conflict;
    c.resolved = option;
    e.revisions.push({ id: newId(s, "r"), at: stamp(), field: c.field, from: "conflict", to: option, source: "owner decision" });
    if (/keep .*(dec|jan|feb)/i.test(option)) {
      const prev = [...e.revisions].reverse().find((r) => r.field === "Deliver by" && r.from !== "-" && r.from !== "\u2014" && r.from !== "conflict");
      if (prev) {
        const m = prev.from.match(/(\d+) (\w+)/);
        if (m) {
          const idx = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(m[2]);
          if (idx >= 0) e.req.deliverBy = `${idx < 11 && TODAY.slice(5, 7) === "12" ? Number(TODAY.slice(0, 4)) + 1 : TODAY.slice(0, 4)}-${String(idx + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
        }
      }
    }
  });
}

/* ------------------------------------------------------------------ */
/* Quotes                                                               */
/* ------------------------------------------------------------------ */

function createQuoteDraft(s: State, e: Enquiry, style: Style, label?: string, items?: Quote["items"], price?: number): Quote {
  const combo = items ? { items, price: price!, label: label ?? "Custom" } : buildCombination(e.req, s.products, s.rules, style);
  const q: Quote = {
    id: newId(s, "q"), token: links.token(), enquiryId: e.id, version: e.quoteIds.length + 1, label: label ?? combo.label, items: combo.items,
    packaging: e.req.packaging ?? (e.req.individuallyWrapped ? "premium" : "standard"), individuallyWrapped: !!e.req.individuallyWrapped, price: combo.price, discountPct: 0, status: "awaiting_approval", createdAt: stamp(),
  };
  s.quotes.push(q);
  e.quoteIds.push(q.id);
  return q;
}

export function generateQuote(enquiryId: string, style: Style = "balanced", label?: string, items?: Quote["items"], price?: number) {
  let id = "";
  mutate((s) => {
    const e = s.enquiries.find((x) => x.id === enquiryId)!;
    id = createQuoteDraft(s, e, style, label, items, price).id;
  });
  return id;
}

export function updateQuote(quoteId: string, patch: Partial<Quote>) {
  mutate((s) => {
    const q = s.quotes.find((x) => x.id === quoteId)!;
    Object.assign(q, patch);
  });
}

export function sendQuote(quoteId: string) {
  mutate((s) => {
    const q = s.quotes.find((x) => x.id === quoteId)!;
    const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
    for (const other of s.quotes.filter((x) => x.enquiryId === e.id && x.id !== q.id && x.status === "sent")) other.status = "superseded";
    q.status = "sent";
    q.sentAt = stamp();
    e.stage = "quoted";
    const calc = calcQuote(q, s.products, s.rules);
    const lang = e.req.language ?? "en";
    const highlights = q.items.filter((i) => !isFillerId(i.productId, s.products)).slice(0, 4).map((i) => label(s, i.productId).toLowerCase());
    if (e.convId) pushMessage(s, { convId: e.convId, from: "ai", kind: "text", text: R.quoteReady(calc.itemCount, calc.finalPrice, highlights, quoteLink(q), lang), at: stamp(), status: "sent" });
  });
}

function acceptQuoteDraft(s: State, quoteId: string) {
  const q = s.quotes.find((x) => x.id === quoteId)!;
  const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
  if (e.orderId) return e.orderId;
  q.status = "accepted";
  q.acceptedAt = stamp();
  const calc = calcQuote(q, s.products, s.rules);
  const id = `#${Math.max(1000, ...s.orders.map((o) => Number(o.id.slice(1)) || 0)) + 1}`;
  const deliverBy = e.req.deliverBy ?? addDays(TODAY, s.rules.prepDays + 3);
  const tasks: Task[] = generateTasks(id, deliverBy, q, s.products, s.rules);
  s.orders.push({ id, enquiryId: e.id, quoteId: q.id, customerId: e.customerId, title: e.title, total: calc.finalPrice, deliverBy, status: "awaiting_advance", tasks, collected: {}, createdAt: stamp() });
  e.orderId = id;
  e.stage = "confirmed";
  const advance = Math.round((calc.finalPrice * s.rules.advancePct) / 100);
  s.payments.push({ id: newId(s, "pay"), orderId: id, amount: advance, kind: "advance", method: "link", status: "link_sent", at: stamp() });
  for (const p of q.items) {
    const prod = s.products.find((x) => x.id === p.productId);
    if (prod) prod.stock = Math.max(0, prod.stock - p.qty);
  }
  if (e.convId) draftOrSend(s, e.convId, R.paymentLink(advance, links.pay(id, q.token), e.req.language ?? "en"), { kind: "money" });
  return id;
}

export function acceptQuote(quoteId: string) {
  let id = "";
  mutate((s) => {
    id = acceptQuoteDraft(s, quoteId) ?? "";
  });
  return id;
}

export function customerUpdateQuote(token: string, patch: Partial<Quote> & { itemStatus?: { productId: string; status: "accepted" | "rejected" | "replace"; note?: string } }) {
  mutate((s) => {
    const q = s.quotes.find((x) => x.token === token)!;
    const { itemStatus, ...rest } = patch;
    Object.assign(q, rest);
    if (itemStatus) {
      const it = q.items.find((i) => i.productId === itemStatus.productId);
      if (it) { it.customerStatus = itemStatus.status; it.replaceNote = itemStatus.note; }
    }
  });
}

export function customerSubmitDetails(token: string, details: Record<string, string>, photos: number) {
  mutate((s) => {
    const q = s.quotes.find((x) => x.token === token)!;
    const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
    if (details["Delivery address"]) e.req.address = details["Delivery address"];
    if (details["PIN code"]) e.req.pin = details["PIN code"];
    if (details["Recipient's name"]) e.req.recipientName = details["Recipient's name"];
    if (details["Personal message"]) e.req.message = details["Personal message"];
    if (details["Clothing size"]) e.req.sizes = details["Clothing size"];
    e.req.photosReceived = (e.req.photosReceived ?? 0) + photos;
    e.revisions.push({ id: newId(s, "r"), at: stamp(), field: "Details form", from: "-", to: `${Object.keys(details).length} fields${photos ? `, ${photos} photos` : ""}`, source: "customer quote link" });
    const o = s.orders.find((x) => x.enquiryId === e.id);
    if (o) {
      Object.assign(o.collected, details, photos ? { Photographs: `${(e.req.photosReceived ?? 0)} received` } : {});
      for (const t of o.tasks) if (t.kind === "collect" && (photos || t.title.includes("size"))) t.status = "done";
    }
  });
}

export function customerPayAdvance(token: string) {
  mutate((s) => {
    const q = s.quotes.find((x) => x.token === token)!;
    const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
    const o = s.orders.find((x) => x.enquiryId === e.id);
    if (!o) return;
    const link = s.payments.find((p) => p.orderId === o.id && p.status === "link_sent");
    const amount = link?.amount ?? Math.round((o.total * s.rules.advancePct) / 100);
    if (link) { link.status = "verified"; link.ref = `pay_test_${newId(s, "")}`; link.at = stamp(); }
    else s.payments.push({ id: newId(s, "pay"), orderId: o.id, amount, kind: "advance", method: "link", status: "verified", ref: `pay_test_${s.seq}`, at: stamp() });
    o.status = "in_production";
    e.stage = "preparing";
    const t = o.tasks.find((x) => x.kind === "payment");
    if (t) t.status = "done";
    if (e.convId) pushMessage(s, { convId: e.convId, from: "ai", kind: "text", text: R.paymentVerified(amount, o.id, e.req.language ?? "en"), at: stamp(), status: "sent" });
  });
}

/* ------------------------------------------------------------------ */
/* Conversations                                                        */
/* ------------------------------------------------------------------ */

export function approveDraft(messageId: string, text?: string) {
  mutate((s) => {
    const m = s.messages.find((x) => x.id === messageId)!;
    m.status = "sent";
    m.needsApproval = undefined;
    if (text) m.text = text;
    m.at = stamp();
    const e = enquiryOf(s, m.convId);
    if (e) {
      const q = s.quotes.filter((x) => e.quoteIds.includes(x.id) && x.status === "awaiting_approval").at(-1);
      if (q && /₹/.test(m.text)) {
        for (const other of s.quotes.filter((x) => x.enquiryId === e.id && x.id !== q.id && x.status === "sent")) other.status = "superseded";
        q.status = "sent";
        q.sentAt = stamp();
        e.stage = "quoted";
      }
    }
  });
}
export function rejectDraft(messageId: string) {
  mutate((s) => {
    const m = s.messages.find((x) => x.id === messageId)!;
    m.status = "rejected";
  });
}
export function sendOwnerReply(convId: string, text: string) {
  mutate((s) => {
    pushMessage(s, { convId, from: "owner", kind: "text", text, at: stamp(), status: "sent" });
    const c = s.conversations.find((x) => x.id === convId)!;
    c.unread = 0;
  });
}
export function setConversation(convId: string, patch: { aiPaused?: boolean; takenOver?: boolean; unread?: number }) {
  mutate((s) => {
    Object.assign(s.conversations.find((x) => x.id === convId)!, patch);
  });
}

/* ------------------------------------------------------------------ */
/* Orders, production, payments                                         */
/* ------------------------------------------------------------------ */

export function setTask(orderId: string, taskId: string, status: Task["status"]) {
  mutate((s) => {
    const o = s.orders.find((x) => x.id === orderId)!;
    const t = o.tasks.find((x) => x.id === taskId)!;
    t.status = status;
    if (o.tasks.every((x) => x.status === "done") && o.status === "in_production") o.status = "ready";
  });
}
export function setOrderStatus(orderId: string, status: State["orders"][number]["status"]) {
  mutate((s) => {
    const o = s.orders.find((x) => x.id === orderId)!;
    o.status = status;
    const e = s.enquiries.find((x) => x.id === o.enquiryId);
    if (status === "dispatched") {
      o.shipment = o.shipment ?? { carrier: "Courier", awb: "", status: "in_transit", eta: o.deliverBy };
      if (e) e.stage = "dispatched";
      s.expenses.push({ id: newId(s, "x"), orderId, category: "shipping", amount: s.rules.shippingCost, note: "Courier charges", at: TODAY });
    }
    if (status === "delivered") {
      if (o.shipment) o.shipment.status = "delivered";
      if (e) e.stage = "delivered";
    }
  });
}

/** Verify a payment claim against the payment provider (demo: Razorpay test-mode ledger). */
/**
 * Verify a payment claim. Demo: checks a simulated Razorpay ledger (amount must equal the advance or balance).
 * Live: the owner checks their bank / UPI app and passes "received" or "not_received".
 */
export function verifyPayment(paymentId: string, ownerCheck?: "received" | "not_received"): "verified" | "failed" {
  let result: "verified" | "failed" = "failed";
  mutate((s) => {
    const p = s.payments.find((x) => x.id === paymentId)!;
    const o = s.orders.find((x) => x.id === p.orderId)!;
    const f = orderFinancials(s, o);
    const match = ownerCheck ? ownerCheck === "received" : p.amount === f.advanceDue || p.amount === f.balance || p.amount === o.total - f.paid;
    p.status = match ? "verified" : "failed";
    if (!ownerCheck) p.ref = match ? `UPI/${TODAY.replace(/-/g, "").slice(2)}/${String(s.seq).padStart(6, "0")}` : undefined;
    else if (match && !p.ref) p.ref = "confirmed by owner";
    result = p.status as "verified" | "failed";
    if (match && o.status === "awaiting_advance") {
      o.status = "in_production";
      const t = o.tasks.find((x) => x.kind === "payment");
      if (t) t.status = "done";
      const e = s.enquiries.find((x) => x.id === o.enquiryId);
      if (e) e.stage = "preparing";
      if (e?.convId) pushMessage(s, { convId: e.convId, from: "ai", kind: "text", text: R.paymentVerified(p.amount, o.id, e.req.language ?? "en"), at: stamp(), status: "sent" });
    }
  });
  return result;
}
export function createPaymentLink(orderId: string, amount: number, kind: "advance" | "balance") {
  mutate((s) => {
    s.payments.push({ id: newId(s, "pay"), orderId, amount, kind, method: "link", status: "link_sent", at: stamp() });
    const o = s.orders.find((x) => x.id === orderId)!;
    const e = s.enquiries.find((x) => x.id === o.enquiryId);
    const q = s.quotes.find((x) => x.id === o.quoteId);
    if (e?.convId) draftOrSend(s, e.convId, R.paymentLink(amount, links.pay(orderId, q?.token ?? ""), e.req.language ?? "en"), { kind: "money" });
  });
}
export function refundPayment(orderId: string, amount: number) {
  mutate((s) => {
    s.payments.push({ id: newId(s, "pay"), orderId, amount, kind: "refund", method: "upi", status: "refunded", at: stamp(), ref: "refund (test)" });
  });
}
export function addExpense(x: Omit<State["expenses"][number], "id">) {
  mutate((s) => {
    s.expenses.push({ ...x, id: newId(s, "x") });
  });
}

/* ------------------------------------------------------------------ */
/* Catalogue, suppliers, rules, integrations, follow-ups               */
/* ------------------------------------------------------------------ */

export function upsertProduct(p: Product) {
  mutate((s) => {
    const i = s.products.findIndex((x) => x.id === p.id);
    if (i >= 0) s.products[i] = p;
    else s.products.push(p);
  });
}

/** Import CSV: name,cost,price,stock,tags(;-separated),category */
export function importCsv(csv: string) {
  const rows = csv.trim().split(/\r?\n/).filter(Boolean);
  const head = rows[0].toLowerCase().split(",").map((h) => h.trim());
  const idx = (k: string) => head.indexOf(k);
  const hasHeader = idx("name") >= 0;
  const data = hasHeader ? rows.slice(1) : rows;
  let added = 0, updated = 0;
  mutate((s) => {
    for (const r of data) {
      const c = r.split(",").map((x) => x.trim());
      const get = (k: string, fallbackIdx: number) => c[hasHeader ? idx(k) : fallbackIdx] ?? "";
      const name = get("name", 0);
      if (!name) continue;
      const cost = Number(get("cost", 1)) || 0;
      const price = Number(get("price", 2)) || Math.round(cost * 1.8);
      const stock = Number(get("stock", 3)) || 0;
      const tags = get("tags", 4).split(/[;|]/).map((t) => t.trim().toLowerCase()).filter(Boolean);
      const category = (get("category", 5) || "gift") as Product["category"];
      const existing = s.products.find((p) => p.name.toLowerCase() === name.toLowerCase());
      if (existing) { Object.assign(existing, { cost, price, stock, tags: tags.length ? tags : existing.tags }); updated++; }
      else { s.products.push({ id: newId(s, "p"), name, emoji: "🎁", category, cost, price, stock, tags, supplierId: s.suppliers[0]?.id ?? "", leadDays: 2, active: true }); added++; }
    }
  });
  return { added, updated };
}
export function updateRules(patch: Partial<Rules>) {
  mutate((s) => {
    Object.assign(s.rules, patch);
  });
}
export function setIntegration(id: string, status: State["integrations"][number]["status"]) {
  mutate((s) => {
    const i = s.integrations.find((x) => x.id === id)!;
    i.status = status;
  });
}
export function confirmSupplier(supplierId: string) {
  mutate((s) => {
    const sup = s.suppliers.find((x) => x.id === supplierId)!;
    sup.pendingConfirmations = 0;
  });
}
export function upsertSupplier(sup: State["suppliers"][number]) {
  mutate((s) => {
    const i = s.suppliers.findIndex((x) => x.id === sup.id);
    if (i >= 0) s.suppliers[i] = sup;
    else s.suppliers.push(sup);
  });
}
export function followUpAction(key: string, status: "sent" | "snoozed" | "dismissed", draft?: { convId?: string; text: string }) {
  mutate((s) => {
    s.followUps.push({ key, status, at: stamp() });
    if (status === "sent" && draft?.convId) pushMessage(s, { convId: draft.convId, from: "ai", kind: "text", text: draft.text, at: stamp(), status: "sent" });
    if (status === "sent" && key.startsWith("sup:")) {
      const sup = s.suppliers.find((x) => x.id === key.slice(4));
      if (sup) sup.pendingConfirmations = 0;
    }
  });
}

/* ------------------------------------------------------------------ */
/* Assistant                                                            */
/* ------------------------------------------------------------------ */

export function askAssistant(question: string) {
  mutate((s) => {
    s.assistant.push({ id: newId(s, "a"), from: "owner", text: question, at: stamp() });
    const a = answer(question, s);
    s.assistant.push({ id: newId(s, "a"), from: "ai", text: a.text, table: a.table, at: stamp() });
  });
}
export function clearAssistant() {
  mutate((s) => {
    s.assistant = [];
  });
}

/* ------------------------------------------------------------------ */
/* Live channels (WhatsApp, Instagram) and the live quote page          */
/* ------------------------------------------------------------------ */

export type Inbound = {
  channel: "whatsapp" | "instagram";
  /** WhatsApp number (digits) or Instagram-scoped id. */
  from: string;
  name?: string;
  handle?: string;
  text: string;
  kind: Message["kind"];
  externalId: string;
  attachmentName?: string;
};

/** A message arrived from a real channel: find or create the customer and chat, then handle it like any message. */
export function ingestInbound(m: Inbound) {
  let convId = "";
  mutate((s) => {
    if (m.externalId && s.messages.some((x) => x.externalId === m.externalId)) return; // already handled
    let cust = s.customers.find((c) => (m.channel === "whatsapp" ? c.phone === m.from : c.igId === m.from));
    if (!cust) {
      const c: Customer = { id: newId(s, "c"), name: m.name || (m.channel === "whatsapp" ? `+${m.from}` : m.handle ? `@${m.handle}` : "Instagram user"), language: "en" };
      if (m.channel === "whatsapp") c.phone = m.from;
      else { c.igId = m.from; if (m.handle) c.handle = m.handle; }
      s.customers.push(c);
      cust = c;
    } else if (m.name && /^(\+\d+|Instagram user|@)/.test(cust.name)) cust.name = m.name;
    let conv = s.conversations.find((c) => c.customerId === cust!.id && c.channel === m.channel);
    if (!conv) {
      conv = { id: newId(s, "v"), customerId: cust.id, channel: m.channel, aiPaused: false, takenOver: false, unread: 0 };
      s.conversations.push(conv);
    }
    convId = conv.id;
  });
  if (convId) receiveCustomerMessage(convId, m.text, m.kind, { externalId: m.externalId, attachmentName: m.attachmentName });
  return convId;
}

/** A message the owner sent from the Instagram app itself (an "echo"): show it in the chat as the owner's. */
export function recordEcho(igId: string, text: string, externalId: string) {
  mutate((s) => {
    if (s.messages.some((x) => x.externalId === externalId)) return;
    const cust = s.customers.find((c) => c.igId === igId);
    const conv = cust && s.conversations.find((c) => c.customerId === cust.id && c.channel === "instagram");
    if (!conv) return;
    // Our own reply can echo back before its send result is saved: match it instead of duplicating.
    const ours = [...s.messages].reverse().find((x) => x.convId === conv.id && x.from !== "customer" && !x.externalId && x.status === "sent" && x.text.slice(0, 1000) === text);
    if (ours) { ours.externalId = externalId; return; }
    pushMessage(s, { convId: conv.id, from: "owner", kind: "text", text, at: stamp(), status: "sent", externalId, delivery: { status: "imported" } });
  });
}

/** Record what the channel reported for an outgoing message. */
export function setDelivery(ref: { messageId?: string; externalId?: string }, status: NonNullable<Message["delivery"]>["status"], extra: { externalId?: string; error?: string } = {}) {
  mutate((s) => {
    const m = s.messages.find((x) => (ref.messageId ? x.id === ref.messageId : x.externalId === ref.externalId));
    if (!m) return;
    const order = ["queued", "sent", "delivered", "read"];
    // Status callbacks can arrive out of order: never move backwards (failed always wins).
    if (m.delivery && status !== "failed" && order.indexOf(status) >= 0 && order.indexOf(status) < order.indexOf(m.delivery.status)) return;
    m.delivery = { status, error: extra.error, at: stamp() };
    if (extra.externalId) m.externalId = extra.externalId;
  });
}

/** Customer says they paid from the live quote page: record a claim for the owner to check. Never marks paid. */
export function customerClaimPayment(token: string, ref?: string) {
  mutate((s) => {
    const q = s.quotes.find((x) => x.token === token);
    const o = q && s.orders.find((x) => x.quoteId === q.id);
    if (!o) return;
    if (s.payments.some((p) => p.orderId === o.id && p.status === "claimed")) return;
    const f = orderFinancials(s, o);
    const amount = f.paid ? f.balance : f.advanceDue;
    s.payments.push({ id: newId(s, "pay"), orderId: o.id, amount, kind: f.paid ? "balance" : "advance", method: "upi", status: "claimed", ref: ref || undefined, at: stamp() });
  });
}

export function updateBusiness(patch: Partial<State["business"]>) {
  mutate((s) => {
    Object.assign(s.business, patch);
  });
}

/** Commands a customer may run from the public quote page (first argument is the quote token). */
export const CUSTOMER_COMMANDS = ["customerUpdateQuote", "customerSubmitDetails", "customerClaimPayment", "acceptQuoteByToken"] as const;
export function acceptQuoteByToken(token: string) {
  let id = "";
  mutate((s) => {
    const q = s.quotes.find((x) => x.token === token);
    if (q && q.status === "sent") id = acceptQuoteDraft(s, q.id) ?? "";
  });
  return id;
}

/** Every command, by name. The client sends { name, args }; the server looks the command up here. */
export const COMMANDS = {
  receiveCustomerMessage, createEnquiryFromPaste, setStage, updateRequirements, resolveConflict,
  generateQuote, updateQuote, sendQuote, acceptQuote, customerUpdateQuote, customerSubmitDetails, customerPayAdvance,
  approveDraft, rejectDraft, sendOwnerReply, setConversation,
  setTask, setOrderStatus, verifyPayment, createPaymentLink, refundPayment, addExpense,
  upsertProduct, importCsv, updateRules, setIntegration, confirmSupplier, upsertSupplier, followUpAction,
  askAssistant, clearAssistant,
  ingestInbound, recordEcho, setDelivery, customerClaimPayment, updateBusiness, acceptQuoteByToken,
};
export type CommandName = keyof typeof COMMANDS;
export type CommandArgs<N extends CommandName> = Parameters<(typeof COMMANDS)[N]>;
export type CommandResult<N extends CommandName> = ReturnType<(typeof COMMANDS)[N]>;

/** Run one command against a draft state (mutated in place). */
export function runCommand<N extends CommandName>(draft: State, name: N, args: CommandArgs<N>): CommandResult<N> {
  const fn = COMMANDS[name] as unknown as (...a: unknown[]) => CommandResult<N>;
  if (!fn) throw new Error(`Unknown command ${String(name)}`);
  const prev = current;
  current = draft;
  try {
    return fn(...(args as unknown[]));
  } finally {
    current = prev;
  }
}

