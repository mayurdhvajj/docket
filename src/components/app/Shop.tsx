"use client";

import Link from "next/link";
import { Pencil, Plus, ScanText, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, upload as sendFile } from "@/lib/client";
import { readTable } from "@/lib/csv";
import { RULE_LIMITS, type Item, type Rules, type Settings } from "@/lib/desk";
import { inr, plural } from "@/lib/format";
import { shrink } from "@/lib/media";
import { Dictate } from "./Dictate";
import { ModePicker } from "./ModePicker";
import { OwnVoice } from "./OwnVoice";
import { panel } from "./bits";
import { PriceList, type Listed } from "./PriceList";
import { Shell } from "./Shell";
import { InstagramCard } from "./InstagramCard";
import { SiteOrders } from "./SiteOrders";
import { rich } from "@/lib/rich";
import { Confirm } from "./Confirm";
import { useTr } from "@/components/app/Frame";

const input = "mt-1 block h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[16px] font-normal";

/** Two screens over the same settings: the catalogue, and what Docket may do. */
export function Shop({ view, business, initial, start }: { view: "items" | "rules"; business: string; initial: Settings; start: Item[] }) {
  const tr = useTr();
  const [s, setS] = useState(initial);
  const [items, setItems] = useState(start);
  const tab = "flex h-10 items-center justify-center rounded-lg text-[14.5px]";
  return (
    <Shell business={business} mode={s.mode} title={view === "items" ? tr("Catalogue") : tr("Rules & automation")} sub={view === "items" ? tr("What you sell, for how much, and what it costs you") : tr("What Docket may do, and what it knows")}>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <nav aria-label={tr("Shop")} className="grid grid-cols-2 gap-1 rounded-xl bg-bg-2 p-1 md:hidden">
            {([["items", "/shop", "Catalogue"], ["rules", "/rules", "Rules & AI"]] as const).map(([k, href, label]) => <Link key={k} href={href} aria-current={view === k ? "page" : undefined} className={cx(tab, view === k ? "bg-surface font-semibold ring-1 ring-line" : "text-ink-2")}>{tr(label)}</Link>)}
          </nav>
          {view === "items" ? <Catalogue items={items} onChange={setItems} ai={s.mode !== "off"} /> : (
            <>
              <section className={cx(panel, "p-4 md:p-5")}>
                <h2 className="text-[17px] font-medium">{tr("How much Docket does on its own")}</h2>
                <ModePicker mode={s.mode} canAi={s.canAi} onChange={(mode) => setS({ ...s, mode })} />
                {s.mode === "auto" && !items.length && <p className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-[14px] text-warn">{rich(tr("<a>Add your items and prices</a>. Until then, every quote waits for you."), { a: (t) => <Link href="/shop" className="underline underline-offset-4">{t}</Link> })}</p>}
              </section>
              <RulesForm rules={s.rules} onSaved={(rules) => setS({ ...s, rules })} />
              <OwnVoice ai={s.mode !== "off"} />
              <About about={s.about} ai={s.mode !== "off"} />
              <InstagramCard />
              <SiteOrders />
            </>
          )}
        </div>
      </main>
    </Shell>
  );
}

type Draft = { id?: string; name: string; price: string; cost: string; prep: string; needs: string; available: boolean };
const blank: Draft = { name: "", price: "", cost: "", prep: "", needs: "", available: true };

function Catalogue({ items, onChange, ai }: { items: Item[]; onChange: (i: Item[]) => void; ai: boolean }) {
  const tr = useTr();
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [importing, setImporting] = useState(false);
  const [reading, setReading] = useState(false), [found, setFound] = useState<Listed[] | null>(null);
  const [removing, setRemoving] = useState(""), [sure, setSure] = useState<Item | null>(null);
  const remove = (i: Item) => { setRemoving(i.id); void run(() => api("/api/shop/items", "DELETE", { id: i.id }), "Removed.").then(() => setRemoving("")); };
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setEdit((d) => d && { ...d, [k]: e.target.value });

  async function run(work: () => Promise<{ items: Item[] }>, done: string) {
    setBusy(true);
    setNote(null);
    let ok = true;
    try { onChange((await work()).items); setNote({ text: done }); setEdit(null); } catch (e) { ok = false; setNote({ text: (e as Error).message, bad: true }); }
    setBusy(false);
    return ok;
  }
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    void run(() => api("/api/shop/items", "POST", { items: [{ ...edit, price: Number(edit.price), cost: Number(edit.cost), prep: edit.prep.trim() ? Number(edit.prep) : null }] }), "Saved.");
  };
  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > 200_000) return setNote({ text: "Use a file with up to 500 items.", bad: true });
    const r = readTable(await file.text());
    if ("error" in r) return setNote({ text: r.error, bad: true });
    setImporting(true);
    await run(() => api("/api/shop/items", "POST", { items: r.items }), `${plural(r.items.length, "item")} saved.`);
    setImporting(false);
  }
  /** A photo or PDF of a price list. */
  async function scan(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setNote(null);
    setFound(null);
    try {
      const pdf = file.type === "application/pdf";
      // Big enough to read small print, small enough to send.
      const ready = pdf ? file : await shrink(file, 2400, 0.85).catch(() => { throw new Error("That file isn't a photo or PDF we can open."); });
      if (ready.size > 4_000_000) throw new Error("Use a PDF under 4 MB, or a photo of the list.");
      setFound((await sendFile<{ items: Listed[] }>("/api/shop/read", ready)).items);
      setEdit(null);
    } catch (e) { setNote({ text: (e as Error).message, bad: true }); }
    setReading(false);
  }
  const money = { type: "number", min: 0, max: 10_000_000, step: 1, inputMode: "numeric", required: true } as const;

  return (
    <section className={cx(panel, "p-4 md:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl"><h2 className="text-[17px] font-medium">{tr("What you sell")}</h2><p className="mt-0.5 text-[14px] leading-snug text-ink-2">{tr("Docket prices every quote from this list. Your costs are never shown to customers.")}</p></div>
        <div className="flex flex-wrap gap-2">
          {ai && <label className={cx(btn.base, btn.ghost, "h-10 cursor-pointer gap-2 px-4 text-[14.5px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink")}>{reading ? <Working>{tr("Reading your list…")}</Working> : <><ScanText size={15} aria-hidden />{tr("Read a price list")}</>}<input type="file" accept="image/*,application/pdf" className="sr-only" disabled={busy || reading} onChange={(e) => { void scan(e.target.files?.[0]); e.target.value = ""; }} /></label>}
          <label className={cx(btn.base, btn.ghost, "h-10 cursor-pointer gap-2 px-4 text-[14.5px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink")}>{importing ? <Working>{tr("Importing…")}</Working> : <><Upload size={15} aria-hidden />{tr("Import CSV")}</>}<input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <button type="button" onClick={() => { setEdit(blank); setNote(null); }} className={cx(btn.base, btn.primary, "h-10 gap-1.5 px-4 text-[14.5px]")}><Plus size={16} aria-hidden />{tr("Add item")}</button>
        </div>
      </div>
      <p className="mt-2 text-[13px] text-ink-3">{ai && tr("Take a photo of your printed price list, or use a PDF. ")}{tr("CSV columns: name, price, cost, days, needs. The last two are optional.")}</p>
      {found && <PriceList found={found} items={items} onClose={() => setFound(null)} onSave={(list) => run(() => api("/api/shop/items", "POST", { items: list }), `${plural(list.length, "item")} saved.`)} />}
      {edit && (
        <form onSubmit={save} className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-bg-2 p-4 text-[14px] font-medium md:grid-cols-6">
          <label className="col-span-2 md:col-span-3">{tr("Name")}<input autoFocus required maxLength={120} value={edit.name} onChange={set("name")} placeholder={tr("Chocolate cake, 1 kg")} className={input} /></label>
          <label>{tr("Price, ₹")}<input {...money} min={1} value={edit.price} onChange={set("price")} className={input} /></label>
          <label>{tr("Your cost, ₹")}<input {...money} value={edit.cost} onChange={set("cost")} className={input} /></label>
          <label>{tr("Days to make")}<input type="number" min={0} max={90} value={edit.prep} onChange={set("prep")} className={input} /></label>
          <label className="col-span-2 md:col-span-4">{tr("The customer must send")}<input maxLength={300} value={edit.needs} onChange={set("needs")} placeholder={tr("logo file, player names")} className={input} /></label>
          <label className="col-span-2 flex items-center gap-2 font-normal md:self-end md:pb-2.5"><input type="checkbox" checked={edit.available} onChange={(e) => setEdit({ ...edit, available: e.target.checked })} className="h-5 w-5 accent-ink" />{tr("Available now")}</label>
          <div className="col-span-2 flex gap-2 md:col-span-6"><button disabled={busy} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Saving…")}</Working> : tr("Save item")}</button><button type="button" onClick={() => setEdit(null)} className={cx(btn.base, btn.ghost, btn.md)}>{tr("Cancel")}</button></div>
        </form>
      )}
      {note && <p role={note.bad ? "alert" : "status"} className={cx("mt-3 text-[14px]", note.bad ? "text-bad" : "text-ink-2")}>{tr(note.text)}</p>}
      {items.length > 0 && (
        <ul className="mt-3 divide-y divide-line-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium [overflow-wrap:anywhere]">{i.name}{!i.available && <span className="font-normal text-ink-3">{" "}{tr("(not available)")}</span>}</p>
                <p className="text-[13.5px] leading-snug text-ink-3">{tr(`${inr(i.price)}, costs you ${inr(i.cost)}`)}{i.prep !== null && `, ${tr(`${plural(i.prep, "day")} to make`)}`}{i.needs && `. ${tr(`Needs ${i.needs}`)}`}</p>
              </div>
              <button type="button" aria-label={tr(`Edit ${i.name}`)} onClick={() => { setNote(null); setEdit({ id: i.id, name: i.name, price: String(i.price), cost: String(i.cost), prep: i.prep === null ? "" : String(i.prep), needs: i.needs ?? "", available: !!i.available }); }} className="grid h-11 w-11 shrink-0 place-items-center text-ink-3 hover:text-ink"><Pencil size={16} aria-hidden /></button>
              <button type="button" aria-label={tr(`Remove ${i.name}`)} disabled={busy} onClick={() => setSure(i)} className="grid h-11 w-11 shrink-0 place-items-center text-ink-3 hover:text-bad">{removing === i.id ? <Working><span className="sr-only">{tr("Removing…")}</span></Working> : <Trash2 size={16} aria-hidden />}</button>
            </li>
          ))}
        </ul>
      )}
      {sure && <Confirm text={tr(`Remove ${sure.name} from your list?`)} yes={tr("Remove")} onYes={() => remove(sure)} onClose={() => setSure(null)} />}
    </section>
  );
}

