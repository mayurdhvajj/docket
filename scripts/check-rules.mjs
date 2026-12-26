// Checks what Docket may do on its own, and the sums behind quotes. No AI, no network:  node scripts/check-rules.mjs
import assert from "node:assert/strict";
import { answered, apart, asksPrice, isSure, settled, checks, decide, DEFAULT_RULES, INTENTS, lowest, MODES, pair, planTasks, startsNew, sums, together, weigh } from "../src/lib/desk.ts";
import { readdirSync, readFileSync } from "node:fs";
import { STAGE_LABEL } from "../src/lib/orders.ts";
import { GUIDE, ORDER_STEPS, guideStep } from "../src/lib/guide.ts";
import { adds, agreedSplit, careOf, customerSaid, filesGiven, isGiven, reallyAsked, speakable, stillOpen, supported } from "../src/server/order-prompt.ts";

const rules = { ...DEFAULT_RULES, minMargin: 25, maxDiscount: 10, approveAbove: 10_000, delivery: 100, overhead: 200 };
const shirt = { item: "s", name: "T-shirt", quantity: 28, price: 180, cost: 110, prep: 3 }; // 5040 + 100, costs 3280
const base = { mode: "auto", intent: "details", sure: 0.95, care: 0.1, secret: false, photo: false, first: false, stage: "new", missing: [], lines: [shirt], unpriced: [], budget: null, due: "2027-01-05", today: "2026-12-25", sent: null, rules };
const run = (x) => decide({ ...base, ...x });
const sent = { lines: [shirt], total: 5140, discount: 0, due: "2027-01-05", expired: false };

