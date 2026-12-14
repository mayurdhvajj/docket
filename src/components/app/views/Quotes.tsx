"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Copy, ExternalLink, FileText, Minus, Plus, ShieldAlert, Sparkles, Trash2, XCircle } from "lucide-react";
import { useStore, base, quoteUrl, quotePath } from "@/lib/store";
import { acceptQuote, generateQuote, sendOwnerReply, sendQuote, updateQuote, updateRequirements } from "@/lib/actions";
import { buildCombination, calcQuote, checkRules, floorPrice, negotiate, optimiseMargin, reviseForBudget, sendDecision, STYLE_LABEL, type Style } from "@/lib/engine/pricing";
import { fmtDate } from "@/lib/dates";
import { cx, inr, pct } from "@/lib/format";
import type { Quote, State } from "@/lib/types";
import { Page } from "../Shell";
import { Button, ChannelBadge, Empty, Input, MarginBar, PageHeader, Panel, PanelHead, Segmented, Tag, Toggle, toast, type Tone } from "../ui";

type Filter = "open" | "awaiting_approval" | "sent" | "accepted" | "all";

const STATUS: Record<Quote["status"], { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  awaiting_approval: { label: "Needs approval", tone: "accent" },
  sent: { label: "Sent", tone: "warn" },
  accepted: { label: "Accepted", tone: "ok" },
  rejected: { label: "Rejected", tone: "bad" },
  superseded: { label: "Superseded", tone: "neutral" },
};