const RULE_TEXT: [keyof typeof RULE_LIMITS, string, string][] = [
  ["minMargin", "Lowest margin, %", "Quotes below this always wait for you"],
  ["maxDiscount", "Biggest discount, %", "The most Docket may take off"],
  ["approveAbove", "Ask me above, ₹", "Bigger quotes wait for you"],
  ["advance", "Advance, %", "Asked for when an order is confirmed"],
  ["prepDays", "Days to prepare", "For items without their own"],
  ["delivery", "Delivery charge, ₹", "Added to every quote"],
  ["overhead", "Your cost per order, ₹", "Packing, shipping and labour"],
];
function RulesForm({ rules, onSaved }: { rules: Rules; onSaved: (r: Rules) => void }) {
  const tr = useTr();
  const [form, setForm] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, String(v)])));
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false), [voice, setVoice] = useState(rules.voice);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...Object.fromEntries(RULE_TEXT.map(([k]) => [k, Number(form[k])])), upi: form.upi, voice };
      onSaved((await api<{ settings: Settings }>("/api/shop", "PATCH", { rules: body })).settings.rules);
      setNote({ text: "Rules saved." });
    } catch (x) { setNote({ text: (x as Error).message, bad: true }); }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className={cx(panel, "p-4 md:p-5")}>
      <h2 className="text-[17px] font-medium">{tr("Your rules")}</h2>
      <p className="mt-0.5 text-[14px] text-ink-2">{tr("Checked by plain code on every quote, not by AI.")}</p>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 text-[14px] font-medium md:grid-cols-4">
        {RULE_TEXT.map(([k, label, hint]) => (
          <label key={k}>{tr(label)}<input type="number" required step={1} min={RULE_LIMITS[k][0]} max={RULE_LIMITS[k][1]} inputMode="numeric" value={form[k]} onChange={(e) => { setForm({ ...form, [k]: e.target.value }); setNote(null); }} className={input} /><span className="mt-1 block text-[12.5px] font-normal leading-snug text-ink-3">{tr(hint)}</span></label>
        ))}
        <label>{tr("UPI ID")}<input value={form.upi} maxLength={100} autoCapitalize="none" onChange={(e) => { setForm({ ...form, upi: e.target.value }); setNote(null); }} placeholder={tr("name@bank")} className={input} /><span className="mt-1 block text-[12.5px] font-normal leading-snug text-ink-3">{tr("Shown to customers for the advance")}</span></label>
      </div>
      <label className="mt-4 flex items-start gap-3 text-[14px]"><input type="checkbox" checked={voice} onChange={(e) => { setVoice(e.target.checked); setNote(null); }} className="mt-0.5 h-5 w-5 shrink-0 accent-ink" /><span><span className="font-medium">{tr("Answer voice notes with voice")}</span><span className="block text-[13px] leading-snug text-ink-3">{tr("The reply goes out in writing first, then as a voice note in the customer's language. That's two WhatsApp messages instead of one.")}</span></span></label>
      <div className="mt-4 flex items-center gap-4"><button disabled={busy} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Saving…")}</Working> : tr("Save rules")}</button>{note && <p role={note.bad ? "alert" : "status"} className={cx("text-[14px]", note.bad ? "text-bad" : "text-ink-2")}>{tr(note.text)}</p>}</div>
    </form>
  );
}

