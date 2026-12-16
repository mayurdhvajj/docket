"use client";

import { useState } from "react";
import { Image as ImageIcon, Link2, Plus, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { addExpense, createPaymentLink, verifyPayment } from "@/lib/actions";
import { orderFinancials } from "@/lib/engine/metrics";
import { METHOD_LABEL, PAYMENT_STATUS } from "@/lib/engine/ops-helpers";
import { TODAY, fmtDate, fmtTime } from "@/lib/dates";
import { cx, inr, pct } from "@/lib/format";
import type { Expense } from "@/lib/types";
import { Page } from "../Shell";
import { Button, Empty, Field, Input, PageHeader, Panel, PanelHead, Segmented, Select, Stat, Tag, toast } from "../ui";

export function PaymentsView() {
  const s = useStore();
  const month = TODAY.slice(0, 7);
  const claims = s.payments.filter((p) => p.status === "claimed");
  const received = s.payments.filter((p) => p.status === "verified" && p.at.startsWith(month)).reduce((a, p) => a + p.amount, 0);
  const refunds = s.payments.filter((p) => p.status === "refunded").reduce((a, p) => a + p.amount, 0);
  const expMonth = s.expenses.filter((x) => x.at.startsWith(month)).reduce((a, x) => a + x.amount, 0);
  const perOrder = s.orders.filter((o) => o.status !== "cancelled").map((o) => ({ o, f: orderFinancials(s, o), c: s.customers.find((x) => x.id === o.customerId)! }));
  const outstanding = perOrder.reduce((a, x) => a + Math.max(0, x.f.balance), 0);

  return (
    <Page>
      <PageHeader title="Payments & expenses" sub="Advances, balances, refunds and every rupee spent, so you know the real profit on each order" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Received this month" value={inr(received)} sub="verified only" tone="ok" />
        <Stat label="Outstanding" value={inr(outstanding)} sub={`${perOrder.filter((x) => x.f.balance > 0).length} orders`} />
        <Stat label="Claims to verify" value={claims.length} sub={inr(claims.reduce((a, p) => a + p.amount, 0))} tone={claims.length ? "bad" : undefined} />
        <Stat label="Refunds" value={inr(refunds)} />
        <Stat label="Expenses this month" value={inr(expMonth)} />
      </div>

      {/* Reconciliation */}
      <Panel className="mt-4">
        <PanelHead
          title="Reconciliation"
          sub="Docket never marks an order paid just because a customer says “payment done”. You check your bank or UPI app first."
          right={<ShieldCheck size={16} className="text-ok" />}
        />
        <ul className="mt-2 divide-y divide-line-2">
          {claims.map((p) => {
            const o = s.orders.find((x) => x.id === p.orderId)!;
            const c = s.customers.find((x) => x.id === o.customerId)!;
            const e = s.enquiries.find((x) => x.id === o.enquiryId);
            const msg = e?.convId ? s.messages.filter((m) => m.convId === e.convId && m.from === "customer" && m.intents?.includes("payment_claim")).at(-1) : undefined;
            const f = orderFinancials(s, o);
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-[220px] flex-1">
                  <p className="text-[13px] font-semibold">{c.name} · <span className="font-mono">{o.id}</span></p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg rounded-tl-none bg-wa px-2 py-1 text-[12px]">{msg?.text ?? "Payment done ✅"}</span>
                    {p.screenshot && <Tag><ImageIcon size={11} /> screenshot</Tag>}
                  </div>
                  <p className="mt-1 text-[11.5px] text-ink-3">Expected {p.kind}: {inr(p.kind === "advance" ? f.advanceDue : f.balance)} · claimed {fmtTime(p.at)}</p>
                </div>
                <p className="font-mono text-[15px] font-semibold tabular-nums">{inr(p.amount)}</p>
                  <div className="flex flex-col items-end gap-1">
                    <Button variant="primary" onClick={() => { verifyPayment(p.id, "received"); toast(`${o.id} marked paid. The customer gets a confirmation.`, "ok"); }}>
                      <ShieldCheck size={14} /> Received in my account
                    </Button>
                    <button className="text-[11.5px] font-semibold text-ink-3 hover:text-bad" onClick={() => { verifyPayment(p.id, "not_received"); toast(`Marked not received. Ask ${c.name.split(" ")[0]} for the UTR.`); }}>Not received</button>
                    {p.ref && <span className="font-mono text-[10.5px] text-ink-3">UTR {p.ref}</span>}
                  </div>
              </li>
            );
          })}
          {!claims.length && <li className="px-4 py-5 text-[12.5px] text-ok">No unverified claims. Every “payment done” has been checked.</li>}
        </ul>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel className="overflow-x-auto">
          <PanelHead title="Payment ledger" sub={`${s.payments.length} entries`} />
          <table className="mt-2 w-full min-w-[620px] text-[12.5px]">
            <thead>
              <tr className="border-y border-line text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-3">
                <th className="px-4 py-2">Order</th><th className="px-3 py-2">Kind</th><th className="px-3 py-2">Method</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Reference</th><th className="px-3 py-2">When</th><th className="px-4 py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-2">
              {[...s.payments].sort((a, b) => b.at.localeCompare(a.at)).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 font-mono font-semibold">{p.orderId}</td>
                  <td className="px-3 py-2 capitalize">{p.kind}</td>
                  <td className="px-3 py-2 text-ink-2">{METHOD_LABEL[p.method]}</td>
                  <td className="px-3 py-2"><Tag tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Tag></td>
                  <td className="px-3 py-2 font-mono text-[11.5px] text-ink-3">{p.ref ?? "-"}</td>
                  <td className="px-3 py-2 text-ink-3">{fmtTime(p.at)}</td>
                  <td className={cx("px-4 py-2 text-right font-mono tabular-nums", p.kind === "refund" && "text-bad")}>{p.kind === "refund" ? "−" : ""}{inr(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <PaymentLinkForm />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel className="overflow-x-auto">
          <PanelHead title="Profit per order" sub="Revenue minus recorded expenses (estimated cost until expenses are in)" />
          <table className="mt-2 w-full min-w-[480px] text-[12.5px]">
            <thead>
              <tr className="border-y border-line text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-3">
                <th className="px-4 py-2">Order</th><th className="px-3 py-2 text-right">Revenue</th><th className="px-3 py-2 text-right">Costs</th><th className="px-3 py-2 text-right">Profit</th><th className="px-4 py-2 text-right">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-2">
              {perOrder.map(({ o, f, c }) => {
                const costs = o.total - f.actualProfit;
                const m = o.total ? (f.actualProfit / o.total) * 100 : 0;
                return (
                  <tr key={o.id}>
                    <td className="px-4 py-2"><span className="font-mono font-semibold">{o.id}</span> <span className="text-ink-3">{c.name.split(" (")[0]}</span></td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{inr(o.total)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-2">{inr(costs)}{f.actualExpenses < f.estCost && o.status !== "delivered" && <span className="text-[10px] text-ink-3"> est.</span>}</td>
                    <td className={cx("px-3 py-2 text-right font-mono font-semibold tabular-nums", f.actualProfit >= 0 ? "text-ok" : "text-bad")}>{inr(f.actualProfit)}</td>
                    <td className={cx("px-4 py-2 text-right tabular-nums", m < s.rules.minMargin && "font-semibold text-bad")}>{pct(m)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
        <Expenses />
      </div>
    </Page>
  );
}

function PaymentLinkForm() {
  const s = useStore();
  const open = s.orders.filter((o) => o.status !== "cancelled" && orderFinancials(s, o).balance > 0);
  const [orderId, setOrderId] = useState(open[0]?.id ?? "");
  const [kind, setKind] = useState<"advance" | "balance">("balance");
  const [amount, setAmount] = useState<string>("");
  const o = s.orders.find((x) => x.id === orderId);
  const f = o ? orderFinancials(s, o) : undefined;
  const suggested = f ? (kind === "advance" ? Math.min(f.advanceDue, f.balance) : f.balance) : 0;
  const value = amount === "" ? suggested : Number(amount);

  return (
    <Panel>
      <PanelHead title="Request a payment" sub="Sends your UPI details through the customer's quote page" />
      <form
        className="space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!o || !value) return;
          createPaymentLink(o.id, value, kind);
          setAmount("");
          toast(`Request for ${inr(value)} drafted to ${s.customers.find((c) => c.id === o.customerId)?.name}`);
        }}
      >
        {open.length ? (
          <>
            <Field label="Order">
              <Select value={orderId} onChange={(e) => { setOrderId(e.target.value); setAmount(""); }}>
                {open.map((x) => <option key={x.id} value={x.id}>{x.id} · {s.customers.find((c) => c.id === x.customerId)?.name} · balance {inr(orderFinancials(s, x).balance)}</option>)}
              </Select>
            </Field>
            <Field label="Type">
              <Segmented value={kind} onChange={(v) => { setKind(v); setAmount(""); }} options={[{ value: "advance", label: `Advance (${s.rules.advancePct}%)` }, { value: "balance", label: "Balance" }]} />
            </Field>
            <Field label="Amount" hint={f ? `Paid ${inr(f.paid)} of ${inr(o!.total)}` : undefined}>
              <Input type="number" value={amount === "" ? String(suggested) : amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <div className="rounded-lg bg-bg-2 px-3 py-2 font-mono text-[12px] text-ink-2">
              <Link2 size={12} className="mr-1 inline" />{`Quote page · UPI ${s.business.upiId || "(add your UPI ID in Integrations & setup)"}`} · {inr(value)}
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={!value}>Create & draft to customer</Button>
            <p className="text-[11px] text-ink-3">The message goes to the customer&apos;s chat as a draft or auto-sends, depending on your automation mode.</p>
          </>
        ) : (
          <Empty title="Nothing to collect" sub="Every order is fully paid." />
        )}
      </form>
    </Panel>
  );
}

function Expenses() {
  const s = useStore();
  const [f, setF] = useState<{ category: Expense["category"]; amount: string; note: string; orderId: string; supplierId: string }>({ category: "supplier", amount: "", note: "", orderId: "", supplierId: "" });
  const byCat = (["supplier", "packaging", "shipping", "labour", "other"] as const).map((k) => ({ k, v: s.expenses.filter((x) => x.category === k).reduce((a, x) => a + x.amount, 0) }));
  const total = byCat.reduce((a, x) => a + x.v, 0);
  return (
    <Panel>
      <PanelHead title="Expenses" sub={`${inr(total)} recorded`} />
      <div className="flex flex-wrap gap-1.5 px-4 pt-2">
        {byCat.filter((x) => x.v).map((x) => <Tag key={x.k}><span className="capitalize">{x.k}</span> {inr(x.v)}</Tag>)}
      </div>
      <form
        className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-[110px_90px_minmax(0,1fr)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!Number(f.amount)) return;
          addExpense({ category: f.category, amount: Number(f.amount), note: f.note || f.category, at: TODAY, orderId: f.orderId || undefined, supplierId: f.supplierId || undefined });
          setF({ ...f, amount: "", note: "" });
          toast("Expense added");
        }}
      >
        <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Expense["category"] })} aria-label="Category">
          {(["supplier", "packaging", "shipping", "labour", "other"] as const).map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
        </Select>
        <Input type="number" placeholder="₹" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} aria-label="Amount" />
        <Input placeholder="What for?" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} aria-label="Note" className="col-span-2 sm:col-span-1" />
        <Select value={f.orderId} onChange={(e) => setF({ ...f, orderId: e.target.value })} aria-label="Order" className="sm:col-span-1">
          <option value="">No order (overhead)</option>
          {s.orders.map((o) => <option key={o.id} value={o.id}>{o.id}</option>)}
        </Select>
        <Select value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })} aria-label="Supplier">
          <option value="">No supplier</option>
          {s.suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </Select>
        <Button type="submit" className="col-span-2 sm:col-span-1"><Plus size={13} /> Add expense</Button>
      </form>
      <ul className="max-h-[300px] divide-y divide-line-2 overflow-y-auto border-t border-line-2">
        {[...s.expenses].sort((a, b) => b.at.localeCompare(a.at)).map((x) => (
          <li key={x.id} className="flex items-center gap-2 px-4 py-2 text-[12.5px]">
            <span className="w-14 text-[11px] text-ink-3">{fmtDate(x.at)}</span>
            <span className="w-20 capitalize text-ink-2">{x.category}</span>
            <span className="min-w-0 flex-1 truncate">{x.note}{x.orderId && <span className="text-ink-3"> · {x.orderId}</span>}</span>
            <span className="font-mono tabular-nums">{inr(x.amount)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
