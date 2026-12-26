"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api } from "@/lib/client";
import { checks, lowest, sums, type Item, type Line, type Quote, type Settings } from "@/lib/desk";
import { inr } from "@/lib/format";
import type { Order } from "@/lib/orders";
import { act } from "./bits";
import { useTr } from "./Frame";

type Row = { key: number; item: string; name: string; quantity: string; price: string; cost: string };
const OWN = "own";
let next = 1;
const rowOf = (l: Line, items: Item[]): Row => ({ key: next++, item: l.item && items.some((i) => i.id === l.item) ? l.item : OWN, name: l.name, quantity: String(l.quantity), price: String(l.price), cost: String(l.cost) });
const field = "h-10 w-full min-w-0 rounded-lg border border-line bg-bg px-2.5 text-[15px] font-normal";

/** Builds a quote from the catalogue and shows the margin while it changes. */
export function QuoteEditor({ chat, order, quote, submit = "Prepare message", canCancel = true, onDone, onCancel }: { submit?: string; canCancel?: boolean; chat: string; order: Order; quote: Quote | null; onDone: () => Promise<void>; onCancel: () => void }) {
  const tr = useTr();
  const [shop, setShop] = useState<{ settings: Settings; items: Item[] } | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [discount, setDiscount] = useState(quote?.discount ? String(quote.discount) : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    api<{ settings: Settings; items: Item[] }>("/api/shop").then((s) => {
      if (!live) return;
      setShop(s);
      setRows(quote ? quote.lines.map((l) => rowOf(l, s.items)) : [{ key: next++, item: s.items[0]?.id ?? OWN, name: s.items.length ? "" : (order.product ?? ""), quantity: String(order.quantity ?? 1), price: "", cost: "" }]);
    }, (e: Error) => live && setError(e.message));
    return () => { live = false; };
  // The editor starts from the quote it was opened with and then belongs to the owner.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!shop) return <p role={error ? "alert" : undefined} className={cx("text-[14px] font-normal", error ? "text-bad" : "text-ink-3")}>{error || tr("Loading your items…")}</p>;

  const { rules } = shop.settings;
  const change = (key: number, part: Partial<Row>) => { setRows(rows.map((r) => (r.key === key ? { ...r, ...part } : r))); setError(""); };
  const lines: Line[] = rows.map((r) => {
    const i = shop.items.find((x) => x.id === r.item), quantity = Math.max(0, Math.floor(Number(r.quantity)) || 0);
    return i ? { item: i.id, name: i.name, quantity, price: i.price, cost: i.cost, prep: i.prep } : { item: null, name: r.name, quantity, price: Math.floor(Number(r.price)) || 0, cost: Math.floor(Number(r.cost)) || 0, prep: null };
  });
  const off = Math.floor(Number(discount)) || 0, s = sums(lines, rules, off), floor = lowest(lines, rules);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const list = checks(lines, rules, off, order.due, today);

  async function prepare() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/inbox/${chat}/quote`, "POST", { order: order.id, discount: off, lines: lines.map((l) => (l.item ? { item: l.item, quantity: l.quantity } : { name: l.name, quantity: l.quantity, price: l.price, cost: l.cost })) });
      await onDone();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div className="space-y-3">
      {rows.map((r, n) => (
        <div key={r.key} className="space-y-2 rounded-xl border border-line-2 p-2.5">
          <div className="flex gap-2">
            <select aria-label={tr(`Item ${n + 1}`)} value={r.item} onChange={(e) => change(r.key, { item: e.target.value })} className={cx(field, "flex-1")}>
              {shop.items.map((i) => <option key={i.id} value={i.id}>{i.name}, {inr(i.price)}</option>)}
              <option value={OWN}>{tr("Something else")}</option>
            </select>
            <input aria-label={tr(`Quantity of item ${n + 1}`)} type="number" min={1} value={r.quantity} onChange={(e) => change(r.key, { quantity: e.target.value })} className={cx(field, "!w-20")} />
            {rows.length > 1 && <button type="button" aria-label={tr(`Remove item ${n + 1}`)} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="grid h-10 w-8 shrink-0 place-items-center text-ink-3 hover:text-bad"><X size={16} aria-hidden /></button>}
          </div>
          {r.item === OWN && (
            <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
              <input aria-label={tr("Name")} placeholder={tr("Name")} maxLength={120} value={r.name} onChange={(e) => change(r.key, { name: e.target.value })} className={field} />
              <input aria-label={tr("Price each")} placeholder={tr("Price")} type="number" min={1} value={r.price} onChange={(e) => change(r.key, { price: e.target.value })} className={field} />
              <input aria-label={tr("Your cost each")} placeholder={tr("Cost")} type="number" min={0} value={r.cost} onChange={(e) => change(r.key, { cost: e.target.value })} className={field} />
            </div>
          )}
        </div>
      ))}
      <button type="button" onClick={() => setRows([...rows, { key: next++, item: shop.items[0]?.id ?? OWN, name: "", quantity: "1", price: "", cost: "" }])} className="flex min-h-9 items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink"><Plus size={15} aria-hidden />{tr("Add another item")}</button>
      <label className="flex items-center justify-between gap-3">{tr("Discount, ₹")}<input type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} className={cx(field, "!w-28")} /></label>
      <dl className="space-y-1 border-t border-line-2 pt-3 font-normal">
        <div className="flex justify-between"><dt className="text-ink-3">{tr("Your cost")}</dt><dd>{inr(s.cost)}</dd></div>
        {s.delivery > 0 && <div className="flex justify-between"><dt className="text-ink-3">{tr("Delivery included")}</dt><dd>{inr(s.delivery)}</dd></div>}
        <div className="flex justify-between text-[16px] font-medium"><dt>{tr("Customer pays")}</dt><dd>{inr(s.total)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-3">{tr("Your profit")}</dt><dd>{inr(s.profit)} ({s.margin.toFixed(1)}%)</dd></div>
      </dl>
      <ul className="space-y-1 text-[13.5px] font-normal">{list.map((c) => <li key={c.label} className={c.ok ? "text-ok" : "text-warn"}>{tr(c.ok ? c.label : c.why!)}</li>)}</ul>
      {s.total < floor && <p className="text-[13.5px] font-normal text-ink-2">{tr(`Your rules allow ${inr(floor)} at the lowest.`)}</p>}
      {error && <p role="alert" className="text-[14px] font-normal text-bad">{tr(error)}</p>}
      <div className="flex gap-2"><button type="button" onClick={prepare} disabled={busy} className={cx(act.base, act.dark, "flex-1")}>{busy ? <Working>{tr("Preparing…")}</Working> : tr(submit)}</button>{canCancel && <button type="button" onClick={onCancel} className={cx(act.base, act.line)}>{tr("Cancel")}</button>}</div>
    </div>
  );
}