export function QuotesView() {
  const s = useStore();
  const params = useSearchParams();
  const [filter, setFilter] = useState<Filter>("open");
  const [showOld, setShowOld] = useState(false);
  const [picked, setPicked] = useState<string | null>(params.get("q"));

  const rows = useMemo(() => {
    return s.quotes
      .filter((q) => (showOld ? true : q.status !== "superseded"))
      .filter((q) => (filter === "all" ? true : filter === "open" ? ["draft", "awaiting_approval", "sent"].includes(q.status) || (showOld && q.status === "superseded") : q.status === filter))
      .map((q) => {
        const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
        const c = s.customers.find((x) => x.id === e.customerId)!;
        return { q, e, c, calc: calcQuote(q, s.products, s.rules) };
      })
      .sort((a, b) => {
        const rank = (st: Quote["status"]) => ["awaiting_approval", "draft", "sent", "accepted", "rejected", "superseded"].indexOf(st);
        return rank(a.q.status) - rank(b.q.status) || b.q.createdAt.localeCompare(a.q.createdAt);
      });
  }, [s, filter, showOld]);

  const selected = s.quotes.find((q) => q.id === picked) ?? rows[0]?.q;

  return (
    <Page>
      <PageHeader
        title="Quotations"
        sub="Every price is calculated from your real costs and checked against your rules before it reaches a customer."
        actions={
          <>
            <Segmented<Filter>
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "open", label: "Open" },
                { value: "awaiting_approval", label: "Needs approval" },
                { value: "sent", label: "Sent" },
                { value: "accepted", label: "Accepted" },
                { value: "all", label: "All" },
              ]}
            />
            <label className="flex items-center gap-1.5 text-[12px] text-ink-3">
              <Toggle checked={showOld} onChange={setShowOld} label="Show superseded versions" /> Old versions
            </label>
          </>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Panel className="self-start overflow-hidden">
          <ul className="max-h-[calc(100dvh-220px)] divide-y divide-line-2 overflow-y-auto">
            {rows.map(({ q, e, c, calc }) => (
              <li key={q.id}>
                <button onClick={() => setPicked(q.id)} className={cx("flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-bg", selected?.id === q.id && "bg-accent-soft/50")}>
                  <ChannelBadge ch={e.channel} size={18} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[13px] font-semibold">{c.name}</p>
                      <span className="font-mono text-[12.5px] font-semibold tabular-nums">{inr(calc.finalPrice)}</span>
                    </div>
                    <p className="truncate text-[11.5px] text-ink-3">v{q.version} · {q.label} · {e.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Tag tone={STATUS[q.status].tone}>{STATUS[q.status].label}</Tag>
                      <Tag tone={calc.margin >= s.rules.minMargin ? "ok" : "bad"}>{pct(calc.margin)} margin</Tag>
                      <Link href={quotePath(q.token)} target="_blank" onClick={(ev) => ev.stopPropagation()} className="ml-auto text-ink-3 hover:text-ink" title="Open customer link" aria-label="Open customer link">
                        <ExternalLink size={13} />
                      </Link>
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {!rows.length && <li className="px-4 py-8 text-center text-[12.5px] text-ink-3">No quotes in this view.</li>}
          </ul>
        </Panel>
        {selected ? <Workspace key={selected.id} s={s} q={selected} onSelect={setPicked} /> : <Empty title="No quote selected" sub="Pick a quote on the left, or create one from an enquiry." />}
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */

function Workspace({ s, q, onSelect }: { s: State; q: Quote; onSelect: (id: string) => void }) {
  const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
  const c = s.customers.find((x) => x.id === e.customerId)!;
  const calc = calcQuote(q, s.products, s.rules);
  const checks = checkRules(calc, q, e.req, s.rules);
  const decision = sendDecision(checks, s.rules.mode);
  const editable = !["accepted", "superseded", "rejected"].includes(q.status);
  const floor = floorPrice(calc.totalCost, s.rules.minMargin);
  const link = quoteUrl(q.token);

  const setItems = (items: Quote["items"]) => updateQuote(q.id, { items });
  const setQty = (pid: string, qty: number) => setItems(q.items.map((i) => (i.productId === pid ? { ...i, qty: Math.max(1, qty) } : i)));
  const remove = (pid: string) => setItems(q.items.filter((i) => i.productId !== pid));
  const add = (pid: string) => {
    const ex = q.items.find((i) => i.productId === pid);
    setItems(ex ? q.items.map((i) => (i.productId === pid ? { ...i, qty: i.qty + 1 } : i)) : [...q.items, { productId: pid, qty: 1 }]);
  };

  return (
    <div className="min-w-0 space-y-4">
      <Panel className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em]">{c.name}</h2>
              <Tag tone={STATUS[q.status].tone}>{STATUS[q.status].label}</Tag>
              <Tag>v{q.version} · {q.label}</Tag>
            </div>
            <p className="mt-0.5 text-[12.5px] text-ink-3">
              {e.title}
              {e.req.budget ? ` · budget ${inr(e.req.budget)}` : ""}
              {e.req.quantity ? ` · ${e.req.quantity} gifts` : ""}
              {e.req.deliverBy ? ` · deliver by ${fmtDate(e.req.deliverBy)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => { navigator.clipboard?.writeText(link.startsWith("http") ? link : `https://${link}`); toast("Customer link copied"); }}><Copy size={13} /> Copy link</Button>
            <Link href={quotePath(q.token)} target="_blank"><Button size="sm"><ExternalLink size={13} /> Customer view</Button></Link>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <ItemsTable s={s} q={q} calc={calc} editable={editable} setQty={setQty} remove={remove} add={add} />

          <Panel className="p-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="mb-1 text-[12px] font-medium text-ink-2">Packaging</p>
                <Segmented size="sm" value={q.packaging} onChange={(v) => editable && updateQuote(q.id, { packaging: v })} options={[{ value: "standard", label: "Standard" }, { value: "premium", label: "Premium" }]} />
              </div>
              <div>
                <p className="mb-1 text-[12px] font-medium text-ink-2">Individually wrapped</p>
                <Toggle checked={q.individuallyWrapped} onChange={(v) => editable && updateQuote(q.id, { individuallyWrapped: v })} label="Individually wrapped" />
              </div>
              <label className="block">
                <span className="mb-1 block text-[12px] font-medium text-ink-2">Price (₹)</span>
                <Input type="number" min={0} disabled={!editable} value={q.price} onChange={(ev) => updateQuote(q.id, { price: Math.max(0, Number(ev.target.value) || 0) })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[12px] font-medium text-ink-2">Discount (%)</span>
                <Input type="number" min={0} max={50} disabled={!editable} value={q.discountPct} onChange={(ev) => updateQuote(q.id, { discountPct: Math.min(50, Math.max(0, Number(ev.target.value) || 0)) })} />
              </label>
            </div>
          </Panel>

          <AiActions s={s} q={q} editable={editable} onSelect={onSelect} />
          <CompareOptions s={s} q={q} onSelect={onSelect} />
        </div>

        <div className="min-w-0 space-y-4">
          <Panel className="overflow-hidden bg-ink text-white">
            <div className="p-4">
              <p className="text-[12px] font-semibold text-white/60">Profit breakdown</p>
              <div className="mt-1 flex items-end justify-between">
                <p className="font-display text-[30px] font-semibold tracking-[-0.03em]">{inr(calc.profit)}</p>
                <p className="text-[12px] text-white/60">on {inr(calc.finalPrice)}</p>
              </div>
              <div className="mt-3"><MarginBar margin={calc.margin} floor={s.rules.minMargin} dark /></div>
            </div>
            <dl className="space-y-1.5 border-t border-white/10 p-4 text-[12.5px]">
              {[
                ["Items cost", calc.itemsCost],
                [`Box (${q.packaging})`, calc.box],
                ["Wrapping", calc.wrap],
                ["Shipping", calc.shipping],
                ["Labour", calc.labour],
              ].map(([k, v]) => (
                <div key={k as string} className="flex justify-between text-white/70"><dt>{k}</dt><dd className="font-mono tabular-nums">{inr(v as number)}</dd></div>
              ))}
              <div className="flex justify-between border-t border-white/10 pt-1.5 font-semibold"><dt>Total cost</dt><dd className="font-mono tabular-nums">{inr(calc.totalCost)}</dd></div>
              <div className="flex justify-between text-white/70"><dt>List price</dt><dd className="font-mono tabular-nums">{inr(calc.listPrice)}</dd></div>
              {calc.discount > 0 && <div className="flex justify-between text-white/70"><dt>Discount ({q.discountPct}%)</dt><dd className="font-mono tabular-nums">−{inr(calc.discount)}</dd></div>}
              <div className="flex justify-between font-semibold"><dt>Final price</dt><dd className="font-mono tabular-nums">{inr(calc.finalPrice)}</dd></div>
            </dl>
            <div className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 text-[11.5px]">
              <div className="bg-ink p-3"><p className="text-white/50">Lowest price at {s.rules.minMargin}%</p><p className="mt-0.5 font-mono text-[14px] font-semibold">{inr(floor)}</p></div>
              <div className="bg-ink p-3"><p className="text-white/50">Customer sees</p><p className="mt-0.5 font-mono text-[14px] font-semibold">{inr(calc.retailValue)} of gifts</p></div>
            </div>
          </Panel>

          <Panel>
            <PanelHead title="Rule checks" sub={`Mode: ${s.rules.mode === "semi" ? "Semi-auto" : s.rules.mode === "copilot" ? "Copilot" : "Autopilot"}`} />
            <ul className="mt-2 space-y-2 px-4">
              {checks.map((ch) => {
                const Icon = ch.ok ? CheckCircle2 : ch.blocking ? XCircle : ch.approval ? ShieldAlert : AlertTriangle;
                return (
                  <li key={ch.id} className="flex gap-2.5">
                    <Icon size={16} className={cx("mt-0.5 shrink-0", ch.ok ? "text-ok" : ch.blocking ? "text-bad" : "text-warn")} />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold">{ch.label}</p>
                      <p className="text-[11.5px] text-ink-3">{ch.detail}{!ch.ok && ch.blocking ? " · blocks sending" : !ch.ok && ch.approval ? " · needs your approval" : ""}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className={cx("m-4 rounded-xl px-3 py-2.5 text-[12.5px]", !decision.canSend ? "bg-bad-soft text-bad" : decision.auto ? "bg-ok-soft text-ok" : "bg-accent-soft text-accent-ink")}>
              <p className="font-semibold">{!decision.canSend ? "Can't send yet" : decision.auto ? "Docket can send this automatically" : "Ready, waits for your approval"}</p>
              <p className="mt-0.5 opacity-80">{decision.reason}</p>
            </div>
          </Panel>

          <Panel className="p-4">
            <p className="text-[12px] font-semibold text-ink-3">Next step</p>
            <div className="mt-2 flex flex-col gap-2">
              {["draft", "awaiting_approval"].includes(q.status) && (
                <Button variant="accent" disabled={!decision.canSend} onClick={() => { sendQuote(q.id); toast(`Quote sent to ${c.name}`, "ok"); }}>
                  <FileText size={14} /> Approve & send to {c.name.split(" ")[0]}
                </Button>
              )}
              {q.status === "sent" && (
                <Button
                  variant="primary"
                  onClick={() => {
                    const id = acceptQuote(q.id);
                    toast(`Order ${id || e.orderId} created`, "ok");
                  }}
                >
                  <CheckCircle2 size={14} /> Mark accepted (create order)
                </Button>
              )}
              {q.status === "accepted" && (
                <Link href={`${base()}/orders`}><Button variant="ok" className="w-full">View order {e.orderId} <ArrowRight size={14} /></Button></Link>
              )}
              <Link href={quotePath(q.token)} target="_blank"><Button className="w-full"><ExternalLink size={14} /> Open customer link</Button></Link>
              <p className="text-center font-mono text-[11px] text-ink-3">{link}</p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ItemsTable({ s, q, calc, editable, setQty, remove, add }: { s: State; q: Quote; calc: ReturnType<typeof calcQuote>; editable: boolean; setQty: (pid: string, n: number) => void; remove: (pid: string) => void; add: (pid: string) => void }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const t = search.toLowerCase();
    return s.products.filter((p) => p.active && p.category !== "packaging" && (!t || p.name.toLowerCase().includes(t) || p.tags.some((tag) => tag.includes(t)))).slice(0, 8);
  }, [s.products, search]);

  return (
    <Panel>
      <PanelHead title="Items" sub={`${calc.itemCount} gifts · ${q.items.length} lines`} />
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[560px] text-[12.5px]">
          <thead>
            <tr className="border-b border-line-2 text-left text-[11px] font-semibold text-ink-3">
              <th className="px-4 py-2">Product</th>
              <th className="px-2 py-2">Qty</th>
              <th className="px-2 py-2 text-right">Unit cost</th>
              <th className="px-2 py-2 text-right">Line cost</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line-2">
            {q.items.map((i) => {
              const p = s.products.find((x) => x.id === i.productId);
              if (!p) return null;
              const short = i.qty > p.stock;
              const rejected = i.customerStatus === "rejected";
              return (
                <tr key={i.productId} className={cx(rejected && "opacity-50")}>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-bg-2 text-[16px]">{p.emoji}</span>
                      <div className="min-w-0">
                        <p className={cx("truncate font-semibold", rejected && "line-through")}>{p.name}</p>
                        <div className="flex flex-wrap gap-1">
                          {p.category === "personalised" && <Tag tone="accent">Personalised</Tag>}
                          {short && <Tag tone="bad">Only {p.stock} in stock</Tag>}
                          {i.customerStatus === "rejected" && <Tag tone="bad">Customer removed</Tag>}
                          {i.customerStatus === "replace" && <Tag tone="warn">Replace: {i.replaceNote || "asked"}</Tag>}
                          {i.note && <span className="text-[10.5px] text-ink-3">{i.note}</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2">
                    <div className="inline-flex items-center rounded-lg border border-line">
                      <button disabled={!editable || i.qty <= 1} onClick={() => setQty(i.productId, i.qty - 1)} className="grid h-7 w-7 place-items-center disabled:opacity-30" aria-label="Decrease"><Minus size={12} /></button>
                      <span className="w-7 text-center font-mono tabular-nums">{i.qty}</span>
                      <button disabled={!editable} onClick={() => setQty(i.productId, i.qty + 1)} className="grid h-7 w-7 place-items-center disabled:opacity-30" aria-label="Increase"><Plus size={12} /></button>
                    </div>
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums text-ink-2">{inr(p.cost)}</td>
                  <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums">{inr(p.cost * i.qty)}</td>
                  <td className="px-4 py-2 text-right">
                    <button disabled={!editable} onClick={() => remove(i.productId)} className="text-ink-3 hover:text-bad disabled:opacity-30" aria-label={`Remove ${p.name}`}><Trash2 size={14} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {editable && (
        <div className="relative border-t border-line-2 p-3">
          <Input
            placeholder="Add a product: search “mug”, “romantic”, “cricket”…"
            value={search}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onChange={(ev) => { setSearch(ev.target.value); setOpen(true); }}
          />
          {open && matches.length > 0 && (
            <ul className="absolute bottom-full left-3 right-3 z-20 mb-1 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-float">
              {matches.map((p) => (
                <li key={p.id}>
                  <button onMouseDown={(ev) => ev.preventDefault()} onClick={() => { add(p.id); setSearch(""); setOpen(false); toast(`${p.name} added`); }} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-bg">
                    <span className="text-[16px]">{p.emoji}</span>
                    <span className="flex-1 truncate font-medium">{p.name}</span>
                    <span className="font-mono text-[11px] text-ink-3">cost {inr(p.cost)} · {p.stock} left</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */

function AiActions({ s, q, editable, onSelect }: { s: State; q: Quote; editable: boolean; onSelect: (id: string) => void }) {
  const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
  const [target, setTarget] = useState(35);
  const [budget, setBudget] = useState(Math.max(500, Math.round(((e.req.budget ?? q.price) * 0.8) / 100) * 100));
  const [ask, setAsk] = useState(Math.round((q.price * 0.9) / 100) * 100);
  const [tab, setTab] = useState<"margin" | "budget" | "negotiate">("margin");

  const opt = useMemo(() => optimiseMargin(q, target, s.products, s.rules), [q, target, s.products, s.rules]);
  const rev = useMemo(() => reviseForBudget(q, e.req, budget, s.products, s.rules), [q, e.req, budget, s.products, s.rules]);
  const neg = useMemo(() => negotiate(q, ask, s.products, s.rules), [q, ask, s.products, s.rules]);

  return (
    <Panel>
      <PanelHead
        title={<span className="flex items-center gap-1.5"><Sparkles size={14} className="text-accent" /> AI actions</span>}
        sub="AI suggests. Prices, margins and stock come from your rules engine, never guessed."
        right={<Segmented size="sm" value={tab} onChange={setTab} options={[{ value: "margin", label: "Margin" }, { value: "budget", label: "Budget" }, { value: "negotiate", label: "Negotiate" }]} />}
      />
      <div className="p-4">
        {tab === "margin" && (
          <div>
            <p className="flex flex-wrap items-center gap-1.5 text-[13px]">
              Increase my margin to
              <input type="number" value={target} min={1} max={80} onChange={(ev) => setTarget(Number(ev.target.value) || 0)} className="h-7 w-14 rounded-md border border-line px-1.5 text-center font-mono" aria-label="Target margin" />% without removing personalised gifts
            </p>
            <div className="mt-3 rounded-xl bg-bg p-3">
              {opt.changes.length ? (
                <ul className="space-y-1 text-[12.5px]">
                  {opt.changes.map((ch, i) => (
                    <li key={i} className="flex justify-between gap-2"><span>{ch.from} → <b>{ch.to}</b></span><span className="font-mono text-ok">+{inr(ch.saving)}</span></li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-ink-3">{opt.reached ? "Already at or above this margin. No changes needed." : "No swaps available without touching personalised gifts."}</p>
              )}
              <p className="mt-2 text-[12px] font-semibold">
                New margin {pct(opt.calc.margin)} · profit {inr(opt.calc.profit)} {opt.reached ? <span className="text-ok">✓ target reached</span> : <span className="text-bad">target not reached</span>}
              </p>
            </div>
            <Button className="mt-3" variant="accent" size="sm" disabled={!editable || !opt.changes.length} onClick={() => { updateQuote(q.id, { items: opt.quote.items }); toast(`Margin now ${pct(opt.calc.margin)}`, "ok"); }}>Apply swaps</Button>
          </div>
        )}
        {tab === "budget" && (
          <div>
            <p className="flex flex-wrap items-center gap-1.5 text-[13px]">
              Customer reduced the budget to ₹
              <input type="number" value={budget} min={0} step={100} onChange={(ev) => setBudget(Number(ev.target.value) || 0)} className="h-7 w-24 rounded-md border border-line px-1.5 text-center font-mono" aria-label="New budget" />
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-bad-soft/60 p-3 text-[12px]"><p className="font-semibold text-bad">Removed</p><p className="mt-1 text-ink-2">{rev.removed.join(", ") || "Nothing"}</p></div>
              <div className="rounded-xl bg-ok-soft/60 p-3 text-[12px]"><p className="font-semibold text-ok">Added</p><p className="mt-1 text-ink-2">{rev.added.join(", ") || "Nothing"}</p></div>
              <div className="rounded-xl bg-accent-soft/60 p-3 text-[12px]"><p className="font-semibold text-accent-ink">Kept (personalised)</p><p className="mt-1 text-ink-2">{rev.kept.join(", ") || "None"}</p></div>
            </div>
            <p className="mt-2 text-[12px] font-semibold">
              New price {inr(rev.calc.finalPrice)} · {rev.calc.itemCount} gifts · margin <span className={rev.calc.margin >= s.rules.minMargin ? "text-ok" : "text-bad"}>{pct(rev.calc.margin)}</span>
            </p>
            <Button
              className="mt-3"
              variant="accent"
              size="sm"
              disabled={budget <= 0}
              onClick={() => {
                updateRequirements(e.id, { budget }, "budget revision");
                const id = generateQuote(e.id, "balanced", `Revised for ${inr(budget)}`, rev.quote.items, rev.quote.price);
                onSelect(id);
                toast(`New version created at ${inr(rev.calc.finalPrice)}`, "ok");
              }}
            >
              Create revised version
            </Button>
          </div>
        )}
        {tab === "negotiate" && (
          <div>
            <p className="flex flex-wrap items-center gap-1.5 text-[13px]">
              Customer asks for ₹
              <input type="number" value={ask} min={0} step={100} onChange={(ev) => setAsk(Number(ev.target.value) || 0)} className="h-7 w-24 rounded-md border border-line px-1.5 text-center font-mono" aria-label="Customer's asked price" />
            </p>
            <div className="mt-3 rounded-xl bg-bg p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Tag tone={neg.kind === "accept" ? "ok" : neg.kind === "counter" ? "bad" : "accent"}>{{ accept: "Accept", discount: "Small discount", swap: "Swap items", counter: "Counter-offer" }[neg.kind]}</Tag>
                <span className="text-[12px] font-semibold">{inr(neg.calc.finalPrice)} · margin {pct(neg.calc.margin)}</span>
                {neg.needsApproval && <Tag tone="warn">Needs your call</Tag>}
              </div>
              <p className="mt-2 text-[11.5px] text-ink-3">{neg.rationale}</p>
              <p className="mt-2 rounded-lg border border-line bg-surface p-2.5 text-[12.5px]">“{neg.message}”</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="accent" disabled={!e.convId} onClick={() => { sendOwnerReply(e.convId!, neg.message); toast("Reply sent", "ok"); }}>Send reply</Button>
              {(neg.kind === "swap" || neg.kind === "discount" || neg.kind === "counter") && (
                <Button size="sm" disabled={!editable} onClick={() => { updateQuote(q.id, { items: neg.quote.items, price: neg.quote.price, discountPct: neg.quote.discountPct }); toast("Quote updated", "ok"); }}>
                  {neg.kind === "swap" ? "Apply swap" : neg.kind === "discount" ? "Apply discount" : "Apply counter price"}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */

const COMPARE: Style[] = ["balanced", "romantic", "personalised", "premium"];

function CompareOptions({ s, q, onSelect }: { s: State; q: Quote; onSelect: (id: string) => void }) {
  const e = s.enquiries.find((x) => x.id === q.enquiryId)!;
  const [style, setStyle] = useState<Style>("balanced");
  const combo = useMemo(() => buildCombination(e.req, s.products, s.rules, style), [e.req, s.products, s.rules, style]);
  const calc = calcQuote({ items: combo.items, packaging: q.packaging, individuallyWrapped: q.individuallyWrapped, price: combo.price, discountPct: 0 }, s.products, s.rules);

  return (
    <Panel>
      <PanelHead title="Compare options" sub="Built from the customer's requirements" right={<Segmented size="sm" value={style} onChange={setStyle} options={COMPARE.map((v) => ({ value: v, label: STYLE_LABEL[v].replace(" essentials", "") }))} />} />
      <div className="p-4">
        <div className="flex flex-wrap gap-1.5">
          {combo.items.map((i) => {
            const p = s.products.find((x) => x.id === i.productId)!;
            return <span key={i.productId} className="inline-flex items-center gap-1 rounded-full bg-bg-2 px-2 py-0.5 text-[11.5px]">{p.emoji} {p.name}{i.qty > 1 ? ` ×${i.qty}` : ""}</span>;
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px]">
            <b>{inr(calc.finalPrice)}</b> · {calc.itemCount} gifts · margin <span className={calc.margin >= s.rules.minMargin ? "font-semibold text-ok" : "font-semibold text-bad"}>{pct(calc.margin)}</span>
            {!combo.feasible && <span className="ml-1 text-bad">· budget too tight for this style</span>}
          </p>
          <Button size="sm" onClick={() => { const id = generateQuote(e.id, style); onSelect(id); toast(`${STYLE_LABEL[style]} option created`, "ok"); }}>Create as new quote</Button>
        </div>
      </div>
    </Panel>
  );
}
