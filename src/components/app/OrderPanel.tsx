"use client";

import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, dueDay } from "@/lib/client";
import { inr } from "@/lib/format";
import type { Thread } from "@/lib/inbox";
import { missing, STAGE_LABEL, type Order, type OrderFields } from "@/lib/orders";
import { QuoteEditor } from "./QuoteEditor";

type Form = Record<keyof OrderFields | "total", string>;
const toForm = (o: Partial<Order> | null): Form => {
  const s = (v: string | number | null | undefined) => (v == null ? "" : String(v));
  return { product: s(o?.product), quantity: s(o?.quantity), details: s(o?.details), due: s(o?.due), budget: s(o?.budget), address: s(o?.address), total: s(o?.total) };
};
const number = (v: string) => (v.trim() ? Number(v) : null);

const input = "mt-1 block w-full rounded-xl border border-line bg-bg px-3 text-[16px] font-normal";

/** The order beside a chat. AI can fill it in, but only what the owner saves counts. */
export function OrderPanel({ chat, thread, onClose, onSaved }: { chat: string; thread: Thread; onClose: () => void; onSaved: () => Promise<void> }) {
  const { order, ai } = thread;
  // Follows new readings of the chat until the owner starts typing.
  const [draft, setDraft] = useState<Form | null>(null);
  const [busy, setBusy] = useState<"" | "read" | "save">("");
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const form = draft ?? toForm(order);
  const set = (k: keyof Form) => (e: { target: { value: string } }) => { setDraft({ ...form, [k]: e.target.value }); setNote(null); };

  async function read() {
    setBusy("read");
    setNote(null);
    try {
      const r = await api<OrderFields & { isOrder: boolean }>(`/api/inbox/${chat}/order`, "POST");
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
      await api(`/api/inbox/${chat}/order`, "PUT", { ...form, quantity: number(form.quantity), budget: number(form.budget), total: number(form.total) });
      await onSaved();
      setDraft(null);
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
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
        <div>
          <h3 className="text-[17px] font-medium leading-tight">{order ? `Order #${order.number}` : "New order"}</h3>
          <p className="text-[13.5px] text-ink-3">{!order ? "Not saved yet" : order.status === "new" && !order.edited ? "Filled in by AI, please check" : STAGE_LABEL[order.status]}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close order" className="grid h-11 w-11 place-items-center xl:hidden"><X size={20} aria-hidden /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto text-[14px] font-medium">
      {order && <Progress chat={chat} order={order} thread={thread} onChange={onSaved} />}
      <form id="order" onSubmit={save} className="space-y-3.5 px-4 py-4">
        {ai && <button type="button" onClick={read} disabled={!!busy} className={cx(btn.base, btn.ghost, btn.md, "w-full disabled:opacity-50")}>{busy === "read" ? <Working>Reading the chat…</Working> : order ? "Read the chat again" : "Fill in from the chat"}</button>}
        {gaps.length > 0 && !draft && <p className="rounded-xl bg-warn-soft px-3 py-2 font-normal leading-snug text-warn">Still to ask: {gaps.join(", ")}</p>}
        <label className="block">What they want<input value={form.product} onChange={set("product")} maxLength={200} required className={cx(input, "h-11")} /></label>
        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <label className="block">Quantity<input {...money} max={1_000_000} value={form.quantity} onChange={set("quantity")} className={cx(input, "h-11")} /></label>
          <label className="block">Needed by<input type="date" value={form.due} onChange={set("due")} className={cx(input, "h-11 min-w-0")} /></label>
        </div>
        <label className="block">Sizes, colours and details<textarea rows={4} value={form.details} onChange={set("details")} maxLength={2000} className={cx(input, "py-2.5 leading-snug")} /></label>
        <label className="block">Deliver to<textarea rows={2} value={form.address} onChange={set("address")} maxLength={500} className={cx(input, "py-2.5 leading-snug")} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">Their budget, ₹<input {...money} value={form.budget} onChange={set("budget")} className={cx(input, "h-11")} /></label>
          <label className="block">Your price, ₹<input {...money} value={form.total} onChange={set("total")} className={cx(input, "h-11")} /></label>
        </div>
      </form>
      {thread.history.length > 0 && (
        <details className="border-t border-line px-4 py-3">
          <summary className="cursor-pointer text-ink-2">What has happened</summary>
          <ol className="mt-3 space-y-2.5 font-normal">
            {thread.history.map((h) => <li key={h.id} className="leading-snug"><span className="text-ink-3">{{ docket: "Docket", you: "You", customer: "Customer" }[h.who]}, {new Date(h.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span><br />{h.what}</li>)}
          </ol>
        </details>
      )}
      </div>
      <div className="shrink-0 border-t border-line p-4">
        {note && <p role={note.bad ? "alert" : "status"} className={cx("mb-2.5 text-[14px] leading-snug", note.bad ? "text-bad" : "text-ink-2")}>{note.text}</p>}
        <button form="order" disabled={!!busy || (!draft && !!order?.edited)} className={cx(btn.base, btn.primary, btn.md, "w-full disabled:opacity-50")}>{busy === "save" ? <Working>Saving…</Working> : "Save order"}</button>
      </div>
    </div>
  );
}

/** Quote, money and tasks for a saved order. */
function Progress({ chat, order, thread, onChange }: { chat: string; order: Order; thread: Thread; onChange: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [paid, setPaid] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(""); // the path being saved
  const { quote: q, tasks, advance } = thread;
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
      <section aria-label="Quote">
        {q && !editing && (
          <dl className="mb-3 space-y-1 font-normal">
            {q.lines.map((l, i) => <div key={i} className="flex justify-between gap-3"><dt className="[overflow-wrap:anywhere]">{l.quantity} × {l.name}</dt><dd className="shrink-0">{inr(l.price * l.quantity)}</dd></div>)}
            {q.discount > 0 && <div className="flex justify-between text-ink-3"><dt>Discount</dt><dd>{inr(-q.discount)}</dd></div>}
            {q.delivery > 0 && <div className="flex justify-between text-ink-3"><dt>Delivery</dt><dd>{inr(q.delivery)}</dd></div>}
            <div className="flex justify-between border-t border-line-2 pt-1.5 text-[16px] font-medium"><dt>{q.status === "accepted" ? "Agreed price" : q.status === "sent" ? "Quote sent" : "Quote, not sent"}</dt><dd>{inr(q.total)}</dd></div>
            <div className="flex justify-between text-ink-3"><dt>Your profit</dt><dd>{inr(q.total - q.cost)} ({(((q.total - q.cost) / q.total) * 100).toFixed(1)}%)</dd></div>
          </dl>
        )}
        {early && (editing
          ? <QuoteEditor chat={chat} order={order} quote={q} onCancel={() => setEditing(false)} onDone={async () => { await onChange(); setEditing(false); }} />
          : <button type="button" onClick={() => setEditing(true)} className={cx(btn.base, q ? btn.ghost : btn.primary, "h-10 w-full px-4 text-[14.5px]")}>{q ? "Change the quote" : "Make a quote"}</button>)}
      </section>
      {!early && !!order.total && (
        <form onSubmit={(e) => { e.preventDefault(); void run(`/api/orders/${order.id}`, { paid: Number(paid ?? order.paid) }); }}>
          <label className="block">Money received, ₹
            <span className="mt-1 flex gap-2"><input type="number" min={0} max={100_000_000} step={1} inputMode="numeric" value={paid ?? order.paid} onChange={(e) => setPaid(e.target.value)} className="h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 text-[16px] font-normal" /><button disabled={paid === null || !!saving} className={cx(btn.base, btn.ghost, "h-10 px-4 text-[14.5px] disabled:opacity-50")}>{saving.startsWith("/api/orders") ? <Working>Saving…</Working> : "Save"}</button></span>
          </label>
          <p className="mt-1.5 font-normal leading-snug text-ink-3">{order.paid >= order.total ? "Fully paid." : order.paid >= advance ? `${inr(order.total - order.paid)} still to come.` : `Advance needed: ${inr(advance)}.`} Enter it only after you see it in your account.</p>
        </form>
      )}
      {!early && tasks.length > 0 && (
        <section aria-label="Tasks">
          <ul className="space-y-0.5">
            {tasks.map((t) => <li key={t.id}><label className="flex min-h-10 items-center gap-3 font-normal">{saving === `/api/tasks/${t.id}` ? <Working><span className="sr-only">Saving…</span></Working> : <input type="checkbox" checked={t.done} disabled={!!saving} onChange={() => run(`/api/tasks/${t.id}`, { done: !t.done })} className="h-5 w-5 shrink-0 accent-ink" />}<span className={cx("flex-1 leading-snug", t.done && "text-ink-3 line-through")}>{t.title}</span><span className="shrink-0 text-ink-3">{dueDay(t.due)}</span></label></li>)}
          </ul>
        </section>
      )}
      {error && <p role="alert" className="font-normal text-bad">{error}</p>}
    </div>
  );
}
