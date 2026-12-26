"use client";

import { Pencil, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { cx } from "@/components/landing/styles";
import { DatePicker } from "@/components/Pick";
import { Working } from "@/components/Working";
import { api, dueDay } from "@/lib/client";
import { inr } from "@/lib/format";
import type { OrderFile, Thread } from "@/lib/inbox";
import { missing, STAGE_LABEL, summary, type Order, type OrderFields } from "@/lib/orders";
import { when } from "@/lib/tr";
import { act, Tag } from "./bits";
import { QuoteEditor } from "./QuoteEditor";
import { useTr } from "./Frame";

type Form = Record<keyof OrderFields | "total", string>;
const toForm = (o: Partial<Order> | null): Form => {
  const s = (v: string | number | null | undefined) => (v == null ? "" : String(v));
  return { product: s(o?.product), quantity: s(o?.quantity), details: s(o?.details), due: s(o?.due), budget: s(o?.budget), address: s(o?.address), total: s(o?.total) };
};
const number = (v: string) => (v.trim() ? Number(v) : null);

const input = "mt-1 block w-full rounded-xl border border-line bg-bg px-3 text-[16px] font-normal";

/** The orders beside a chat. AI can fill it in, but only what the owner saves counts. */
export function OrderPanel({ chat, thread, adding, start, onClose, onSaved }: { chat: string; thread: Thread; /** Opened to write an order, so start with the form. */ adding?: boolean; /** The order number to show first. */ start?: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const tr = useTr();
  const { orders, ai } = thread;
  // An order's id, "new", or null to follow whichever order the chat is about now.
  const [pick, setPick] = useState<string | null>(() => orders.find((f) => f.order.number === start)?.order.id ?? (adding ? "new" : null));
  const file = pick === "new" ? undefined : (orders.find((f) => f.order.id === pick) ?? orders[0]), order = file?.order ?? null;
  // Follows new readings of the chat until the owner starts typing.
  const [draft, setDraft] = useState<Form | null>(null);
  const [busy, setBusy] = useState<"" | "read" | "save">("");
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [editing, setEditing] = useState(!!adding);
  const form = draft ?? toForm(order), writing = !order || editing || !!draft;
  const set = (k: keyof Form) => (e: { target: { value: string } }) => { hold(); setDraft({ ...form, [k]: e.target.value }); setNote(null); };

  /** Stays on this order while it's being edited, even if the customer starts another. */
  const hold = () => setPick(order?.id ?? "new");
  const show = (id: string) => { setPick(id); setDraft(null); setEditing(false); setNote(null); };

  async function read() {
    hold();
    setBusy("read");
    setNote(null);
    try {
      const r = await api<OrderFields & { isOrder: boolean }>(`/api/inbox/${chat}/order`, "POST", { order: order?.id ?? null });
      if (!r.isOrder) setNote({ text: "This chat doesn't look like an order yet." });
      else {
        // Keep anything already written that the chat doesn't mention.
        const found = toForm(r);
        setDraft(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, found[k as keyof Form] || v])) as Form);
        setNote({ text: "Filled in from the chat. Check it, then save." });
      }
    } catch (e) {
      setNote({ text: (e as Error).message, bad: true });
    }
    setBusy("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy("save");
    setNote(null);
    try {
      const saved = await api<{ order: Order | null }>(`/api/inbox/${chat}/order`, "PUT", { order: order?.id ?? null, ...form, quantity: number(form.quantity), budget: number(form.budget), total: number(form.total) });
      await onSaved();
      setPick(saved.order?.id ?? null);
      setDraft(null);
      setEditing(false);
      setNote({ text: "Saved." });
    } catch (x) {
      setNote({ text: (x as Error).message, bad: true });
    }
    setBusy("");
  }

  const gaps = order ? missing(order) : [];
  const money = { type: "number", min: 1, max: 100_000_000, step: 1, inputMode: "numeric" } as const;
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line px-4">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-semibold leading-tight">{order ? tr(`Order #${order.number}`) : tr("New order")}</h3>
          <p className="truncate text-[13px] text-ink-3">{!order ? tr("Not saved yet") : order.external_id ? tr("From your website") : order.edited ? tr("Checked by you") : order.status === "new" ? tr("Filled in by AI, please check") : tr("Filled in by AI")}</p>
        </div>
        {order && <span className="ml-auto"><Tag tone={order.status === "new" || order.status === "quoted" ? "warn" : order.status === "cancelled" || order.status === "returned" ? "bad" : "ok"}>{tr(STAGE_LABEL[order.status])}</Tag></span>}
        <button type="button" onClick={onClose} aria-label={tr("Close order")} className="grid h-11 w-11 place-items-center xl:hidden"><X size={20} aria-hidden /></button>
      </div>
      {orders.length > 0 && (
        <div role="group" aria-label={tr("Orders in this chat")} className="flex shrink-0 flex-wrap gap-1.5 border-b border-line px-4 py-2">
          {orders.map(({ order: o }) => <button key={o.id} type="button" aria-pressed={order?.id === o.id} disabled={!!busy} onClick={() => show(o.id)} title={summary(o)} className={cx("h-8 shrink-0 rounded-lg px-2.5 text-[13px]", order?.id === o.id ? "bg-bg-2 font-semibold" : "text-ink-2 hover:bg-bg-2")}>#{o.number} {tr(STAGE_LABEL[o.status])}</button>)}
          <button type="button" aria-pressed={!order} disabled={!!busy} onClick={() => show("new")} className={cx("flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13px]", !order ? "bg-bg-2 font-semibold" : "text-ink-2 hover:bg-bg-2")}><Plus size={14} aria-hidden />{tr("Another order")}</button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto text-[14px] font-medium">
      {order && !writing && <Details order={order} gaps={gaps} />}
      {file && !writing && <Progress key={file.order.id} chat={chat} file={file} onChange={onSaved} />}
      {writing && <form id="order" onSubmit={save} className="space-y-3.5 px-4 py-4">
        {ai && <button type="button" onClick={read} disabled={!!busy} className={cx(act.base, act.line, "w-full")}>{busy === "read" ? <Working>{tr("Reading the chat…")}</Working> : order ? tr("Read the chat again") : tr("Fill in from the chat")}</button>}
        {gaps.length > 0 && !draft && <p className="rounded-xl bg-warn-soft px-3 py-2 font-normal leading-snug text-warn">{tr(`Still to ask: ${gaps.join(", ")}`)}</p>}
        <label className="block">{tr("What they want")}<input value={form.product} onChange={set("product")} maxLength={200} required className={cx(input, "h-11")} /></label>
        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <label className="block">{tr("Quantity")}<input {...money} max={1_000_000} value={form.quantity} onChange={set("quantity")} className={cx(input, "h-11")} /></label>
          <label className="block min-w-0">{tr("Needed by")}<DatePicker label={tr("Needed by")} value={form.due} onChange={(due) => set("due")({ target: { value: due } })} className={cx(input, "!flex h-11 min-w-0")} /></label>
        </div>
        <label className="block">{tr("Sizes, colours and details")}<textarea rows={4} value={form.details} onChange={set("details")} maxLength={2000} className={cx(input, "py-2.5 leading-snug")} /></label>
        <label className="block">{tr("Deliver to")}<textarea rows={2} value={form.address} onChange={set("address")} maxLength={500} className={cx(input, "py-2.5 leading-snug")} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">{tr("Their budget, ₹")}<input {...money} value={form.budget} onChange={set("budget")} className={cx(input, "h-11")} /></label>
          <label className="block">{tr("Your price, ₹")}<input {...money} value={form.total} onChange={set("total")} className={cx(input, "h-11")} /></label>
        </div>
      </form>}
      {thread.history.length > 0 && (
        <details className="border-t border-line px-4 py-3">
          <summary className="cursor-pointer text-ink-2">{tr("What has happened")}</summary>
          <ol className="mt-3 space-y-2.5 font-normal">
            {thread.history.map((h) => <li key={h.id} className="leading-snug"><span className="text-ink-3">{tr({ docket: "Docket", you: "You", customer: "Customer" }[h.who])}, {when(new Date(h.at), tr.lang, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span><br />{tr(h.what)}</li>)}
          </ol>
        </details>
      )}
      </div>
      <div className="shrink-0 border-t border-line p-4">
        {note && <p role={note.bad ? "alert" : "status"} className={cx("mb-2.5 text-[14px] leading-snug", note.bad ? "text-bad" : "text-ink-2")}>{tr(note.text)}</p>}
        {writing ? (
          <div className="flex flex-wrap gap-2">
            <button form="order" disabled={!!busy || (!draft && !!order?.edited)} className={cx(act.base, act.dark, "flex-1")}>{busy === "save" ? <Working>{tr("Saving…")}</Working> : tr("Save order")}</button>
            {order && <button type="button" onClick={() => { setDraft(null); setEditing(false); setNote(null); }} disabled={!!busy} className={cx(act.base, act.line)}>{tr("Cancel")}</button>}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { hold(); setEditing(true); setNote(null); }} className={cx(act.base, act.line, "flex-1")}><Pencil size={14} aria-hidden />{tr("Edit details")}</button>
            {ai && <button type="button" onClick={read} disabled={!!busy} className={cx(act.base, act.line, "flex-1")}>{busy === "read" ? <Working>{tr("Reading…")}</Working> : tr("Read chat again")}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

function Details({ order: o, gaps }: { order: Order; gaps: string[] }) {
  const tr = useTr();
  const rows: [string, string | null][] = [["Product", o.product], ["Quantity", o.quantity ? tr(`${o.quantity.toLocaleString("en-IN")} ${o.quantity === 1 ? "piece" : "pieces"}`) : null], ["Budget", o.budget ? tr(`Up to ${inr(o.budget)}`) : null], ["Deliver by", o.due && dueDay(o.due, tr.lang)], ["Price", o.total ? inr(o.total) : null], ["Website order", o.external_id]];
  const long: [string, string | null][] = [["Details", o.details], ["Deliver to", o.address], ["Filled in by the customer", o.personal]];
  return (
    <section aria-label={tr("Order details")} className="border-b border-line px-4 pb-4 pt-2">
      <dl className="divide-y divide-line-2 text-[13.5px]">
        {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="shrink-0 font-normal text-ink-3">{tr(k)}</dt><dd className="text-right [overflow-wrap:anywhere]">{v}</dd></div>)}
        {long.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-2"><dt className="font-normal text-ink-3">{tr(k)}</dt><dd className="mt-0.5 whitespace-pre-wrap leading-snug [overflow-wrap:anywhere]">{v}</dd></div>)}
      </dl>
      {gaps.length > 0 && <div className="mt-2 rounded-xl bg-bg-2 p-3 text-[13.5px]"><p className="font-semibold">{tr("Still missing")}</p><p className="mt-2 flex flex-wrap gap-1.5">{gaps.map((g) => <Tag key={g} tone="bad">{tr(g[0].toUpperCase() + g.slice(1))}</Tag>)}</p></div>}
    </section>
  );
}

/** Quote, money and tasks for a saved order. */
function Progress({ chat, file, onChange }: { chat: string; file: OrderFile; onChange: () => Promise<void> }) {
  const tr = useTr();
  const [editing, setEditing] = useState(false);
  const [paid, setPaid] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(""); // the path being saved
  const { order, quote: q, tasks, advance } = file;
  const early = order.status === "new" || order.status === "quoted";
  async function run(path: string, body: object) {
    setError("");
    setSaving(path);
    try { await api(path, "PATCH", body); setPaid(null); } catch (e) { setError((e as Error).message); }
    await onChange();
    setSaving("");
  }
  return (
    <div className="space-y-4 border-b border-line bg-bg px-4 py-4">
      <section aria-label={tr("Quote")}>
        {q && !editing && (
          <dl className="mb-3 space-y-1 font-normal">
            {q.lines.map((l, i) => <div key={i} className="flex justify-between gap-3"><dt className="[overflow-wrap:anywhere]">{l.quantity} × {l.name}</dt><dd className="shrink-0">{inr(l.price * l.quantity)}</dd></div>)}
            {q.discount > 0 && <div className="flex justify-between text-ink-3"><dt>{tr("Discount")}</dt><dd>{inr(-q.discount)}</dd></div>}
            {q.delivery > 0 && <div className="flex justify-between text-ink-3"><dt>{tr("Delivery")}</dt><dd>{inr(q.delivery)}</dd></div>}
            <div className="flex justify-between border-t border-line-2 pt-1.5 text-[16px] font-medium"><dt>{q.status === "accepted" ? tr("Agreed price") : q.status === "sent" ? tr("Quote sent") : tr("Quote, not sent")}</dt><dd>{inr(q.total)}</dd></div>
          </dl>
        )}
        {q && !editing && (
          <dl className="mb-3 space-y-1 rounded-xl bg-ink p-3.5 text-[13.5px] font-normal text-white/70">
            <div className="flex justify-between"><dt>{tr("Your cost")}</dt><dd>{inr(q.cost)}</dd></div>
            <div className="flex justify-between"><dt>{tr("Price")}</dt><dd>{inr(q.total)}</dd></div>
            <div className="!mt-2 flex justify-between border-t border-white/15 pt-2 text-[15px] font-semibold text-white"><dt>{tr("Margin")}</dt><dd className={q.total > q.cost ? "text-[#7fe0ad]" : "text-[#ffb3a8]"}>{(((q.total - q.cost) / q.total) * 100).toFixed(1)}%</dd></div>
            <div className="flex justify-between"><dt>{tr("Your profit")}</dt><dd>{inr(q.total - q.cost)}</dd></div>
          </dl>
        )}
        {early && (editing
          ? <QuoteEditor chat={chat} order={order} quote={q} onCancel={() => setEditing(false)} onDone={async () => { await onChange(); setEditing(false); }} />
          : <button type="button" onClick={() => setEditing(true)} className={cx(act.base, q ? act.line : act.dark, "w-full")}>{q ? tr("Change the quote") : tr("Make a quote")}</button>)}
      </section>
      {!early && !!order.total && (
        <form onSubmit={(e) => { e.preventDefault(); void run(`/api/orders/${order.id}`, { paid: Number(paid ?? order.paid) }); }}>
          <label className="block">{tr("Money received, ₹")}<span className="mt-1 flex gap-2"><input type="number" min={0} max={100_000_000} step={1} inputMode="numeric" value={paid ?? order.paid} onChange={(e) => setPaid(e.target.value)} className="h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 text-[16px] font-normal" /><button disabled={paid === null || !!saving} className={cx(act.base, act.line)}>{saving.startsWith("/api/orders") ? <Working>{tr("Saving…")}</Working> : tr("Save")}</button></span>
          </label>
          <p className="mt-1.5 font-normal leading-snug text-ink-3">{tr(order.paid >= order.total ? "Fully paid." : order.paid >= advance ? `${inr(order.total - order.paid)} still to come.` : `Advance needed: ${inr(advance)}.`)} {tr("Enter it only after you see it in your account.")}</p>
        </form>
      )}
      {!early && tasks.length > 0 && (
        <section aria-label={tr("Tasks")}>
          <ul className="space-y-0.5">
            {tasks.map((t) => <li key={t.id}><label className="flex min-h-10 items-center gap-3 font-normal">{saving === `/api/tasks/${t.id}` ? <Working><span className="sr-only">{tr("Saving…")}</span></Working> : <input type="checkbox" checked={t.done} disabled={!!saving} onChange={() => run(`/api/tasks/${t.id}`, { done: !t.done })} className="h-5 w-5 shrink-0 accent-ink" />}<span className={cx("flex-1 leading-snug", t.done && "text-ink-3 line-through")}>{tr(t.title)}</span><span className="shrink-0 text-ink-3">{dueDay(t.due, tr.lang)}</span></label></li>)}
          </ul>
        </section>
      )}
      {error && <p role="alert" className="font-normal text-bad">{tr(error)}</p>}
    </div>
  );
}
