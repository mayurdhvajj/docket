// "Ask your business": natural-language questions answered from your own data.
// Production: an LLM chooses a tool (query) and phrases the answer. Demo: intent matching.

import { TODAY, addDays, dowIndex, DOW_NAMES, fmtDate } from "../dates";
import { inr, pct } from "../format";
import type { AssistantMsg, State } from "../types";
import { budgetBands, lostReasons, monthly, orderFinancials, productMarginImpact, supplierStats, unpaid } from "./metrics";
import { capacityFor, orderRisk } from "./production";

type Answer = Pick<AssistantMsg, "text" | "table">;

export const SUGGESTED_QUESTIONS = [
  "How much profit did I make this month?",
  "Which products are reducing my margins?",
  "How many enquiries did I lose because of pricing?",
  "Which customers haven't paid?",
  "Can I accept five more orders for Saturday?",
  "What budget range converts the most customers?",
  "Which supplier should I order from?",
  "Aaje ketla orders aavya?",
  "Ketlu payment pending che?",
  "Tomorrow dispatch karvana orders batavo",
];

export function answer(q: string, s: State): Answer {
  const t = q.toLowerCase();
  const gu = /ketl|batavo|aavya|che\b|thayo|karvana/.test(t);

  if (/profit|nafo|kamai|ketlo profit|margin this month|thayo/.test(t) && !/product|reduc|item/.test(t)) {
    const m = monthly(s);
    const cur = m.at(-1)!;
    const prev = m.at(-2)!;
    const last = /last month|gaya mahine|pichhle/.test(t);
    const x = last ? prev : cur;
    const vs = last ? m.at(-3)! : prev;
    const change = vs.profit ? ((x.profit - vs.profit) / vs.profit) * 100 : 0;
    return {
      text: gu
        ? `${x.label} ma estimated gross profit ${inr(x.profit)} thayo (${pct(x.margin)} margin), ${x.orders} completed orders par. ${vs.label} karta ${change >= 0 ? "+" : ""}${change.toFixed(0)}%.`
        : `Estimated gross profit for ${x.label}${last ? "" : " so far"} is ${inr(x.profit)} on ${inr(x.revenue)} revenue (${pct(x.margin)} margin). That's ${change >= 0 ? "up" : "down"} ${Math.abs(change).toFixed(0)}% vs ${vs.label}.`,
      table: { head: ["Month", "Revenue", "Profit", "Margin"], rows: m.slice(-3).map((r) => [r.label, inr(r.revenue), inr(r.profit), pct(r.margin)]) },
    };
  }
  if (/reduc|hurt|lowest margin|margin.*product|product.*margin|drag/.test(t)) {
    const rows = productMarginImpact(s).slice(0, 5);
    return {
      text: `${rows[0].product.name} and ${rows[1].product.name} have the thinnest margins and show up often in boxes. Swapping them first is the quickest way to lift margins.`,
      table: { head: ["Product", "Unit margin", "Used in orders", "Replaced"], rows: rows.map((r) => [r.product.name, pct(r.unitMargin, 0), r.used, r.replacedCount]) },
    };
  }
  if (/lose|lost|losing|gumavya/.test(t)) {
    const lr = lostReasons(s.history);
    const price = lr.find((x) => x.key === "price")!;
    return {
      text: `${price.count} enquiries (worth about ${inr(price.value)}) were lost on price in the last 6 months. Most were under ₹140 per gift. Offering a smaller box earlier could win some back.`,
      table: { head: ["Reason", "Enquiries", "Value"], rows: lr.map((r) => [r.reason, r.count, inr(r.value)]) },
    };
  }
  if (/paid|payment pending|pending payment|baaki|baki|ketlu payment|unpaid|owe/.test(t)) {
    const u = unpaid(s);
    const total = u.reduce((a, x) => a + x.f.balance, 0);
    return {
      text: gu ? `Kul ${inr(total)} payment pending che, ${u.length} orders ma.` : `${u.length} orders have ${inr(total)} outstanding.`,
      table: { head: ["Customer", "Order", "Paid", "Balance"], rows: u.map((x) => [x.c.name, x.o.id, inr(x.f.paid), inr(x.f.balance)]) },
    };
  }
  if (/accept|capacity|more orders|can i take/.test(t)) {
    const dayIdx = DOW_NAMES.findIndex((d) => t.includes(d) || t.includes(d.slice(0, 3)));
    const target = dayIdx >= 0 ? addDays(TODAY, ((dayIdx - dowIndex(TODAY) + 7) % 7) || 7) : addDays(TODAY, 5);
    const nMatch = t.match(/(\d+|five|three|four|two|ten)/);
    const words: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, ten: 10 };
    const n = nMatch ? Number(nMatch[1]) || words[nMatch[1]] : 5;
    const cap = capacityFor(target, s.orders);
    const ok = cap.free >= n;
    const earliest = addDays(TODAY, s.rules.prepDays);
    const tooSoon = target < earliest;
    return {
      text:
        `${fmtDate(target, { dow: true })}: ${cap.booked} order(s) already dispatch around then, so the team has room for about ${cap.free} more (capacity ~${cap.perDay}/day). ` +
        (tooSoon
          ? `But new custom boxes need ${s.rules.prepDays} days of prep, so the earliest new order can ship ${fmtDate(earliest)}. For ${fmtDate(target)}, accept ${Math.min(n, cap.free)} only as ready-stock boxes (no personalisation), or offer ${fmtDate(earliest)}.`
          : ok
            ? `Yes, ${n} more is fine.`
            : `${n} more would overload you. Accept ${cap.free} and offer a later date to the rest.`),
    };
  }
  if (/budget range|convert|conversion/.test(t)) {
    const b = budgetBands(s.history);
    const best = [...b].sort((a, c) => c.rate - a.rate)[0];
    return { text: `${best.label} converts best at ${pct(best.rate, 0)}. Under ₹2k converts least, mostly because 20+ gift requests don't fit.`, table: { head: ["Budget", "Enquiries", "Converted", "Rate"], rows: b.map((x) => [x.label, x.total, x.converted, pct(x.rate, 0)]) } };
  }
  if (/supplier|vendor|order from|kharid/.test(t)) {
    const st = supplierStats(s).sort((a, b) => b.score - a.score);
    const worst = [...st].sort((a, b) => a.supplier.onTimeRate - b.supplier.onTimeRate)[0];
    return {
      text: `${st[0].supplier.name} is your most reliable (${pct(st[0].supplier.onTimeRate * 100, 0)} on time). Be careful with ${worst.supplier.name}: ${pct(worst.supplier.onTimeRate * 100, 0)} on time and ${worst.late} late deliveries. Order personalised prints 1 day earlier than usual.`,
      table: { head: ["Supplier", "On time", "Lead", "Rating"], rows: st.map((x) => [x.supplier.name, pct(x.supplier.onTimeRate * 100, 0), `${x.supplier.avgLeadDays}d`, x.supplier.rating]) },
    };
  }
  if (/dispatch|ship|tomorrow|kale|kal/.test(t)) {
    const day = /today|aaje|aaj/.test(t) ? TODAY : addDays(TODAY, 1);
    const list = s.orders.filter((o) => !["delivered", "dispatched", "cancelled"].includes(o.status) && orderRisk(o).shipDate <= day);
    return {
      text: list.length ? (gu ? `${fmtDate(day)} sudhi ${list.length} orders dispatch karvana che.` : `${list.length} orders need to ship by ${fmtDate(day)}.`) : `Nothing needs to ship by ${fmtDate(day)}.`,
      table: list.length ? { head: ["Order", "Customer", "Deliver by", "Progress"], rows: list.map((o) => [o.id, s.customers.find((c) => c.id === o.customerId)!.name, fmtDate(o.deliverBy), `${orderRisk(o).progress}%`]) } : undefined,
    };
  }
  if (/order|aavya|enquir|today|aaje/.test(t)) {
    const today = s.enquiries.filter((e) => e.createdAt.startsWith(TODAY));
    const yday = s.enquiries.filter((e) => e.createdAt.startsWith(addDays(TODAY, -1)));
    const confirmed = s.orders.filter((o) => o.createdAt.startsWith(TODAY));
    return {
      text: gu
        ? `Aaje ${today.length} navi enquiries aavi (kale ${yday.length}), ane ${confirmed.length} orders confirm thaya. Kul ${s.orders.filter((o) => o.status !== "delivered").length} orders chalu che.`
        : `${today.length} new enquiries today (${yday.length} yesterday), ${confirmed.length} orders confirmed today, ${s.orders.filter((o) => o.status !== "delivered").length} orders in progress.`,
      table: { head: ["Enquiry", "Customer", "Channel", "Stage"], rows: [...today, ...yday].map((e) => [e.title, s.customers.find((c) => c.id === e.customerId)!.name, e.channel, e.stage]) },
    };
  }
  if (/revenue|sales|vechan/.test(t)) {
    const m = monthly(s);
    return { text: `Revenue this month is ${inr(m.at(-1)!.revenue)} across ${m.at(-1)!.orders + s.orders.length} orders.`, table: { head: ["Month", "Revenue", "Orders"], rows: m.map((r) => [r.label, inr(r.revenue), r.orders]) } };
  }
  const o = s.orders.find((x) => t.includes(x.id.slice(1)));
  if (o) {
    const f = orderFinancials(s, o);
    const r = orderRisk(o);
    return { text: `${o.id} (${o.title}) is ${o.status.replace(/_/g, " ")}, ${r.progress}% of tasks done, delivers ${fmtDate(o.deliverBy)}. Paid ${inr(f.paid)} of ${inr(o.total)}. ${r.reasons.join(". ")}` };
  }
  return { text: "I can answer questions about profit, margins, lost enquiries, payments, capacity, budgets, suppliers and dispatch. Try one of the suggestions below." };
}