// the app and the website in ten Indian languages: every phrase in the code has its words, and numbers, bold words and links land in the right place
{
  const { LANGS, translator, when } = await import("../src/lib/tr.ts"), from = (l, set = "") => JSON.parse(readFileSync(new URL(`../src/lib/words/${set}${l}.json`, import.meta.url), "utf8"));
  const BLOCK = { hi: 0x900, mr: 0x900, bn: 0x980, pa: 0xa00, gu: 0xa80, or: 0xb00, ta: 0xb80, te: 0xc00, kn: 0xc80, ml: 0xd00 }, spots = (s) => [...new Set(s.match(/\{\d\}/g))].sort().join(), tags = (s) => (s.match(/<\/?\w>/g) ?? []).sort().join(), numbers = (s) => (s.replace(/\{\d\}/g, "").match(/\d+/g) ?? []).sort().join();
  assert.deepEqual(Object.keys(BLOCK).sort(), Object.keys(LANGS).filter((l) => l !== "en").sort());
  for (const set of ["", "web/", "pages/"]) for (const l in BLOCK) {
    const hi = from("hi", set), words = from(l, set);
    assert.deepEqual(Object.keys(hi).filter((e) => !words[e]?.trim()), [], l); assert.equal(Object.keys(words).length, Object.keys(hi).length, l);
    for (const [en, said] of Object.entries(words)) {
      const n = (en.match(/\{[nxt]\}/g) ?? []).length;
      assert.equal(spots(said), spots(hi[en]), `${l}: ${en}`); assert.equal(tags(said), tags(en), `${l}, a link or bold word: ${en}`); if (set) assert.equal(numbers(said), numbers(hi[en]), `${l}, a number: ${en}`); assert((said.match(/\{(\d)\}/g) ?? []).every((x) => +x[1] >= 1 && +x[1] <= n), `${l}: ${en}`);
      assert([...said].every((c) => { const u = c.charCodeAt(0); return u < 0x900 || u > 0xd7f || u === 0x964 || u === 0x965 || (u >= BLOCK[l] && u < BLOCK[l] + 0x80); }), `${l}, the wrong script: ${en}`);
      assert(!/[|*]/.test(said) && (!said.includes("=") || en.includes("=")), `${l}: ${en}`); assert([...said].every((c) => c < "\u0900" || !/\p{Nd}/u.test(c)), `${l}, digits stay 0 to 9: ${en}`);
      for (const name of ["Docket", "WhatsApp"]) assert(!en.includes(name) || said.includes(name) || en === "Talk to Docket instead", `${l}, ${name} left out: ${en}`);
    }
  }
  for (const l in BLOCK) assert(!/[a-z]|M12/i.test(when(new Date("2026-12-26T06:00:00Z"), l, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })), l);
  const { covered, translate: hindi } = translator(from("hi")), { translate: gujarati } = translator(from("gu"));
  const gaps = [], web = translator(from("hi", "web/")), all = translator({ ...from("hi"), ...from("hi", "web/"), ...from("hi", "pages/") }), site = new Set(["StartDemo.tsx", "OwnShop.tsx", "AccountForm.tsx"]);
  const files = [["app", ""], ["landing", ""], ["dashboard", ""], ...["contact", "demo", "login"].map((p) => [`../app/${p}`, "page.tsx"])].flatMap(([d, only]) => readdirSync(new URL(`../src/components/${d}/`, import.meta.url)).filter((f) => f.endsWith(".tsx") && (!only || f === only)).map((f) => [d, f]));
  for (const [d, f] of files) {
    const code = readFileSync(new URL(`../src/components/${d}/${f}`, import.meta.url), "utf8");
    // what runs in the browser on the website only has the website's words. Pages made on the server have them all
    const has = d === "app" && !site.has(f) ? covered : code.startsWith('"use client"') ? web.covered : all.covered;
    for (const m of code.matchAll(/\btr\((?:"((?:[^"\\]|\\.)*)"|`((?:[^`$]|\$\{[^{}]*\})*)`)\)/g)) {
      const said = m[1] !== undefined ? JSON.parse(`"${m[1]}"`) : m[2].replace(/\$\{plural\([^,]+, "([^"]+)"(?:, "([^"]+)")?\)\}/g, (_, one, many) => `7 ${many ?? one + "s"}`).replace(/\$\{[^}]*\? "[^"]*" : "([^"]*)"\}/g, "$1").replace(/\$\{[^}]*\}/g, "7");
      if (!/[a-z]{2}/i.test(said) || said === "" || ["name@bank", "UPI ID"].includes(said)) continue;
      if (!has(said.replace(/^[\s,]+|[\s,]+$/g, ""))) gaps.push(`${f}: ${said}`);
    }
  }
  assert.deepEqual(gaps, []);
  for (const g of GUIDE) assert(all.covered(g.see), g.see);
  for (const s of [...GUIDE.flatMap((g) => [g.do, g.hint]), ...Object.values(STAGE_LABEL), ...Object.values(MODES).flatMap((m) => [m.name, m.short, m.what]),
    "1 order is at risk of missing the delivery date: Neha.", "4 orders are at risk of missing the delivery date: Neha, Ravi, Asha and 1 more.", "2 quotes worth ₹13,900 are waiting for an answer.", "I've written 1 reply for you to check.", "Start with these 3. 2 more things can wait.", "Start with this.",
    "The margin is 12.5%, below your 25% floor", "Asked you: Says they've paid. Check your account first", "Moved order #1001 to quote sent", "Needs delivery date +1", "42% paid", "3 of 4 tasks done"]) assert(covered(s), s);
  assert.equal(hindi("This quote is ₹13,900, above your ₹10,000 limit"), "यह कोटेशन ₹13,900 का है, आपकी ₹10,000 की हद से ऊपर");
  assert.equal(gujarati("Still to ask: delivery date, address"), "હજી પૂછવાનું છે: ડિલિવરીની તારીખ, સરનામું");
  assert.equal(hindi("Asked you: Is unhappy about something"), "आपसे पूछा: किसी बात से नाराज़ हैं");
  assert.equal(gujarati(", order #1001"), ", ઓર્ડર #1001"); assert.equal(hindi("20 × mugs for Neha"), "20 × mugs for Neha");
}

// the demo's guided path follows the order, whatever the visitor writes
const at = (status, discount = 0, what = "", done = []) => guideStep({ order: status && { status }, quote: { discount }, history: what ? [{ who: "docket", what }] : [] }, done);
assert.deepEqual([guideStep(null), at(null), at("new"), at("quoted"), at("quoted", 50), at("confirmed"), at("cancelled")], [0, 0, 1, 2, 3, 4, 0]);
const paid = run({ intent: "payment", stage: "confirmed", sent: { ...sent } });
assert.deepEqual([[], ["talk"], ["catchup"], ["talk", "catchup"]].map((d) => at("confirmed", 0, `Asked you: ${paid.reason}`, d)), [ORDER_STEPS, ORDER_STEPS + 1, ORDER_STEPS, GUIDE.length]); assert.equal(at("quoted", 0, "", ["talk", "catchup"]), 2); assert.equal(at("confirmed", 0, "Asked you: Is unhappy"), 4);

