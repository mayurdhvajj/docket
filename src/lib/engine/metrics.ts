// Business metrics derived from state. Used by Home, Analytics and the AI assistant.

import { TODAY, addDays, daysBetween } from "../dates";
import type { HistoryOrder, Order, State } from "../types";
import { calcQuote } from "./pricing";
import { orderRisk } from "./production";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The last six months up to and including the current one, as "YYYY-MM". */
export function lastMonths(n = 6) {
  const [y, m] = TODAY.slice(0, 7).split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const t = y * 12 + (m - 1) - (n - 1 - i);
    return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
  });
}
export const monthLabel = (m: string) => SHORT[Number(m.slice(5, 7)) - 1];

export function paidFor(s: State, orderId: string) {
  return s.payments.filter((p) => p.orderId === orderId && p.status === "verified" && p.kind !== "refund").reduce((a, p) => a + p.amount, 0) -
    s.payments.filter((p) => p.orderId === orderId && p.status === "refunded").reduce((a, p) => a + p.amount, 0);
}

export function orderFinancials(s: State, o: Order) {
  const q = s.quotes.find((x) => x.id === o.quoteId);
  const est = q ? calcQuote(q, s.products, s.rules) : undefined;
  const actualExpenses = s.expenses.filter((e) => e.orderId === o.id).reduce((a, e) => a + e.amount, 0);
  const paid = paidFor(s, o.id);
  const balance = o.total - paid;
  const estCost = est?.totalCost ?? 0;
  const actualProfit = o.total - Math.max(actualExpenses, o.status === "delivered" ? actualExpenses : estCost);
  return { estCost, estProfit: o.total - estCost, estMargin: est?.margin ?? 0, actualExpenses, paid, balance, actualProfit, advanceDue: Math.round((o.total * s.rules.advancePct) / 100) };
}

export function monthly(s: State) {
  const cur = TODAY.slice(0, 7);
  return lastMonths().map((m) => {
    const hist = s.history.filter((h) => h.converted && h.date.startsWith(m));
    let revenue = hist.reduce((a, h) => a + h.price, 0);
    let cost = hist.reduce((a, h) => a + h.cost, 0);
    // Live orders count in the month they were created (demo seed orders all land in the current month).
    const orders = s.orders.filter((o) => o.status !== "cancelled" && (s.history.length ? m === cur : o.createdAt.startsWith(m)));
    for (const o of orders) {
      revenue += o.total;
      cost += orderFinancials(s, o).estCost;
    }
    const enquiries = s.history.filter((h) => h.date.startsWith(m)).length + (s.history.length ? (m === cur ? s.enquiries.length : 0) : s.enquiries.filter((e) => e.createdAt.startsWith(m)).length);
    return { month: m, label: monthLabel(m), revenue, cost, profit: revenue - cost, margin: revenue ? ((revenue - cost) / revenue) * 100 : 0, orders: hist.length + orders.length, enquiries };
  });
}

export function budgetBands(history: HistoryOrder[]) {
  const bands = [
    { label: "Under ₹2k", min: 0, max: 2000 },
    { label: "₹2k–3k", min: 2000, max: 3000 },
    { label: "₹3k–5k", min: 3000, max: 5000 },
    { label: "₹5k–8k", min: 5000, max: 8000 },
    { label: "₹8k+", min: 8000, max: Infinity },
  ];
  return bands.map((b) => {
    const hs = history.filter((h) => h.style !== "corporate" && h.budget >= b.min && h.budget < b.max);
    const conv = hs.filter((h) => h.converted).length;
    return { ...b, total: hs.length, converted: conv, rate: hs.length ? (conv / hs.length) * 100 : 0 };
  });
}

export function lostReasons(history: HistoryOrder[]) {
  const lost = history.filter((h) => !h.converted);
  const by = (r: string) => lost.filter((h) => h.lostReason === r);
  return [
    { reason: "Price too high", key: "price", count: by("price").length, value: by("price").reduce((a, h) => a + h.budget, 0) },
    { reason: "Couldn't meet date", key: "timing", count: by("timing").length, value: by("timing").reduce((a, h) => a + h.budget, 0) },
    { reason: "Stopped replying", key: "no_reply", count: by("no_reply").length, value: by("no_reply").reduce((a, h) => a + h.budget, 0) },
  ];
}

/** Products that drag margin down: low unit margin × how often they're used. */
export function productMarginImpact(s: State) {
  const usage = new Map<string, number>();
  for (const h of s.history) if (h.converted) for (const id of h.productIds) usage.set(id, (usage.get(id) ?? 0) + 1);
  return s.products
    .filter((p) => p.category === "gift" || p.category === "personalised")
    .map((p) => {
      const unitMargin = p.price ? ((p.price - p.cost) / p.price) * 100 : 0;
      const used = usage.get(p.id) ?? 0;
      return { product: p, unitMargin, used, replacedCount: s.history.filter((h) => h.replaced.includes(p.id)).length };
    })
    .sort((a, b) => a.unitMargin - b.unitMargin);
}

export function supplierStats(s: State) {
  return s.suppliers.map((sup) => {
    const late = s.history.filter((h) => h.supplierLate.includes(sup.id)).length;
    const spend = s.expenses.filter((e) => e.supplierId === sup.id).reduce((a, e) => a + e.amount, 0);
    const products = s.products.filter((p) => p.supplierId === sup.id);
    const score = sup.onTimeRate * 60 + sup.rating * 8 - sup.avgLeadDays * 2;
    return { supplier: sup, late, spend, products, score };
  });
}

export function homeKpis(s: State) {
  const todayEnq = s.enquiries.filter((e) => e.stage === "new" || e.createdAt.slice(0, 10) >= addDays(TODAY, -1)).length;
  const awaiting = s.quotes.filter((q) => q.status === "awaiting_approval").length + s.messages.filter((m) => m.status === "draft").length;
  const confirmed = s.orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length;
  const pending = s.orders.reduce((a, o) => a + Math.max(0, orderFinancials(s, o).balance), 0);
  const expected = s.orders.filter((o) => o.status !== "cancelled").reduce((a, o) => a + o.total, 0) + s.quotes.filter((q) => q.status === "sent").reduce((a, q) => a + calcQuote(q, s.products, s.rules).finalPrice, 0);
  const estProfit = s.orders.filter((o) => o.status !== "cancelled").reduce((a, o) => a + orderFinancials(s, o).estProfit, 0);
  const atRisk = s.orders.filter((o) => orderRisk(o).level === "risk").length;
  const aiHandled = s.messages.filter((m) => m.from === "ai" && m.status === "sent").length;
  return { newEnquiries: todayEnq, awaiting, confirmed, pending, expected, estProfit, atRisk, aiHandled };
}

export function unpaid(s: State) {
  return s.orders
    .filter((o) => o.status !== "cancelled")
    .map((o) => ({ o, f: orderFinancials(s, o), c: s.customers.find((c) => c.id === o.customerId)! }))
    .filter((x) => x.f.balance > 0)
    .sort((a, b) => b.f.balance - a.f.balance);
}

export const staleDays = (iso: string) => daysBetween(iso.slice(0, 10), TODAY);
