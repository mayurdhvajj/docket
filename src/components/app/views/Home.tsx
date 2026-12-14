"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AlertTriangle, ArrowRight, BadgeIndianRupee, CheckCircle2, Clock, MessageSquareWarning, Sparkles, Split, Truck } from "lucide-react";
import { useStore, useStoreStatus, base } from "@/lib/store";
import { homeKpis, monthly } from "@/lib/engine/metrics";
import { orderRisk } from "@/lib/engine/production";
import { calcQuote } from "@/lib/engine/pricing";
import { computeFollowUps } from "@/lib/engine/followups";
import { TODAY, addDays, fmtDate } from "@/lib/dates";
import { cx, inr, pct } from "@/lib/format";
import { Page } from "../Shell";
import { BarChart, Button, Panel, PanelHead, Progress, Stat, Tag } from "../ui";

function hourGreeting() {
  const h = Number((new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false })).slice(0, 2));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function GetStarted() {
  const s = useStore();
  const steps = [
    { done: s.business.name !== "My business" && !!s.business.upiId, title: "Add your business name and UPI ID", href: `${base()}/integrations`, cta: "Set up" },
    { done: s.products.length > 0, title: "Add your products and costs (CSV import or one by one)", href: `${base()}/catalogue`, cta: "Catalogue" },
    { done: s.messages.some((m) => !!m.externalId), title: "Connect WhatsApp and Instagram, then message your number to test", href: `${base()}/integrations`, cta: "Connect" },
    { done: s.rules.mode !== "copilot" || s.rules.minMargin !== 25, title: "Check your pricing rules and pick an automation mode", href: `${base()}/automations`, cta: "Rules" },
  ];
  if (steps.every((x) => x.done)) return null;
  return (
    <Panel className="mb-5">
      <PanelHead title="Set up your workspace" sub={`${steps.filter((x) => x.done).length} of ${steps.length} done. Replies wait for your approval (Copilot mode) until you change it.`} />
      <ul className="divide-y divide-line">
        {steps.map((x) => (
          <li key={x.title} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
            <CheckCircle2 size={16} className={x.done ? "text-ok" : "text-line-2"} />
            <span className={cx("flex-1", x.done && "text-ink-3 line-through")}>{x.title}</span>
            {!x.done && <Link href={x.href}><Button size="sm">{x.cta} <ArrowRight size={12} /></Button></Link>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function HomeView() {
  const s = useStore();
  const live = useStoreStatus().mode === "live";
  const k = useMemo(() => homeKpis(s), [s]);
  const months = useMemo(() => monthly(s), [s]);
  const fu = useMemo(() => computeFollowUps(s), [s]);

  const attention = useMemo(() => {
    const out: { key: string; icon: typeof Clock; tone: "bad" | "warn" | "accent"; title: string; sub: string; href: string; cta: string }[] = [];
    for (const m of s.messages.filter((x) => x.status === "draft")) {
      const c = s.conversations.find((v) => v.id === m.convId)!;
      const cu = s.customers.find((x) => x.id === c.customerId)!;
      out.push({ key: m.id, icon: Sparkles, tone: "accent", title: `Reply to ${cu.name} is waiting for you`, sub: m.needsApproval ?? "Draft ready", href: `${base()}/inbox?c=${c.id}`, cta: "Review" });
    }
    for (const e of s.enquiries) for (const c of e.conflicts.filter((x) => !x.resolved)) {
      const cu = s.customers.find((x) => x.id === e.customerId)!;
      out.push({ key: c.id, icon: Split, tone: "warn", title: `${cu.name}: conflicting ${c.field.toLowerCase()}`, sub: c.message, href: `${base()}/enquiries?e=${e.id}`, cta: "Resolve" });
    }
    for (const p of s.payments.filter((x) => x.status === "claimed")) {
      const o = s.orders.find((x) => x.id === p.orderId)!;
      const cu = s.customers.find((x) => x.id === o.customerId)!;
      out.push({ key: p.id, icon: BadgeIndianRupee, tone: "bad", title: `${cu.name} says “payment done” for ${o.id}`, sub: `${inr(p.amount)} claimed${p.screenshot ? " with screenshot" : ""}. Not marked paid until verified.`, href: `${base()}/payments`, cta: "Verify" });
    }
    for (const q of s.quotes.filter((x) => x.status === "awaiting_approval")) {
      const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
      const cu = s.customers.find((x) => x.id === e.customerId)!;
      const c = calcQuote(q, s.products, s.rules);
      out.push({ key: q.id, icon: MessageSquareWarning, tone: "accent", title: `Quote for ${cu.name} needs approval`, sub: `${inr(c.finalPrice)} · ${pct(c.margin)} margin · ${e.title}`, href: `${base()}/quotes?q=${q.id}`, cta: "Open" });
    }
    for (const o of s.orders) {
      const r = orderRisk(o);
      if (r.level === "risk") out.push({ key: o.id, icon: AlertTriangle, tone: "bad", title: `${o.id} may miss ${fmtDate(o.deliverBy)}`, sub: r.reasons.join(" · "), href: `${base()}/production?o=${encodeURIComponent(o.id)}`, cta: "Plan" });
    }
    return out;
  }, [s]);

  const openQuotes = s.quotes.filter((q) => q.status === "sent");

  return (
    <Page>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] text-ink-3">{fmtDate(TODAY, { dow: true, year: true })}</p>
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.03em]">{live ? `${hourGreeting()}, ${s.business.owner.split(" ")[0] || "there"}` : "Good morning"} <span className="font-serif text-[30px] font-normal italic text-accent">☀︎</span></h1>
          <p className="mt-0.5 text-[13px] text-ink-3">
            {attention.length ? `${attention.length} things need you today.` : "Nothing needs you right now."}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`${base()}/inbox`}><Button variant="primary">Open inbox <ArrowRight size={14} /></Button></Link>
        </div>
      </div>

      {live && <GetStarted />}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Open enquiries" value={s.enquiries.filter((e) => ["new", "collecting", "quoted"].includes(e.stage)).length} sub={`${k.newEnquiries} new or today`} />
        <Stat label="Awaiting approval" value={k.awaiting} sub="replies & quotes" />
        <Stat label="Active orders" value={k.confirmed} sub={`${k.atRisk} at risk`} tone={k.atRisk ? "bad" : undefined} />
        <Stat label="Still to collect" value={inr(k.pending)} sub={`${s.payments.filter((p) => p.status === "claimed").length} “paid” claims to check`} />
        <Stat label="Expected revenue" value={inr(k.expected)} sub="orders + open quotes" />
        <Stat label="Est. profit (active)" value={inr(k.estProfit)} sub="after all costs" tone="ok" />
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel>
          <PanelHead title="Needs your attention" sub="Sorted by what costs you money first" right={<Tag tone="accent">{attention.length}</Tag>} />
          <ul className="mt-2 divide-y divide-line-2">
            {attention.slice(0, 8).map((a) => (
              <li key={a.key} className="flex items-center gap-3 px-4 py-3">
                <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", a.tone === "bad" ? "bg-bad-soft text-bad" : a.tone === "warn" ? "bg-warn-soft text-warn" : "bg-accent-soft text-accent-ink")}><a.icon size={15} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{a.title}</p>
                  <p className="truncate text-[11.5px] text-ink-3">{a.sub}</p>
                </div>
                <Link href={a.href}><Button size="sm">{a.cta}</Button></Link>
              </li>
            ))}
            {!attention.length && <li className="flex items-center gap-2 px-4 py-6 text-[13px] text-ok"><CheckCircle2 size={16} /> All clear.</li>}
          </ul>
        </Panel>

        <DispatchPanel />
      </div>

      <div className="mt-4">
        <Panel>
          <PanelHead title="Gross profit by month" sub="Completed orders, plus this month's active orders at estimated cost" right={<Link href={`${base()}/analytics`} className="text-[12px] font-semibold text-accent-ink hover:underline">Analytics →</Link>} />
          <div className="px-4 pb-3 pt-2">
            <BarChart label="Gross profit by month" data={months.map((m) => ({ label: m.label, value: m.profit, sub: `${pct(m.margin)} margin · ${inr(m.revenue)} revenue` }))} format={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : inr(v))} />
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Panel className="p-4">
          <p className="text-[12px] font-semibold text-ink-3">Quotes waiting on customers</p>
          <p className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em]">{inr(openQuotes.reduce((a, q) => a + q.price, 0))}</p>
          <p className="mt-2 text-[11.5px] text-ink-3">{openQuotes.length ? `${openQuotes.length} sent ${openQuotes.length === 1 ? "quote" : "quotes"} with no reply yet` : "No quotes waiting"}</p>
          <Link href={`${base()}/quotes`} className="mt-2 inline-block text-[12px] font-semibold text-accent-ink hover:underline">See quotes →</Link>
        </Panel>
        <Panel className="p-4">
          <p className="text-[12px] font-semibold text-ink-3">Follow-ups due</p>
          <p className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em]">{fu.length}</p>
          <p className="mt-2 text-[11.5px] text-ink-3">{fu.slice(0, 2).map((f) => `${f.who.split(" (")[0]}: ${f.title.toLowerCase()}`).join(" · ")}</p>
          <Link href={`${base()}/follow-ups`} className="mt-2 inline-block text-[12px] font-semibold text-accent-ink hover:underline">Review drafts →</Link>
        </Panel>
        <Panel className="p-4">
          <p className="text-[12px] font-semibold text-ink-3">Money in this month</p>
          <p className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em]">{inr(s.payments.filter((p) => p.status === "verified" && p.at.startsWith(TODAY.slice(0, 7))).reduce((a, p) => a + p.amount, 0))}</p>
          <p className="mt-2 text-[11.5px] text-ink-3">Payments you confirmed in your account. A customer saying “paid” doesn&apos;t count until you check.</p>
        </Panel>
      </div>
    </Page>
  );
}