// sums
const s = sums([shirt], rules);
assert.deepEqual([s.subtotal, s.total, s.cost, s.profit], [5040, 5140, 3280, 1860]);
assert.equal(lowest([shirt], rules), 4636); // the discount limit, since the margin floor would be 4374
assert.equal(lowest([shirt], { ...rules, maxDiscount: 90 }), 4374);
for (let q = 1; q < 200; q++) for (const m of [0, 10, 33, 90]) { const r = { ...rules, minMargin: m, maxDiscount: 90 }, l = [{ ...shirt, quantity: q }], low = lowest(l, r), full = sums(l, r).total; if (low <= full) assert(sums(l, r, full - low).margin >= m - 1e-9, `${q} ${m}`); }

// what each mode may send by itself
const can = (x) => Object.fromEntries(["copilot", "semi", "auto"].map((mode) => [mode, run({ ...x, mode }).auto]));
assert.deepEqual(can({ missing: ["quantity"] }), { copilot: false, semi: true, auto: true });
assert.deepEqual(can({ intent: "question" }), { copilot: false, semi: true, auto: true });
assert.deepEqual(can({}), { copilot: false, semi: false, auto: true });
assert.deepEqual(can({ intent: "accept", sent, stage: "quoted" }), { copilot: false, semi: false, auto: true });

// always for the owner, whatever the mode
for (const x of [{ intent: "complaint" }, { intent: "cancel" }, { intent: "payment" }, { intent: "person" }, { intent: "other" }, { secret: true }, { care: 0.7 }, { sure: 0.5 }, { unpriced: ["neon sign"] }, { lines: [] },
  { due: "2026-12-26" }, { due: null }, { budget: 3000 }, { budget: 1 }, { lines: [{ ...shirt, cost: 175 }] }, { lines: [{ ...shirt, quantity: 280 }] },
  { stage: "confirmed" }, { stage: "making", intent: "change" }, { stage: "confirmed", photo: true, intent: "chat" },
  { intent: "accept", sent: { ...sent, expired: true } }, { intent: "accept", sent: { ...sent, lines: [{ ...shirt, quantity: 5 }] } }, { intent: "accept", sent, sure: 0.7 },
  { intent: "discount", sent: { ...sent, discount: 100 } }, { stage: "quoted", sent, photo: true }, { yours: true }, { unclear: "?" }, { missing: ["address"], askedTwice: true }, { intent: "accept", sent, due: "2027-01-01" }]) {
  const p = run(x); assert(!p.auto && p.reason, JSON.stringify(x));
}
assert.equal(run({ intent: "payment" }).action, "paid");

// asking a price: a quote answers it. Without one, the shop details do, even when the order waits for the owner
{
  const d = { intent: "details", sure: 0.9, gives: true };
  assert.deepEqual(asksPrice(d, 0.95, 0.2), { intent: "question", sure: 0.95, gives: false, price: true }); assert.deepEqual(asksPrice(d, 0.95, 0.9), { ...d, price: true }); assert.equal(asksPrice(d, 0.2, 0.1).price, false); assert.equal(asksPrice(d).price, false);
  for (const intent of ["complaint", "cancel", "payment", "person", "accept", "discount", "chat"]) assert.deepEqual(asksPrice({ ...d, intent }, 0.99, 0), { ...d, intent, price: false });
  const f = (x) => { const p = run({ price: true, ...x }); return [p.action, p.auto, !!p.answer, !!p.reason]; };
  assert.deepEqual(f({ intent: "question", yours: true }), ["answer", true, true, false]); assert.deepEqual(f({ yours: true }), ["hold", false, true, true]); assert.deepEqual(f({ stage: "confirmed" }), ["hold", false, true, true]);
  assert.deepEqual(f({}), ["quote", true, false, false]); assert.deepEqual(f({ missing: ["quantity"] }), ["ask", true, true, false]); assert.deepEqual(f({ intent: "complaint", yours: true }), ["hold", false, false, true]); assert.deepEqual(f({ sure: 0.4 }), ["hold", false, false, true]);
}

// a second opinion counts only when it's clear, and can't confirm anything by itself
{
  const q = { intent: "other", sure: 0.4, gives: false, asks: false };
  assert(!isSure(q) && !isSure({ ...q, intent: "details" }) && isSure({ ...q, intent: "details", sure: 0.6 }));
  assert.deepEqual(settled(q, { type: "details", clear: true }), { intent: "details", sure: 0.75, gives: true, asks: false });
  for (const o of [null, {}, { type: "details", clear: false }, { type: "other", clear: true }, { type: "constructor", clear: true }, { type: "details", clear: "true" }]) assert.equal(settled(q, o), q);
  const yes = run({ ...settled(q, { type: "accept", clear: true }), sent, stage: "quoted" }); assert(!yes.auto && yes.reason);
  for (const type of ["complaint", "cancel", "payment", "person"]) assert(run(settled(q, { type, clear: true })).sticky);
}
// a date far away is probably a misread year
assert.match(run({ due: "2028-01-20" }).reason, /over a year away: 20\/01\/2028/); assert.equal(run({ due: "2028-01-20" }).auto, false); assert(run({ due: "2027-12-01" }).auto);

