"use client";

import { ArrowLeft, Check, MessageCircle, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, usePoll } from "@/lib/client";
import { checks, type Rules } from "@/lib/desk";
import { inr } from "@/lib/format";
import { summary, type QuoteCard } from "@/lib/orders";
import { act, panel, Tag, type Tone } from "./bits";
import { QuoteEditor } from "./QuoteEditor";
import { Shell } from "./Shell";
import { useTr } from "./Frame";

const state = ({ quote: q, draft, order }: QuoteCard): [Tone, string] => (!q ? ["neutral", "Needs a price"] : draft ? ["warn", "Ready to send"] : q.status === "accepted" ? ["ok", "Accepted"] : q.status === "sent" ? ["neutral", "Sent"] : order.status === "new" ? ["warn", "Not sent"] : ["neutral", "Draft"]);

export function Quotes({ business, initial, rules, today }: { business: string; initial: QuoteCard[]; rules: Rules; today: string }) {
  const tr = useTr();
  const [all, setAll] = useState(initial);
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setAll((await api<{ quotes: QuoteCard[] }>("/api/quotes")).quotes); setNotice(""); } catch (e) { setNotice((e as Error).message); }
  }, []);
  usePoll(load, 8000);
  const rank = (x: QuoteCard) => (x.draft ? 0 : !x.quote ? 1 : x.quote.status === "accepted" ? 3 : 2);
  const list = [...all].sort((a, b) => rank(a) - rank(b) || b.order.number - a.order.number), at = list.find((x) => x.order.id === open) ?? list[0];

  return (
    <Shell business={business} notice={notice} title={tr("Quotations")} sub={tr("Priced from your real costs, checked against your rules")}>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6">
        {!list.length ? <p className="text-[15px] leading-relaxed text-ink-2">{tr("No quotes yet. When a customer asks for something, their order appears here ready for a price.")}</p> : (
          <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[250px_1fr]">
            <nav aria-label={tr("Quotes")} className={cx(open && "max-lg:hidden")}>
              <ul className="space-y-1.5">
                {list.map((x) => {
                  const [tone, text] = state(x), on = x.order.id === at?.order.id;
                  return (
                    <li key={x.order.id}><button onClick={() => setOpen(x.order.id)} aria-current={on ? "true" : undefined} className={cx("block w-full rounded-xl border p-3 text-left transition-colors", on ? "border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.06)] max-lg:bg-surface" : "border-transparent hover:bg-bg-2 max-lg:border-line max-lg:bg-surface")}>
                      <span className="flex items-center justify-between gap-2 text-[12.5px] text-ink-3">#{x.order.number}<Tag tone={tone}>{tr(text)}</Tag></span>
                      <b className="mt-1 block truncate text-[14.5px] font-semibold">{tr(summary(x.order))}</b>
                      <span className="flex justify-between gap-2 text-[13px] text-ink-3"><span className="truncate">{x.order.customer}</span>{x.quote && <span className="text-ink">{inr(x.quote.total)}</span>}</span>
                    </button></li>
                  );
                })}
              </ul>
            </nav>
            {at && <div className={cx("min-w-0", !open && "max-lg:hidden")}><button onClick={() => setOpen(null)} className="mb-3 flex min-h-10 items-center gap-1.5 text-[14.5px] text-ink-2 lg:hidden"><ArrowLeft size={17} aria-hidden />{tr("All quotes")}</button><Builder key={`${at.order.id}:${at.quote?.id ?? ""}`} x={at} rules={rules} today={today} onChange={load} onStart={() => setOpen(at.order.id)} /></div>}
          </div>
        )}
      </main>
    </Shell>
  );
}

