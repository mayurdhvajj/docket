// Production planning: works backwards from the delivery date.

import { TODAY, addDays, daysBetween } from "../dates";
import type { Order, Product, Quote, Rules, Task } from "../types";
import { FILLER_ID } from "./pricing";

export const TRANSIT_DAYS = 2;

export function generateTasks(orderId: string, deliverBy: string, quote: Quote, products: Product[], rules: Rules): Task[] {
  const map = new Map(products.map((p) => [p.id, p]));
  const ship = addDays(deliverBy, -TRANSIT_DAYS);
  const ps = quote.items.map((i) => ({ i, p: map.get(i.productId) })).filter((x) => x.p) as { i: Quote["items"][number]; p: Product }[];
  const tasks: Task[] = [];
  let n = 0;
  const t = (title: string, due: string, kind: Task["kind"], productId?: string) =>
    tasks.push({ id: `${orderId}-t${++n}`, title, due, status: "todo", kind, productId });

  const start = addDays(ship, -rules.prepDays);
  t("Collect advance payment", start, "payment");
  const personalised = ps.filter((x) => x.p.category === "personalised");
  const maxPLead = Math.max(0, ...personalised.map((x) => x.p.leadDays));
  if (ps.some((x) => x.p.needsPhoto)) t("Receive personalisation photos", addDays(ship, -(maxPLead + 2)), "collect");
  if (ps.some((x) => x.p.needsSize)) t("Confirm clothing size", addDays(ship, -4), "collect");
  for (const { i, p } of ps) {
    if (p.id === FILLER_ID || p.category === "filler") {
      t(`Pick ${i.qty} smaller gifts from stock`, addDays(ship, -2), "purchase", p.id);
    } else if (p.category === "personalised") {
      t(`Design & print ${p.name}`, addDays(ship, -Math.max(1, p.leadDays - 1)), "produce", p.id);
    } else if (p.category !== "packaging") {
      t(`Purchase ${p.name}${i.qty > 1 ? ` × ${i.qty}` : ""}`, addDays(ship, -(p.leadDays + 1)), "purchase", p.id);
    }
  }
  const count = ps.reduce((s, x) => s + x.i.qty, 0);
  t(quote.individuallyWrapped ? `Wrap ${count} individual packages` : `Pack ${count} items`, addDays(ship, -1), "pack");
  t("Final quality check & photos", addDays(ship, -1), "qc");
  t("Pack & hand to courier", ship, "ship");
  return tasks.sort((a, b) => a.due.localeCompare(b.due));
}

export type Risk = { level: "ok" | "watch" | "risk"; reasons: string[]; overdue: Task[]; dueToday: Task[]; progress: number; shipDate: string; slackDays: number };

export function orderRisk(o: Order): Risk {
  const open = o.tasks.filter((t) => t.status !== "done");
  const overdue = open.filter((t) => t.due < TODAY);
  const dueToday = open.filter((t) => t.due === TODAY);
  const shipDate = addDays(o.deliverBy, -TRANSIT_DAYS);
  const slackDays = daysBetween(TODAY, shipDate);
  const progress = o.tasks.length ? Math.round(((o.tasks.length - open.length) / o.tasks.length) * 100) : 0;
  const reasons: string[] = [];
  if (["dispatched", "delivered", "cancelled"].includes(o.status)) return { level: "ok", reasons, overdue: [], dueToday: [], progress: 100, shipDate, slackDays };
  if (o.shipment?.status === "delayed") reasons.push("Shipment delayed");
  if (overdue.length) reasons.push(`${overdue.length} overdue: ${overdue[0].title}`);
  if (slackDays < 0) reasons.push("Past dispatch date");
  if (slackDays <= 1 && open.length > 2) reasons.push(`${open.length} tasks left, dispatch ${slackDays <= 0 ? "today" : "tomorrow"}`);
  const level = overdue.length || slackDays < 0 || o.shipment?.status === "delayed" ? "risk" : reasons.length || dueToday.length ? "watch" : "ok";
  return { level, reasons, overdue, dueToday, progress, shipDate, slackDays };
}

/** Can we accept N more orders for a given date? Simple capacity model: owner can prep ~6 orders per day. */
export function capacityFor(date: string, orders: Order[], perDay = 6) {
  const shipping = orders.filter((o) => !["delivered", "cancelled", "dispatched"].includes(o.status) && addDays(o.deliverBy, -TRANSIT_DAYS) === addDays(date, -TRANSIT_DAYS)).length;
  return { booked: shipping, free: Math.max(0, perDay - shipping), perDay };
}