// a detail and a question in the same breath
assert.deepEqual(weigh("details", 0.57, { details: 0.61, question: 0.33 }, 0.2), { sure: 0.61 + 0.33, asks: true, gives: true });
assert.equal(weigh("details", 0.4, { details: 0.45, question: 0.2, complaint: 0.3 }).sure, 0.4); // a likely complaint keeps it unsure
assert(weigh("details", 0.594, { details: 0.6, change: 0.2 }).sure >= 0.8); assert(!weigh("question", 0.9, { question: 0.9 }).gives);
assert(run({ intent: "question", asks: true, gives: true, stage: "confirmed" }).reason); assert.equal(run({ intent: "question", asks: true, stage: "confirmed" }).action, "answer"); // a change to an agreed order is never lost
assert.equal(weigh("accept", 0.5, { accept: 0.5, details: 0.3, question: 0.2 }).sure, 0.5);
assert.deepEqual([run({ asks: true, missing: ["address"] }), run({ asks: true }), run({ asks: true, intent: "chat" }), run({ asks: true, sent, stage: "quoted" })].map((p) => [p.action, p.auto, p.answer]), [["ask", true, true], ["quote", true, true], ["answer", true, true], ["answer", true, true]]);
assert.equal(run({ asks: true, intent: "question", changed: true, missing: ["address"] }).action, "ask"); assert.equal(run({ asks: true, intent: "question", missing: ["address"] }).action, "answer");
assert(!run({ asks: true, intent: "accept", sent, stage: "quoted" }).auto); // "yes, but can you…?"
for (const intent of ["complaint", "cancel", "payment", "person"]) { const p = run({ intent, asks: true }); assert(p.sticky && !p.auto && !p.answer); }