/** Orders still to ship, soonest first. */
function DispatchPanel() {
  const s = useStore();
  const dispatch = useMemo(
    () => s.orders.filter((o) => !["delivered", "cancelled", "dispatched"].includes(o.status)).map((o) => ({ o, r: orderRisk(o), c: s.customers.find((x) => x.id === o.customerId)! })).sort((a, b) => a.r.shipDate.localeCompare(b.r.shipDate)),
    [s],
  );
  return (
        <Panel>
          <PanelHead title="Upcoming dispatch" sub="Ship date = delivery date − 2 days in transit" right={<Truck size={15} className="text-ink-3" />} />
          <ul className="mt-2 divide-y divide-line-2">
            {!dispatch.length && <li className="px-4 py-6 text-[13px] text-ink-3">Nothing to ship yet.</li>}
            {dispatch.slice(0, 7).map(({ o, r, c }) => (
              <li key={o.id}>
                <Link href={`${base()}/production?o=${encodeURIComponent(o.id)}`} className="block px-4 py-2.5 hover:bg-bg">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate font-semibold">{o.id} · {c.name}</span>
                    <Tag tone={r.level === "risk" ? "bad" : r.level === "watch" ? "warn" : "ok"}>{r.shipDate <= TODAY ? "Ship today" : r.shipDate === addDays(TODAY, 1) ? "Ship tomorrow" : `Ship ${fmtDate(r.shipDate)}`}</Tag>
                  </div>
                  <Progress value={r.progress} tone={r.level === "risk" ? "bad" : r.level === "watch" ? "warn" : "ok"} className="mt-1.5" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
  );
}
