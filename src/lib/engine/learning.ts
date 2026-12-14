// "A business that learns from every completed order": find similar past orders and
// turn what converted into three ready options for a new enquiry.

import type { HistoryOrder, Product, Requirements, Rules } from "../types";
import { buildCombination, calcQuote, type Style } from "./pricing";

export function similarOrders(req: Requirements, history: HistoryOrder[], limit = 5) {
  const scored = history.map((h) => {
    let s = 0;
    if (req.recipient && h.recipient.toLowerCase() === req.recipient.toLowerCase()) s += 3;
    if (req.occasion && h.occasion.toLowerCase().includes(req.occasion.toLowerCase().replace(/\d+th /, ""))) s += 2;
    if (req.budget) s += Math.max(0, 2 - Math.abs(h.budget - req.budget) / 1000);
    if (req.quantity) s += Math.max(0, 1.5 - Math.abs(h.qty - req.quantity) / 8);
    if (req.likes.includes("romantic") && h.style === "romantic") s += 1;
    if (h.converted) s += 1;
    return { h, s };
  });
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.h);
}

export function insightsFor(req: Requirements, history: HistoryOrder[]) {
  const sim = similarOrders(req, history, 30);
  const conv = sim.filter((h) => h.converted);
  const rate = sim.length ? Math.round((conv.length / sim.length) * 100) : 0;
  const styleCount = new Map<string, number>();
  for (const h of conv) styleCount.set(h.style, (styleCount.get(h.style) ?? 0) + 1);
  const topStyle = [...styleCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "romantic";
  const productCount = new Map<string, number>();
  for (const h of conv) for (const p of h.productIds) productCount.set(p, (productCount.get(p) ?? 0) + 1);
  const favourites = [...productCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id);
  const avgMargin = conv.length ? conv.reduce((a, h) => a + (h.price - h.cost) / h.price, 0) / conv.length * 100 : 0;
  const replaced = new Map<string, number>();
  for (const h of sim) for (const p of h.replaced) replaced.set(p, (replaced.get(p) ?? 0) + 1);
  const oftenReplaced = [...replaced.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { sampleSize: sim.length, conversionRate: rate, topStyle, favourites, avgMargin, oftenReplaced };
}

export function threeOptions(req: Requirements, products: Product[], rules: Rules, history: HistoryOrder[]) {
  const ins = insightsFor(req, history);
  const styles: Style[] = ["romantic", "personalised", "premium"];
  return styles.map((style) => {
    const combo = buildCombination({ ...req, include: Array.from(new Set([...req.include, ...(style === ins.topStyle ? ins.favourites.slice(0, 2) : [])])) }, products, rules, style);
    const calc = calcQuote({ items: combo.items, packaging: req.packaging ?? (req.individuallyWrapped ? "premium" : "standard"), individuallyWrapped: !!req.individuallyWrapped, price: combo.price, discountPct: 0 }, products, rules);
    return { style, label: combo.label, combo, calc, recommended: style === ins.topStyle };
  });
}