// a customer with an agreed order who wants something else, or talks about the old one
const k = { intent: "details", care: 0.1, gives: true, separate: 0.97 };
assert(startsNew(k) && startsNew({ ...k, intent: "other" }) && startsNew({ ...k, care: 0.75 }));
for (const x of [{ separate: 0.89 }, { care: 0.8 }, { intent: "question", gives: false }, { intent: "accept" }, { intent: "chat" }, { intent: "discount" }, ...["complaint", "cancel", "payment", "person"].map((intent) => ({ intent }))]) assert(!startsNew({ ...k, ...x }), JSON.stringify(x));
const two = { older: "#1001", separate: 0.97 };
assert.equal(run({ ...two }).action, "quote"); assert(run({ ...two, care: 0.75 }).auto); assert(run({ ...two, care: 0.8 }).sticky); assert(run({ ...two, photo: true }).reason);
for (const intent of ["details", "change", "discount", "other"]) assert.match(run({ ...two, separate: 0.2, intent }).reason, /#1001/);
assert.equal(run({ ...two, separate: 0.2, intent: "question" }).action, "answer");

// discounts stay inside the rules
assert.deepEqual(run({ budget: 5000 }), { action: "quote", auto: true, reason: null, discount: 140, sticky: false });
assert.deepEqual(run({ intent: "discount", sent, stage: "quoted" }), { action: "quote", auto: true, reason: null, discount: 504, sticky: false });
assert.equal(run({ budget: 9000 }).discount, 0);

for (const intent of ["complaint", "cancel", "payment", "person"]) assert(run({ intent }).sticky);

// no pestering, no repeats
assert.equal(run({ sent, stage: "quoted", changed: true }).action, "note");
assert.equal(run({ intent: "chat" }).action, "none"); assert.equal(run({ intent: "chat", first: true }).action, "greet");
assert.equal(run({ sent, stage: "quoted" }).action, "none"); assert.equal(run({ intent: "accept", stage: "confirmed" }).action, "none");

// nothing that Docket sends alone can ever break a rule, over many combinations
let n = 0;
for (const mode of ["copilot", "semi", "auto"]) for (const intent of Object.keys(INTENTS)) for (const budget of [null, 1, 4374, 4636, 5000, 9999]) for (const cost of [1, 110, 170, 400]) for (const quantity of [1, 28, 100]) for (const stage of [null, "new", "quoted", "confirmed"]) for (const last of [null, sent]) for (const due of [null, "2026-12-25", "2027-02-01"]) for (const asks of [false, true]) for (const separate of [undefined, 0.2, 0.97]) {
  const lines = [{ ...shirt, cost, quantity }], p = run({ mode, intent, budget, lines, stage, sent: last, due, asks, separate, older: separate && stage !== "confirmed" ? "#1001" : null }); n++;
  if (mode === "copilot") assert(!p.auto || p.action === "none");
  if (mode === "semi") assert(!p.auto || !["quote", "accept"].includes(p.action));
  if (p.auto && p.action === "quote") { assert(checks(lines, rules, p.discount, due, base.today).every((c) => c.ok)); assert(sums(lines, rules, p.discount).total <= rules.approveAbove); }
  if (separate === 0.2 && stage !== "confirmed" && ["details", "change", "discount"].includes(intent)) assert(!p.auto);
  if (p.auto) assert(!["hold", "paid"].includes(p.action));
}
// several orders in one message
const part = (product, due, address) => ({ product, due, address }), A = part("Mug", "2027-01-05", "Pune"), B = part("Mug", "2027-01-05", "Surat"), C = part("Cake", "2027-01-20", "Pune");
assert(apart([A, B, C])); assert(!apart([A, { ...B, address: " pune" }]));
assert.deepEqual([pair([A, B], []), pair([B, A], [A, B]), pair([A, C, B], [A, B]), pair([{ ...C, due: "2027-02-01" }, A], [A, C])], [[null, null], [1, 0], [0, null, 1], [1, 0]]);
const kinds = [run({}), run({ missing: ["address"] }), run({ intent: "complaint" }), run({ intent: "accept", sent, stage: "quoted" }), run({ sent, stage: "quoted" }), run({ unpriced: ["x"] }), run({ sent, stage: "quoted", changed: true }), run({ due: "2026-12-26" })];
for (const a of kinds) for (const b of kinds) {
  const p = together([{ name: "#1", plan: a }, { name: "#2", plan: b }]);
  if (p.auto) assert(a.auto && b.auto && !a.reason && !b.reason); if (a.sticky || b.sticky) assert(p.sticky);
  if (p.action === "accept") assert(a.action === "accept" && b.action === "accept"); if (p.action === "quote") assert([a, b].every((x) => !["ask", "hold", "accept"].includes(x.action)));
}
assert.equal(together([{ name: "#1", plan: run({ missing: ["address"] }) }, { name: "#2", plan: run({}) }]).action, "ask");
// a split counts only when it matches the count for the whole chat
{
  const P = (...q) => q.map((quantity) => ({ picked: [{ at: 0, quantity }], other: [], needs: [], details: null, due: null, address: null })), ten = async (p) => adds(p, [{ at: 0, quantity: 10 }]);
  const from = (fast, ...slow) => agreedSplit(async (quick, second) => (quick && !second ? fast : slow.shift() ?? []), ten);
  assert.deepEqual([await from(P(4, 6), []), await from(P(4, 5), P(4, 6)), await from([], [], P(4, 6))], [P(4, 6), P(4, 6), P(4, 6)]);
  assert.equal(await from(P(4, 5), P(4, 5), P(4, 5)), null); assert.equal(await from([], []), null);
  assert(!adds(P(5), [{ at: 1, quantity: 5 }])); assert(!adds(P(5), []));
  assert(!customerSaid(4900, "send 5 more", "Total: ₹4,900")); assert(customerSaid(4900, "my budget is 4,900", "Total: ₹4,900"));
}
// what the customer still has to send
{
  const c = (...m) => m.map((x) => `[Friday, 25 December 2026] ${x}`).join("\n"), got = (chat, ...asks) => [...filesGiven(chat, asks)];
  assert.deepEqual(got(c("Customer: 2 photo mugs", "Customer: ok sending photo"), "photo"), []); assert.deepEqual(got(c("Customer: Photo"), "photo", "occasion"), ["photo"]);
  assert.deepEqual(got(c("Shop: Photo", "Customer: Photos soon"), "photo"), []); assert.deepEqual(got(c("Customer: Document: logo.pdf"), "logo file", "photo"), ["logo file"]);
  assert.deepEqual(got(c(...Array(11).fill("Customer: Photo")), "12 photos"), []); assert.deepEqual(got(c(...Array(12).fill("Customer: Photo")), "12 photos", "name for the photo"), ["12 photos"]);
  const qs = [["date", null], ["price", null], ["wrap", null], ["bill", null], ["each", "240"], ["echo", "You want 10"]].map(([ask, answer]) => ({ ask, answer })), goods = (p) => ({ probabilities: { goods: p } }), said = { ask_0: { noul: 0.38 }, ask_1: { noul: 0.91 }, about_1: goods(0.95), ask_2: { noul: 0.91 }, about_2: goods(0.1), ask_4: { noul: 0.9 }, about_4: goods(0.95), ask_5: { noul: 0.04 } };
  assert.deepEqual(reallyAsked(qs, said, true).map((q) => q.ask), ["wrap", "bill", "each"]); assert.deepEqual(reallyAsked(qs, said, false).map((q) => q.ask), ["price", "wrap", "bill", "each"]); assert.equal(reallyAsked(qs, undefined, true).length, 6);
  const less = { about_0: { probabilities: { less: 0.9 } } }, off = [{ ask: "Will I get a discount", answer: null }]; assert.equal(reallyAsked(off, less, true, true).length, 0); assert.equal(reallyAsked(off, less, true).length, 1); assert.equal(reallyAsked([{ ask: "Is COD available", answer: null }], less, true, true).length, 1);
  assert(careOf("discount", 0.9, 0.72, 0.11) < 0.7); assert(careOf("discount", 0.9, 0.5, 0.92) >= 0.8); assert(careOf("discount", 0.9, 0.72, 0.5) >= 0.7); assert(careOf("details", 0.9, 0.75, 0.03) >= 0.7); assert(careOf("question", 0.9, 0.2, 0.95) >= 0.8);
  const told = [{ answer: null }, { answer: "yes" }, { answer: "no COD" }]; assert.deepEqual(supported(told, { true_0: { noul: 0.94 }, true_1: { noul: 0.66 } }).map((d) => d.answer), [null, "yes", null]); assert(supported(told, undefined).every((d) => !d.answer));
  for (const [ask, stays] of [["How much advance do I pay", 1], ["What are your bulk rates", 1], ["How much GST is added", 1], ["What is the total", 0], ["How much will 10 mugs cost", 0]]) assert.equal(reallyAsked([{ ask, answer: null }], { about_0: goods(0.95) }, true).length, stays, ask);
  assert.deepEqual(stillOpen(["occasion", "photo"], { any: { noul: 0.98 }, need_0: { noul: 0.02 }, need_1: { noul: 0.02 } }, []), ["photo"]);
  const k = { intent: "other", sure: 0.3, care: 0.1, gives: false }, last = "Answered a question. Asked for occasion, photo";
  assert.deepEqual(answered(k, last, ["photo"]), { intent: "details", sure: 0.9, care: 0.1, gives: true }); assert.equal(answered(k, last, ["occasion", "photo"]), k); assert.equal(answered(k, "Said hello", []), k);
  assert.equal(answered(k, last, ["occasion", "photo"], true).intent, "details"); assert.equal(answered({ ...k, intent: "chat" }, undefined, [], true).intent, "chat"); assert.equal(answered({ ...k, intent: "cancel" }, last, [], true).intent, "cancel");
  for (const x of [{ care: 0.7 }, { intent: "complaint" }, { intent: "cancel" }, { intent: "payment" }, { intent: "person" }, { intent: "accept" }]) { const y = { ...k, ...x }; assert.equal(answered(y, last, []), y); }
  assert(isGiven(0.97, true)); assert(!isGiven(0.03, false)); assert(isGiven(0.5, false)); assert(!isGiven(0.5, true)); assert(!isGiven(undefined, true));
}
// what a voice reply reads out
assert.equal(speakable("Order #1005\n5 × Printed mug: ₹1,200\nDiscount: −₹50\n\nUPI: a@bank\nhttps://x.example/q/abc"), "Order 1005. 5 Printed mug: ₹1,200. Discount: minus ₹50."); assert.equal(speakable("https://x.example"), null); assert.equal(speakable("x".repeat(901)), null);
const t = planTasks("2027-01-05", "2026-12-25", 6);
assert.deepEqual(t.map((x) => x.due), ["2026-12-30", "2027-01-02", "2027-01-04", "2027-01-05"]);
assert(planTasks("2026-12-26", "2026-12-25", 6).every((x) => x.due >= "2026-12-25"));
console.log(`Rules hold in ${n} combinations`);