function About({ about, ai }: { about: string; ai: boolean }) {
  const tr = useTr();
  const [text, setText] = useState(about);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try { await api("/api/shop", "PATCH", { about: text }); setNote({ text: "Saved." }); } catch (x) { setNote({ text: (x as Error).message, bad: true }); }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className={cx(panel, "p-4 md:p-5")}>
      <label htmlFor="about" className="text-[17px] font-medium">{tr("What customers ask about")}</label>
      <p className="mt-0.5 text-[14px] text-ink-2">{tr("Where you deliver, opening hours, materials, returns. Docket answers questions only from these notes and your item prices. Anything else comes to you.")}</p>
      <textarea id="about" rows={5} maxLength={4000} value={text} onChange={(e) => { setText(e.target.value); setNote(null); }} placeholder={tr("We deliver anywhere in Pune.\nOpen 10 am to 8 pm, closed on Sundays.")} className="mt-3 block w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-[16px] leading-snug" />
      <div className="mt-3 flex items-center gap-4"><button disabled={busy} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Saving…")}</Working> : tr("Save notes")}</button>{ai && <Dictate label={tr("Dictate your notes")} disabled={busy} onError={(t) => setNote(t ? { text: t, bad: true } : null)} onText={(t) => { setNote(null); setText((x) => (x.trim() ? `${x.trimEnd()}\n${t}` : t).slice(0, 4000)); }} />}{note && <p role={note.bad ? "alert" : "status"} className={cx("text-[14px]", note.bad ? "text-bad" : "text-ink-2")}>{tr(note.text)}</p>}</div>
    </form>
  );
}
