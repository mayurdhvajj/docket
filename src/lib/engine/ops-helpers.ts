// Small presentation helpers shared by the ops views (orders, production, payments).

import type { Order, Payment, Product, State, Supplier } from "../types";

export const ORDER_STATUS: Record<Order["status"], { label: string; tone: "ok" | "warn" | "bad" | "neutral" | "accent" | "ink" }> = {
  awaiting_advance: { label: "Awaiting advance", tone: "warn" },
  in_production: { label: "In production", tone: "accent" },
  ready: { label: "Ready to ship", tone: "ok" },
  dispatched: { label: "Dispatched", tone: "ink" },
  delivered: { label: "Delivered", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "bad" },
};

export const PAYMENT_STATUS: Record<Payment["status"], { label: string; tone: "ok" | "warn" | "bad" | "neutral" | "accent" }> = {
  link_sent: { label: "Link sent", tone: "neutral" },
  claimed: { label: "Claimed, unverified", tone: "warn" },
  verified: { label: "Verified", tone: "ok" },
  failed: { label: "Not found", tone: "bad" },
  refunded: { label: "Refunded", tone: "accent" },
};

export const METHOD_LABEL: Record<Payment["method"], string> = { upi: "UPI", card: "Card", bank: "Bank transfer", cash: "Cash", link: "Payment link" };

/** Suppliers whose products are in this order and who are often late. */
export function lateSuppliersFor(s: State, o: Order): Supplier[] {
  const q = s.quotes.find((x) => x.id === o.quoteId);
  if (!q) return [];
  const ids = new Set(q.items.map((i) => s.products.find((p) => p.id === i.productId)?.supplierId).filter(Boolean) as string[]);
  return s.suppliers.filter((sup) => ids.has(sup.id) && sup.onTimeRate < 0.8);
}

export function supplierScore(sup: Supplier) {
  return sup.onTimeRate * 60 + sup.rating * 8 - sup.avgLeadDays * 2;
}

export const unitMargin = (p: Product) => (p.price ? ((p.price - p.cost) / p.price) * 100 : 0);
