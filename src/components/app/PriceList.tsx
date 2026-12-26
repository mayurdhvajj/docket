"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import type { Item } from "@/lib/desk";
import { plural } from "@/lib/format";
import { useTr } from "@/components/app/Frame";

export type Listed = { name: string; price: number | null; days: number | null };
type Row = { key: number; id?: string; name: string; price: string; cost: string; prep: string; needs: string | null; available: number };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const number = (v: string, min: number) => /^\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= 10_000_000;
const ready = (r: Row) => !!r.name.trim() && number(r.price, 1) && number(r.cost, 0) && (!r.prep.trim() || (number(r.prep, 0) && Number(r.prep) <= 90));
const field = "h-11 w-full min-w-0 rounded-lg border bg-bg px-2.5 text-[16px] font-normal md:text-[14.5px]";

/** What Docket read from a price list, to check before it's saved. A list never shows costs, so the owner fills those in. */
export function PriceList({ found, items, onSave, onClose }: { found: Listed[]; items: Item[]; onSave: (items: object[]) => Promise<boolean>; onClose: () => void }) {
  const tr = useTr();
  const [rows, setRows] = useState<Row[]>(() => found.map((f, key) => {
    const old = items.find((i) => same(i.name, f.name));
    return { key, id: old?.id, name: old?.name ?? f.name, price: String(f.price ?? old?.price ?? ""), cost: old ? String(old.cost) : "", prep: String(f.days ?? old?.prep ?? ""), needs: old?.needs ?? null, available: old?.available ?? 1 };
  }));
  const [busy, setBusy] = useState(false);
  const set = (key: number, k: "name" | "price" | "cost" | "prep", v: string) => setRows((all) => all.map((r) => (r.key === key ? { ...r, [k]: v } : r)));
  const good = rows.filter(ready), left = rows.length - good.length;

  async function save() {
    setBusy(true);
    const ok = await onSave(good.map((r) => ({ id: r.id, name: r.name, price: Number(r.price), cost: Number(r.cost), prep: r.prep.trim() ? Number(r.prep) : null, needs: r.needs, available: r.available })));
    setBusy(false);
    if (!ok) return;
    if (left) setRows((all) => all.filter((r) => !ready(r)));
    else onClose();
  }
  return (
    <section aria-label={tr("Items found on your price list")} className="mt-4 rounded-xl bg-bg-2 p-3 md:p-4">
      <h3 className="text-[15.5px] font-medium">{tr(`${plural(rows.length, "item")} found. Check them, then add what each one costs you.`)}</h3>
      <p className="mt-0.5 text-[13.5px] leading-snug text-ink-2">{tr("Docket needs your cost to protect your margin. Nothing is saved until you press Save.")}</p>
      <div aria-hidden className="mt-3 hidden grid-cols-[minmax(0,1fr)_110px_110px_80px_44px] gap-2 px-0.5 text-[13px] text-ink-3 md:grid"><span>{tr("Name")}</span><span>{tr("Price, ₹")}</span><span>{tr("Your cost, ₹")}</span><span>{tr("Days")}</span></div>
      <ul className="mt-1 space-y-2 max-md:mt-3">
        {rows.map((r) => (
          <li key={r.key} className="grid grid-cols-3 gap-2 max-md:rounded-xl max-md:bg-surface max-md:p-3 md:grid-cols-[minmax(0,1fr)_110px_110px_80px_44px]">
            <span className="col-span-3 flex items-center gap-2 md:col-span-1">
              <input aria-label={tr("Name")} value={r.name} maxLength={120} disabled={!!r.id} onChange={(e) => set(r.key, "name", e.target.value)} className={cx(field, "border-line disabled:text-ink-2")} />
              {r.id && <span className="shrink-0 text-[12.5px] text-ink-3">{tr("in your list")}</span>}
              <Remove name={r.name} className="md:hidden" onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} />
            </span>
            {([["price", "Price, ₹", 1], ["cost", "Your cost, ₹", 0], ["prep", "Days", 0]] as const).map(([k, label, min]) => (
              <label key={k} className="text-[12.5px] text-ink-3"><span className="md:sr-only">{tr(label)}</span><input inputMode="numeric" value={r[k]} aria-label={`${tr(label)}, ${r.name}`} onChange={(e) => set(r.key, k, e.target.value)} className={cx(field, "text-ink", (k === "prep" ? !r[k].trim() || number(r[k], min) : number(r[k], min)) ? "border-line" : "border-warn")} /></label>
            ))}
            <Remove name={r.name} className="max-md:hidden" onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={save} disabled={busy || !good.length} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Saving…")}</Working> : good.length ? tr(`Save ${plural(good.length, "item")}`) : tr("Save")}</button>
        <button type="button" onClick={onClose} disabled={busy} className={cx(btn.base, btn.ghost, btn.md)}>{tr("Cancel")}</button>
        {left > 0 && <p className="text-[13.5px] text-warn">{tr(`${plural(left, "item")} still ${left === 1 ? "needs" : "need"} a price or cost`)}</p>}
      </div>
    </section>
  );
}
const Remove = ({ name, onClick, className }: { name: string; onClick: () => void; className: string }) => {
  const tr = useTr();
  return <button type="button" aria-label={tr(`Leave out ${name}`)} onClick={onClick} className={cx("grid h-11 w-11 shrink-0 place-items-center text-ink-3 hover:text-bad", className)}><X size={17} aria-hidden /></button>;
}
