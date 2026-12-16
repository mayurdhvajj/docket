"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PackageCheck, Plus, Receipt, RotateCcw, Send, Truck } from "lucide-react";
import { useStore } from "@/lib/store";
import { addExpense, createPaymentLink, refundPayment, setOrderStatus } from "@/lib/actions";
import { orderFinancials } from "@/lib/engine/metrics";
import { orderRisk } from "@/lib/engine/production";
import { calcQuote } from "@/lib/engine/pricing";
import { METHOD_LABEL, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/engine/ops-helpers";
import { TODAY, fmtDate, fmtTime, relDays } from "@/lib/dates";
import { cx, inr, pct } from "@/lib/format";
import type { Expense, Order } from "@/lib/types";
import { Page } from "../Shell";
import { Button, ChannelBadge, Drawer, Empty, Input, PageHeader, Panel, Progress, Segmented, Select, Stat, Tag, toast } from "../ui";

type Filter = "all" | "active" | Order["status"];

export function OrdersView() {
  const s = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [filter, setFilter] = useState<Filter>("active");
  const openId = params.get("o");
  const setOpen = (id: string | null) => router.replace(id ? `${path}?o=${encodeURIComponent(id)}` : path, { scroll: false });

  const rows = useMemo(
    () =>
      s.orders
        .map((o) => ({ o, f: orderFinancials(s, o), r: orderRisk(o), c: s.customers.find((x) => x.id === o.customerId)!, e: s.enquiries.find((x) => x.id === o.enquiryId) }))
        .sort((a, b) => a.o.deliverBy.localeCompare(b.o.deliverBy)),
    [s],
  );
  const shown = rows.filter(({ o }) => (filter === "all" ? true : filter === "active" ? !["delivered", "cancelled"].includes(o.status) : o.status === filter));
  const active = rows.filter(({ o }) => !["delivered", "cancelled"].includes(o.status));
  const count = (f: Filter) => rows.filter(({ o }) => (f === "all" ? true : f === "active" ? !["delivered", "cancelled"].includes(o.status) : o.status === f)).length;

  return (
    <Page>
      <PageHeader title="Orders" sub="Every confirmed order, with what's paid, what it costs and whether it will make its date" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Active orders" value={active.length} sub={`${active.filter((x) => x.r.level === "risk").length} at risk`} tone={active.some((x) => x.r.level === "risk") ? "bad" : undefined} />
        <Stat label="Order value (active)" value={inr(active.reduce((a, x) => a + x.o.total, 0))} />
        <Stat label="Balance to collect" value={inr(active.reduce((a, x) => a + Math.max(0, x.f.balance), 0))} />
        <Stat label="Est. profit (active)" value={inr(active.reduce((a, x) => a + x.f.estProfit, 0))} tone="ok" />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={(["active", "awaiting_advance", "in_production", "ready", "dispatched", "delivered", "all"] as Filter[]).map((f) => ({
            value: f,
            label: <>{f === "all" ? "All" : f === "active" ? "Active" : ORDER_STATUS[f as Order["status"]].label} <span className="text-ink-3">{count(f)}</span></>,
          }))}
        />
      </div>

      <Panel className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[880px] text-[12.5px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-3">
              <th className="px-4 py-2.5">Order</th>
              <th className="px-3 py-2.5">Customer</th>
              <th className="px-3 py-2.5">Deliver by</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Paid</th>
              <th className="px-3 py-2.5 text-right">Est. profit</th>
              <th className="px-4 py-2.5">Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-2">
            {shown.map(({ o, f, r, c, e }) => (
              <tr key={o.id} onClick={() => setOpen(o.id)} className="cursor-pointer hover:bg-bg">
                <td className="px-4 py-3">
                  <p className="font-mono font-semibold">{o.id}</p>
                  <p className="max-w-[220px] truncate text-[11.5px] text-ink-3">{o.title}</p>
                </td>
                <td className="px-3 py-3">
                  <span className="flex items-center gap-2">
                    {e && <ChannelBadge ch={e.channel} size={16} />}
                    <span className="truncate font-medium">{c.name}</span>
                  </span>
                </td>
                <td className="px-3 py-3">
                  <p className="font-medium">{fmtDate(o.deliverBy)}</p>
                  <p className={cx("text-[11px]", o.deliverBy < TODAY && o.status !== "delivered" ? "text-bad" : "text-ink-3")}>{relDays(o.deliverBy)}</p>
                </td>
                <td className="px-3 py-3"><Tag tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Tag></td>
                <td className="w-[180px] px-3 py-3">
                  <p className="font-mono tabular-nums">{inr(f.paid)} <span className="text-ink-3">/ {inr(o.total)}</span></p>
                  <Progress value={(f.paid / o.total) * 100} tone={f.paid >= o.total ? "ok" : "ink"} className="mt-1" />
                </td>
                <td className="px-3 py-3 text-right">
                  <p className="font-mono font-semibold tabular-nums text-ok">{inr(f.estProfit)}</p>
                  <p className="text-[11px] text-ink-3">{pct(f.estMargin)}</p>
                </td>
                <td className="px-4 py-3">
                  {["delivered", "cancelled"].includes(o.status) ? <span className="text-ink-3">-</span> : <Tag tone={r.level === "risk" ? "bad" : r.level === "watch" ? "warn" : "ok"}>{r.level === "risk" ? "At risk" : r.level === "watch" ? "Watch" : "On track"}</Tag>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <div className="p-4"><Empty title="No orders here" sub="Orders appear when a customer accepts a quote." /></div>}
      </Panel>

      <OrderDrawer orderId={openId} onClose={() => setOpen(null)} />
    </Page>
  );
}

export function OrderDrawer({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const s = useStore();
  const o = s.orders.find((x) => x.id === orderId);
  const [exp, setExp] = useState<{ category: Expense["category"]; amount: string; note: string }>({ category: "supplier", amount: "", note: "" });
  const [refund, setRefund] = useState<{ open: boolean; amount: string }>({ open: false, amount: "" });

  if (!o) return <Drawer open={false} onClose={onClose} title="">{null}</Drawer>;
  const c = s.customers.find((x) => x.id === o.customerId)!;
  const e = s.enquiries.find((x) => x.id === o.enquiryId);
  const q = s.quotes.find((x) => x.id === o.quoteId);
  const calc = q ? calcQuote(q, s.products, s.rules) : undefined;
  const f = orderFinancials(s, o);
  const r = orderRisk(o);
  const pays = s.payments.filter((p) => p.orderId === o.id);
  const exps = s.expenses.filter((x) => x.orderId === o.id);
  const actualMargin = o.total ? (f.actualProfit / o.total) * 100 : 0;

  return (
    <Drawer
      open
      onClose={onClose}
      width={620}
      title={<span className="flex items-center gap-2"><span className="font-mono">{o.id}</span> <Tag tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Tag></span>}
      sub={<>{c.name} · {o.title} · deliver by {fmtDate(o.deliverBy, { dow: true })} ({relDays(o.deliverBy)})</>}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          {f.balance > 0 && o.status !== "cancelled" && (
            <Button onClick={() => { createPaymentLink(o.id, f.balance, f.paid ? "balance" : "advance"); toast(`Payment request for ${inr(f.balance)} drafted`); }}>
              <Send size={13} /> Request {f.paid ? "balance" : "advance"} {inr(f.balance)}
            </Button>
          )}
          {["in_production", "ready"].includes(o.status) && (
            <Button variant="primary" onClick={() => { setOrderStatus(o.id, "dispatched"); toast(`${o.id} marked dispatched`, "ok"); }}><Truck size={14} /> Dispatch</Button>
          )}
          {o.status === "dispatched" && (
            <Button variant="ok" onClick={() => { setOrderStatus(o.id, "delivered"); toast(`${o.id} marked delivered`, "ok"); }}><PackageCheck size={14} /> Mark delivered</Button>
          )}
        </div>
      }
    >
      {r.level !== "ok" && (
        <div className={cx("mb-4 rounded-xl px-3 py-2 text-[12.5px]", r.level === "risk" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn")}>
          <b>{r.level === "risk" ? "At risk" : "Watch"}:</b> {r.reasons.join(" · ") || `${r.dueToday.length} task(s) due today`}
        </div>
      )}

      <Section title="Summary">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
          <Row k="Customer" v={<span className="flex items-center gap-1.5">{e && <ChannelBadge ch={e.channel} size={14} />}{c.name}</span>} />
          <Row k="Contact" v={c.phone ?? c.handle ?? c.email ?? "-"} />
          <Row k="Deliver to" v={e?.req.address ?? e?.req.location ?? "-"} />
          <Row k="PIN" v={e?.req.pin ?? "-"} />
          <Row k="Ship by" v={`${fmtDate(r.shipDate)} (${r.slackDays >= 0 ? `${r.slackDays}d slack` : "overdue"})`} />
          <Row k="Tasks" v={`${r.progress}% done`} />
        </dl>
      </Section>

      {calc && (
        <Section title={`Items · ${calc.itemCount} gifts${q?.individuallyWrapped ? ", individually wrapped" : ""}`}>
          <ul className="divide-y divide-line-2 rounded-xl border border-line bg-surface">
            {calc.lines.map((l) => (
              <li key={l.item.productId} className="flex items-center gap-2.5 px-3 py-2 text-[12.5px]">
                <span className="text-[16px]">{l.product.emoji}</span>
                <span className="flex-1 truncate">{l.product.name}{l.item.qty > 1 && <span className="text-ink-3"> × {l.item.qty}</span>}</span>
                {l.product.needsPhoto && <Tag tone="warn">photo</Tag>}
                <span className="font-mono text-[11.5px] text-ink-3 tabular-nums">cost {inr(l.cost)}</span>
              </li>
            ))}
            <li className="flex justify-between px-3 py-2 text-[11.5px] text-ink-3">
              <span>Box, wrapping, shipping & labour</span><span className="font-mono tabular-nums">{inr(calc.overhead)}</span>
            </li>
          </ul>
        </Section>
      )}

      <Section title="Personalisation collected">
        {Object.keys(o.collected).length ? (
          <dl className="grid grid-cols-2 gap-2 text-[12.5px]">
            {Object.entries(o.collected).map(([k, v]) => <Row key={k} k={k} v={v} />)}
          </dl>
        ) : (
          <p className="text-[12.5px] text-ink-3">Nothing collected yet. The customer can fill the details form on their quote link.</p>
        )}
      </Section>

      <Section title="Money">
        <div className="grid grid-cols-3 gap-2">
          <Mini k="Order total" v={inr(o.total)} />
          <Mini k="Paid (verified)" v={inr(f.paid)} tone="ok" />
          <Mini k="Balance" v={inr(f.balance)} tone={f.balance > 0 ? "bad" : undefined} />
          <Mini k="Estimated cost" v={inr(f.estCost)} />
          <Mini k="Actual expenses" v={inr(f.actualExpenses)} />
          <Mini k="Est. profit" v={`${inr(f.estProfit)} · ${pct(f.estMargin)}`} tone="ok" />
        </div>
        <p className="mt-2 text-[11.5px] text-ink-3">
          Actual profit so far: <b className="text-ink">{inr(f.actualProfit)}</b> ({pct(actualMargin)}).{" "}
          {o.status === "delivered" ? "Based on recorded expenses." : "Uses the estimate until all expenses are recorded."}
        </p>
      </Section>

      <Section title="Payments">
        {pays.length ? (
          <ul className="divide-y divide-line-2 rounded-xl border border-line bg-surface text-[12.5px]">
            {pays.map((p) => (
              <li key={p.id} className="flex items-center gap-2 px-3 py-2">
                <span className="w-16 capitalize text-ink-3">{p.kind}</span>
                <span className="flex-1 font-mono tabular-nums">{p.kind === "refund" ? "−" : ""}{inr(p.amount)}</span>
                <span className="text-[11.5px] text-ink-3">{METHOD_LABEL[p.method]} · {fmtTime(p.at)}</span>
                <Tag tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Tag>
              </li>
            ))}
          </ul>
        ) : <p className="text-[12.5px] text-ink-3">No payments yet.</p>}
        <div className="mt-2">
          {!refund.open ? (
            f.paid > 0 && <Button size="sm" variant="subtle" onClick={() => setRefund({ open: true, amount: String(f.paid) })}><RotateCcw size={12} /> Issue refund</Button>
          ) : (
            <div className="rounded-xl border border-bad/25 bg-bad-soft/50 p-3">
              <p className="text-[12.5px] font-semibold text-bad">Refund to {c.name}</p>
              {s.rules.refundsNeedApproval && <p className="mt-0.5 text-[11.5px] text-ink-2">Your rules say refunds need owner approval. Confirming here counts as that approval. The AI never refunds on its own.</p>}
              <div className="mt-2 flex gap-2">
                <Input type="number" value={refund.amount} max={f.paid} onChange={(ev) => setRefund({ ...refund, amount: ev.target.value })} className="max-w-[140px]" aria-label="Refund amount" />
                <Button
                  variant="danger"
                  disabled={!Number(refund.amount) || Number(refund.amount) > f.paid}
                  onClick={() => { refundPayment(o.id, Number(refund.amount)); setRefund({ open: false, amount: "" }); toast(`Refund of ${inr(Number(refund.amount))} recorded`); }}
                >
                  Confirm refund
                </Button>
                <Button onClick={() => setRefund({ open: false, amount: "" })}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section title="Expenses">
        {exps.length ? (
          <ul className="divide-y divide-line-2 rounded-xl border border-line bg-surface text-[12.5px]">
            {exps.map((x) => (
              <li key={x.id} className="flex items-center gap-2 px-3 py-2">
                <Receipt size={13} className="text-ink-3" />
                <span className="w-20 capitalize text-ink-3">{x.category}</span>
                <span className="flex-1 truncate">{x.note}</span>
                <span className="font-mono tabular-nums">{inr(x.amount)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-[12.5px] text-ink-3">No expenses recorded for this order yet.</p>}
        <form
          className="mt-2 grid grid-cols-[120px_100px_minmax(0,1fr)_auto] gap-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!Number(exp.amount)) return;
            addExpense({ orderId: o.id, category: exp.category, amount: Number(exp.amount), note: exp.note || exp.category, at: TODAY });
            setExp({ category: "supplier", amount: "", note: "" });
            toast("Expense added");
          }}
        >
          <Select value={exp.category} onChange={(ev) => setExp({ ...exp, category: ev.target.value as Expense["category"] })} aria-label="Category">
            {(["supplier", "packaging", "shipping", "labour", "other"] as const).map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
          </Select>
          <Input type="number" placeholder="₹" value={exp.amount} onChange={(ev) => setExp({ ...exp, amount: ev.target.value })} aria-label="Amount" />
          <Input placeholder="Note (e.g. plaque print)" value={exp.note} onChange={(ev) => setExp({ ...exp, note: ev.target.value })} aria-label="Note" />
          <Button type="submit"><Plus size={13} /> Add</Button>
        </form>
      </Section>

      <Section title="Shipment">
        {o.shipment ? (
          <div className="rounded-xl border border-line bg-surface p-3 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{o.shipment.carrier}</span>
              <Tag tone={o.shipment.status === "delivered" ? "ok" : o.shipment.status === "delayed" ? "bad" : "accent"}>{o.shipment.status.replace("_", " ")}</Tag>
            </div>
            <p className="mt-1 text-ink-3">{o.shipment.awb ? <>Tracking <span className="font-mono text-ink">{o.shipment.awb}</span> · </> : null}Due {fmtDate(o.shipment.eta, { dow: true })}</p>
            <ol className="mt-3 flex items-center gap-1 text-[11px]">
              {["Dispatched", "Delivered"].map((st, i) => {
                const reached = o.shipment!.status === "delivered" ? 2 : 1;
                return (
                  <li key={st} className="flex flex-1 flex-col gap-1">
                    <span className={cx("h-1.5 rounded-full", i < reached ? "bg-ok" : "bg-line")} />
                    <span className={i < reached ? "text-ink" : "text-ink-3"}>{st}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <p className="text-[12.5px] text-ink-3">
            Not shipped yet. Marking it dispatched records the ₹{s.rules.shippingCost} courier cost from your rules.
          </p>
        )}
      </Section>
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">{title}</h3>
      {children}
    </section>
  );
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-ink-3">{k}</dt>
      <dd className="truncate font-medium">{v}</dd>
    </div>
  );
}
function Mini({ k, v, tone }: { k: string; v: string; tone?: "ok" | "bad" }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2">
      <p className="text-[10.5px] text-ink-3">{k}</p>
      <p className={cx("font-mono text-[13px] font-semibold tabular-nums", tone === "ok" && "text-ok", tone === "bad" && "text-bad")}>{v}</p>
    </div>
  );
}
