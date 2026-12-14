// AI follow-ups: who needs a nudge, with a drafted message.

import { TODAY, daysBetween, fmtDate } from "../dates";
import { inr } from "../format";
import type { Lang, State } from "../types";
import { calcQuote, missingInfo } from "./pricing";
import { orderFinancials } from "./metrics";
import { feedbackAsk } from "./replies";

export type FollowUp = {
  key: string;
  kind: "quote_no_reply" | "approved_unpaid" | "photos_missing" | "supplier_unconfirmed" | "shipment_delayed" | "feedback" | "details_missing";
  title: string;
  detail: string;
  who: string;
  convId?: string;
  orderId?: string;
  enquiryId?: string;
  supplierId?: string;
  ageDays: number;
  draft: string;
  lang: Lang;
  priority: "high" | "medium" | "low";
};

const t = (lang: Lang, en: string, hi: string, gu: string) => (lang === "gu" ? gu : lang === "hi" ? hi : en);

export function computeFollowUps(s: State): FollowUp[] {
  const out: FollowUp[] = [];
  const cust = (id: string) => s.customers.find((c) => c.id === id)!;
  const first = (name: string) => name.split(" ")[0];

  for (const q of s.quotes.filter((q) => q.status === "sent" && q.sentAt)) {
    const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
    const c = cust(e.customerId);
    const lastCustomer = s.messages.filter((m) => m.convId === e.convId && m.from === "customer").at(-1);
    const age = daysBetween(q.sentAt!.slice(0, 10), TODAY);
    if (age >= 2 && (!lastCustomer || lastCustomer.at < q.sentAt!)) {
      const price = calcQuote(q, s.products, s.rules).finalPrice;
      out.push({
        key: `quote:${q.id}`, kind: "quote_no_reply", title: "Quote sent, no reply", who: c.name, detail: `${inr(price)} quote sent ${age} days ago`, convId: e.convId, enquiryId: e.id, ageDays: age, lang: c.language, priority: "medium",
        draft: t(c.language, `Hi ${first(c.name)}! Just checking if you had a look at the gift box 😊 Happy to tweak anything to fit your budget.`, `Hi ${first(c.name)}! Gift box dekha aapne? 😊 Budget ke hisaab se kuch bhi change kar sakte hain.`, `Hi ${first(c.name)}! Gift box joyu tame? 😊 Kai pan change karvu hoy to janavjo.`),
      });
    }
  }
  for (const o of s.orders.filter((o) => o.status === "awaiting_advance")) {
    const c = cust(o.customerId);
    const f = orderFinancials(s, o);
    const claimed = s.payments.some((p) => p.orderId === o.id && p.status === "claimed");
    if (claimed) continue;
    const e = s.enquiries.find((x) => x.id === o.enquiryId);
    out.push({
      key: `unpaid:${o.id}`, kind: "approved_unpaid", title: "Approved but not paid", who: c.name, detail: `${inr(f.advanceDue)} advance pending for ${o.id}`, orderId: o.id, convId: e?.convId, ageDays: daysBetween(o.createdAt.slice(0, 10), TODAY), lang: c.language, priority: "high",
      draft: t(c.language, `Hi ${first(c.name)}! To start preparing your box, please pay the ${inr(f.advanceDue)} advance: pay.docket.in/${o.id.slice(1)} 🙏`, `Hi ${first(c.name)}! Box ki taiyari shuru karne ke liye ${inr(f.advanceDue)} advance pay kar dijiye: pay.docket.in/${o.id.slice(1)} 🙏`, `Hi ${first(c.name)}! Box ni taiyari sharu karva ${inr(f.advanceDue)} advance pay karsho: pay.docket.in/${o.id.slice(1)} 🙏`),
    });
  }
  for (const o of s.orders.filter((o) => !["delivered", "cancelled", "dispatched"].includes(o.status))) {
    const photoTask = o.tasks.find((x) => x.kind === "collect" && x.title.toLowerCase().includes("photo") && x.status !== "done");
    if (photoTask) {
      const c = cust(o.customerId);
      const e = s.enquiries.find((x) => x.id === o.enquiryId);
      out.push({
        key: `photos:${o.id}`, kind: "photos_missing", title: "Photographs missing", who: c.name, detail: `Needed by ${fmtDate(photoTask.due)} for ${o.id}`, orderId: o.id, convId: e?.convId, ageDays: Math.max(0, daysBetween(photoTask.due, TODAY)), lang: c.language, priority: photoTask.due <= TODAY ? "high" : "medium",
        draft: t(c.language, `Hi ${first(c.name)}! Could you share 2–3 photos for the personalised gifts by ${fmtDate(photoTask.due)}? You can upload them here: docket.in/f/${o.id.slice(1)} 📸`, `Hi ${first(c.name)}! Personalised gifts ke liye 2–3 photos ${fmtDate(photoTask.due)} tak bhej dijiye? Yahan upload kar sakte hain: docket.in/f/${o.id.slice(1)} 📸`, `Hi ${first(c.name)}! Personalised gifts mate 2–3 photos ${fmtDate(photoTask.due)} sudhi mokalsho? Ahiya upload kari shako: docket.in/f/${o.id.slice(1)} 📸`),
      });
    }
    if (o.shipment?.status === "delayed") {
      const c = cust(o.customerId);
      out.push({ key: `ship:${o.id}`, kind: "shipment_delayed", title: "Shipment delayed", who: c.name, detail: `${o.shipment.carrier} · new ETA ${fmtDate(o.shipment.eta)}`, orderId: o.id, ageDays: 0, lang: c.language, priority: "high", draft: t(c.language, `Hi ${first(c.name)}, a quick heads-up: the courier has a short delay. New delivery date is ${fmtDate(o.shipment.eta)}. Sorry about this! 🙏`, `Hi ${first(c.name)}, courier mein thoda delay hai. Nayi delivery date ${fmtDate(o.shipment.eta)} hai. Sorry! 🙏`, `Hi ${first(c.name)}, courier ma thodu delay che. Navi delivery tarikh ${fmtDate(o.shipment.eta)} che. Sorry! 🙏`) });
    }
  }
  for (const sup of s.suppliers.filter((x) => x.pendingConfirmations > 0)) {
    out.push({ key: `sup:${sup.id}`, kind: "supplier_unconfirmed", title: "Supplier hasn't confirmed stock", who: sup.name, detail: `${sup.pendingConfirmations} purchase request(s) waiting · on-time ${Math.round(sup.onTimeRate * 100)}%`, supplierId: sup.id, ageDays: 1, lang: "en", priority: sup.onTimeRate < 0.8 ? "high" : "medium", draft: `Hi ${sup.name.split(" ")[0]} team, please confirm stock and dispatch date for our pending order today. We need it latest by ${fmtDate(TODAY)} evening. Thank you!` });
  }
  for (const o of s.orders.filter((o) => o.status === "delivered" && !o.feedback)) {
    const c = cust(o.customerId);
    const e = s.enquiries.find((x) => x.id === o.enquiryId);
    out.push({ key: `fb:${o.id}`, kind: "feedback", title: "Delivered, no feedback yet", who: c.name, detail: `${o.id} delivered ${fmtDate(o.shipment?.eta)}`, orderId: o.id, convId: e?.convId, ageDays: o.shipment ? daysBetween(o.shipment.eta, TODAY) : 0, lang: c.language, priority: "low", draft: feedbackAsk(first(c.name), c.language) });
  }
  for (const e of s.enquiries.filter((e) => e.stage === "collecting")) {
    const miss = missingInfo(e.req);
    const c = cust(e.customerId);
    const last = s.messages.filter((m) => m.convId === e.convId).at(-1);
    if (miss.length && last && last.from !== "customer" && daysBetween(last.at.slice(0, 10), TODAY) >= 1) {
      out.push({ key: `det:${e.id}`, kind: "details_missing", title: "Waiting on customer details", who: c.name, detail: miss.map((m) => m.label).join(", "), convId: e.convId, enquiryId: e.id, ageDays: daysBetween(last.at.slice(0, 10), TODAY), lang: c.language, priority: "medium", draft: t(c.language, `Hi ${first(c.name)}! Just need ${miss.slice(0, 2).map((m) => m.label.toLowerCase()).join(" and ")} to send your quote 😊`, `Hi ${first(c.name)}! Quote bhejne ke liye bas ${miss.slice(0, 2).map((m) => m.label.toLowerCase()).join(" aur ")} chahiye 😊`, `Hi ${first(c.name)}! Quote mokalva mate fakt ${miss.slice(0, 2).map((m) => m.label.toLowerCase()).join(" ane ")} joie che 😊`) });
    }
  }
  const done = new Map(s.followUps.map((f) => [f.key, f]));
  const rank = { high: 0, medium: 1, low: 2 };
  return out.filter((f) => !done.has(f.key)).sort((a, b) => rank[a.priority] - rank[b.priority] || b.ageDays - a.ageDays);
}