function Builder({ x, rules, today, onChange, onStart }: { x: QuoteCard; rules: Rules; today: string; onChange: () => Promise<void>; /** Keeps this quote open when the list changes order. */ onStart: () => void }) {
  const tr = useTr();
  const { order, quote: q, draft } = x, chat = order.conversation_id, early = order.status === "new" || order.status === "quoted";
  const [editing, setEditing] = useState(!q);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    onStart();
    setBusy(true);
    setError("");
    try { await api(`/api/inbox/${chat}/draft`, "POST", { at: draft!.at, text: draft!.text }); } catch (e) { setError((e as Error).message); }
    await onChange();
    setBusy(false);
  }
  const head = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><h2 className="text-[16.5px] font-semibold [overflow-wrap:anywhere]">#{order.number}, {tr(summary(order))}</h2><p className="text-[13.5px] text-ink-3">{order.customer}{q ? tr(`, revision ${q.revision}`) : tr(", no quote yet")}</p></div>
      <div className="flex gap-2">
        {q && early && !editing && <button onClick={() => setEditing(true)} className={cx(act.base, act.line)}><Pencil size={14} aria-hidden />{tr("Change")}</button>}
        <Link href={`/inbox?c=${chat}`} className={cx(act.base, act.line)}><MessageCircle size={15} aria-hidden />{tr("Open chat")}</Link>
      </div>
    </div>
  );
  if (editing || !q) return (
    <section className={cx(panel, "p-4 md:p-5")}>{head}
      <div className="mt-4 max-w-xl text-[14px] font-medium"><QuoteEditor chat={chat} order={order} quote={q} submit="Save quote" onCancel={() => setEditing(false)} canCancel={!!q} onDone={async () => { onStart(); await onChange(); setEditing(false); }} /></div>
    </section>
  );

  const goods = q.lines.reduce((a, l) => a + l.cost * l.quantity, 0), extra = q.cost - goods, profit = q.total - q.cost, margin = q.total ? (profit / q.total) * 100 : 0;
  // The floor sits in the middle of the bar until the margin outgrows it.
  const scale = Math.max(rules.minMargin * 2, margin * 1.2, 20), list = checks(q.lines, rules, q.discount, q.due, today);
  const num = "py-2.5 text-right tabular-nums";
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_310px]">
      <section className={cx(panel, "min-w-0 p-4 md:p-5")}>
        {head}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead><tr className="border-b border-line text-left text-[13px] text-ink-3"><th className="py-2 font-medium">{tr("Item")}</th><th className="py-2 text-right font-medium">{tr("Qty")}</th><th className="py-2 pl-4 text-right font-medium">{tr("Price")}</th><th className="py-2 pl-4 text-right font-medium">{tr("Your cost")}</th></tr></thead>
            <tbody className="divide-y divide-line-2">
              {q.lines.map((l, i) => <tr key={i}><td className="py-2.5 font-medium [overflow-wrap:anywhere]">{l.name}{!l.item && <span className="ml-2 font-normal text-ink-3">{tr("not in catalogue")}</span>}</td><td className={num}>{l.quantity}</td><td className={cx(num, "pl-4")}>{inr(l.price * l.quantity)}</td><td className={cx(num, "pl-4")}>{inr(l.cost * l.quantity)}</td></tr>)}
              {q.discount > 0 && <tr className="text-ink-3"><td className="py-2.5">{tr("Discount")}</td><td /><td className={num}>{inr(-q.discount)}</td><td /></tr>}
              {q.delivery > 0 && <tr className="text-ink-3"><td className="py-2.5">{tr("Delivery charge")}</td><td /><td className={num}>{inr(q.delivery)}</td><td /></tr>}
              {extra > 0 && <tr className="text-ink-3"><td className="py-2.5">{tr("Packing, shipping and labour")}</td><td /><td /><td className={num}>{inr(extra)}</td></tr>}
            </tbody>
          </table>
        </div>
        {draft && <div className="mt-5"><h3 className="text-[13.5px] font-semibold">{tr(`What ${order.customer} will get`)}</h3>{!!draft.also?.length && <p className="mt-0.5 text-[13.5px] text-ink-3">{tr(`One message for all ${draft.also.length + 1} of their quotes. Sending it sends them all.`)}</p>}<p className="mt-2 max-w-md whitespace-pre-wrap rounded-2xl rounded-br-md bg-accent-soft px-3.5 py-2.5 text-[14.5px] leading-snug [overflow-wrap:anywhere]">{draft.text}</p></div>}
      </section>
      <div className="space-y-4">
        <section className={cx(panel, "p-4")}>
          <p className="text-[13.5px] text-ink-3">{tr("Customer pays")}</p>
          <p className="font-display text-[34px] font-semibold leading-tight tracking-[-0.03em]">{inr(q.total)}</p>
          <dl className="mt-3 space-y-1 text-[14px]"><div className="flex justify-between"><dt className="text-ink-3">{tr("Total cost")}</dt><dd>{inr(q.cost)}</dd></div><div className="flex justify-between"><dt className="text-ink-3">{tr("Gross profit")}</dt><dd className="font-semibold">{inr(profit)}</dd></div></dl>
          <div aria-hidden className="relative mt-4 h-2.5 rounded-full bg-bg-2"><div className={cx("h-full rounded-full", margin >= rules.minMargin ? "bg-ok" : "bg-bad")} style={{ width: `${Math.min(100, Math.max(0, (margin / scale) * 100))}%` }} /><div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${(rules.minMargin / scale) * 100}%` }} /></div>
          <p className="mt-2 flex justify-between text-[13px]"><b className="font-semibold">{tr(`${margin.toFixed(1)}% margin`)}</b><span className="text-ink-3">{tr(`floor ${rules.minMargin}%`)}</span></p>
        </section>
        <section className={cx(panel, "p-4 text-[14px]")}>
          <h3 className="font-semibold">{tr("Rules check")}</h3>
          <ul className="mt-2.5 space-y-2">{list.map((c) => <li key={c.label} className="flex items-start gap-2"><span aria-hidden className={cx("mt-px grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[12px] font-bold", c.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>{c.ok ? <Check size={11} strokeWidth={3} /> : "!"}</span><span className={cx("leading-snug", !c.ok && "text-bad")}>{tr(c.ok ? c.label : c.why!)}</span></li>)}</ul>
        </section>
        {error && <p role="alert" className="text-[14px] text-bad">{tr(error)}</p>}
        {draft ? <button onClick={send} disabled={busy} className={cx(act.base, act.accent, "!h-11 w-full !rounded-xl !text-[15px]")}>{busy ? <Working>{tr("Sending…")}</Working> : <><Send size={15} aria-hidden />{tr("Approve & send on WhatsApp")}</>}</button>
          : <p className="text-center text-[13.5px] leading-snug text-ink-3">{q.status === "accepted" ? tr("The customer said yes to this price.") : q.status === "sent" ? tr("Sent. Waiting for the customer.") : tr("Press Change, then save it again to get a message ready.")}</p>}
      </div>
    </div>
  );
}
