"use client";

import { Camera, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { keepLang, useTr } from "@/components/app/Frame";
import { api, upload as sendFile } from "@/lib/client";
import { leaveTo } from "@/lib/leave";
import { shrink } from "@/lib/media";

type Row = { key: number; name: string; price: string };
const MOST = 40, field = "h-11 w-full min-w-0 rounded-lg border border-line bg-bg px-2.5 text-[16px]";
const good = (r: Row) => !!r.name.trim() && /^[1-9]\d{0,5}$/.test(r.price.trim());

/** The demo with the visitor's own shop: a photo of any price list becomes its items, and orders are taken on them. */
export function OwnShop({ going }: { going: boolean }) {
  const tr = useTr();
  const [busy, setBusy] = useState<"" | "reading" | "opening">("");
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [name, setName] = useState("");
  const open = useRef(going), next = useRef(0);
  const row = (n = "", price = ""): Row => ({ key: next.current++, name: n, price });
  const set = (key: number, k: "name" | "price", v: string) => setRows((all) => all!.map((r) => (r.key === key ? { ...r, [k]: v } : r)));

  async function read(file: Blob) {
    setBusy("reading");
    setError("");
    try {
      const pdf = file.type === "application/pdf";
      if (pdf && file.size > 4_000_000) throw new Error("Use a PDF under 4 MB, or a photo of the list.");
      const ready = pdf ? file : await shrink(file, 2400, 0.85).catch(() => { throw new Error("That file isn't a photo or PDF we can open."); });
      if (!open.current) { await api("/api/demo", "POST"); open.current = true; }
      const { items } = await sendFile<{ items: { name: string; price: number | null }[] }>("/api/shop/read", ready);
      setRows(items.slice(0, MOST).map((i) => row(i.name, String(i.price ?? ""))));
    } catch (e) { setError((e as Error).message); }
    setBusy("");
  }
  async function sample() {
    setError("");
    try { await read(await (await fetch("/sample-price-list.jpg")).blob()); } catch { setError("Couldn't connect. Please try again."); }
  }
  async function start() {
    setBusy("opening");
    setError("");
    try {
      await api("/api/demo/shop", "POST", { name, items: rows!.filter(good).map((r) => ({ name: r.name, price: Number(r.price) })) });
      if (tr.lang !== "en") keepLang(tr.lang);
      return leaveTo("/demo/play");
    } catch (e) { setError((e as Error).message); }
    setBusy("");
  }

  const ready = rows?.filter(good).length ?? 0;
  return (
    <section id="own" aria-labelledby="own-title" className="mt-10 max-w-xl scroll-mt-24 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 id="own-title" className="font-display text-[22px] font-medium tracking-[-0.02em]">{tr("Or make it your own shop")}</h2>
      {!rows ? <>
        <p className="mt-1.5 text-[16px] leading-relaxed text-ink-2">{tr("Take a photo of any price list, menu or rate card. Docket reads the items and prices, and then takes orders on them.")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <label className={cx(btn.base, btn.primary, btn.lg, "focus-within:outline-2 focus-within:outline-offset-2", busy ? "opacity-60" : "cursor-pointer")}>
            {busy ? <Working>{tr("Reading your price list…")}</Working> : <><Camera size={18} aria-hidden />{tr("Photograph a price list")}</>}
            <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void read(f); }} />
          </label>
          {!busy && <button type="button" onClick={sample} className="min-h-11 text-[15px] font-medium underline decoration-accent underline-offset-4">{tr("No list nearby? Use our sample")}</button>}
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-3">{busy ? tr("This can take up to a minute.") : tr("Sarvam AI reads the photo. Docket doesn't keep it.")}</p>
      </> : <>
        <p className="mt-1.5 text-[16px] leading-relaxed text-ink-2">{tr("Check what Docket found, and fix anything that's wrong.")}</p>
        <label className="mt-4 block text-[14px] font-medium">{tr("Shop name")}<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={tr("My shop")} className={cx(field, "mt-1 font-normal")} /></label>
        <div aria-hidden className="mt-4 grid grid-cols-[minmax(0,1fr)_72px_36px] gap-1.5 sm:grid-cols-[minmax(0,1fr)_96px_44px] sm:gap-2 text-[14px] font-medium"><span>{tr("Item")}</span><span>{tr("Price, ₹")}</span></div>
        <ul className="mt-1 max-h-[340px] space-y-2 overflow-y-auto py-1">
          {rows.map((r) => (
            <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_72px_36px] gap-1.5 sm:grid-cols-[minmax(0,1fr)_96px_44px] sm:gap-2">
              <input aria-label={tr("Item")} value={r.name} maxLength={120} onChange={(e) => set(r.key, "name", e.target.value)} className={field} />
              <input aria-label={`${tr("Price, ₹")}, ${r.name}`} inputMode="numeric" value={r.price} onChange={(e) => set(r.key, "price", e.target.value)} className={cx(field, r.name.trim() && !good(r) && "!border-warn")} />
              <button type="button" aria-label={tr(`Leave out ${r.name || "this row"}`)} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="grid h-11 w-9 place-items-center text-ink-3 hover:text-bad sm:w-11"><X size={17} aria-hidden /></button>
            </li>
          ))}
        </ul>
        {rows.length < MOST && <button type="button" onClick={() => setRows([...rows, row()])} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium"><Plus size={16} aria-hidden />{tr("Add a row")}</button>}
        <p className="mt-1 text-[14px] leading-relaxed text-ink-3">{tr("We count your cost as 60% of each price, so you can see a profit. Customers never see it.")}{going && <>{" "}{tr("This replaces the demo you have open.")}</>}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={start} disabled={!!busy || !ready} className={cx(btn.base, btn.primary, btn.lg, "disabled:opacity-50")}>{busy ? <Working>{tr("Opening your shop…")}</Working> : tr("Open my shop")}</button>
          <button type="button" onClick={() => { setRows(null); setError(""); }} disabled={!!busy} className={cx(btn.base, btn.ghost, btn.lg)}>{tr("Try another photo")}</button>
        </div>
      </>}
      {error && <p role="alert" className="mt-3 text-[15px] text-bad">{tr(error)}{!rows && <button type="button" onClick={() => { setError(""); void type(); }} className="ml-1.5 underline underline-offset-2">{tr("Type the items instead")}</button>}</p>}
    </section>
  );

  /** For when a photo can't be read: the same form, empty. */
  async function type() {
    try {
      if (!open.current) { await api("/api/demo", "POST"); open.current = true; }
      setRows([row(), row(), row()]);
    } catch (e) { setError((e as Error).message); }
  }
}
