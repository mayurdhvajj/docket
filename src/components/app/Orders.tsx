"use client";

import { DndContext, DragOverlay, MouseSensor, pointerWithin, rectIntersection, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection } from "@dnd-kit/core";
import { Clock, EllipsisVertical } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, dueDay, usePoll } from "@/lib/client";
import { inr } from "@/lib/format";
import { isClosed, isSold, missing, SITE_ONLY, STAGE_LABEL, STAGES, summary, type OrderCard, type Stage } from "@/lib/orders";
import { Bar, Tag, type Tone } from "./bits";
import { Shell } from "./Shell";
import { useTr } from "./Frame";

const COLUMNS = STAGES.filter((s) => s !== "cancelled" && s !== "returned");
const sold = (o: OrderCard) => isSold(o.status);
// The column under the pointer wins. Near an edge, the one the card covers most.
const under: CollisionDetection = (a) => { const hit = pointerWithin(a); return hit.length ? hit : rectIntersection(a); };
const filter = "h-9 rounded-lg border border-line bg-surface px-2.5 text-[13.5px] font-medium hover:border-ink/30";

export function Orders({ business, initial, today }: { business: string; initial: OrderCard[]; /** yyyy-mm-dd in India */ today: string }) {
  const tr = useTr();
  const [orders, setOrders] = useState(initial);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<{ text: string; chat: string; number: number } | null>(null);
  const [saving, setSaving] = useState<string[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const [when, setWhen] = useState<"any" | "week" | "late">("any");
  const [money, setMoney] = useState<"all" | "due" | "paid">(useSearchParams().get("money") === "due" ? "due" : "all");
  // While a card is held or being saved, a refresh would pull it back to its old column.
  const busy = useRef(0);
  const load = useCallback(async () => {
    if (busy.current) return;
    try { const r = await api<{ orders: OrderCard[] }>("/api/orders"); if (!busy.current) setOrders(r.orders); setNotice(""); } catch (e) { setNotice((e as Error).message); }
  }, []);
  usePoll(load, 8000);

  async function move(o: OrderCard, status: Stage) {
    if (o.status === status || saving.includes(o.id)) return;
    busy.current++;
    setError(null);
    setSaving((x) => [...x, o.id]);
    const put = (s: Stage) => setOrders((all) => all.map((x) => (x.id === o.id ? { ...x, status: s } : x)));
    put(status);
    try { await api(`/api/orders/${o.id}`, "PATCH", { status }); } catch (e) { put(o.status); setError({ text: `${o.customer}, #${o.number}: ${tr((e as Error).message)}`, chat: o.conversation_id, number: o.number }); }
    setSaving((x) => x.filter((id) => id !== o.id));
    busy.current--;
    await load();
  }

  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const week = new Date(Date.parse(today) + 7 * 86_400_000).toISOString().slice(0, 10);
  const shown = orders.filter((o) =>
    (when === "any" || (!!o.due && !isClosed(o.status) && (when === "late" ? o.due < today : o.due <= week))) &&
    (money === "all" || (sold(o) && !!o.total && (money === "paid") === (o.paid >= o.total))));
  const value = shown.filter((o) => !isClosed(o.status)).reduce((a, o) => a + (o.total ?? 0), 0);
  const columns = orders.some((o) => o.external_id) ? COLUMNS : COLUMNS.filter((s) => !SITE_ONLY.includes(s));
  const cancelled = shown.filter((o) => o.status === "cancelled" || o.status === "returned"), lifted = orders.find((o) => o.id === held);
  const card = (o: OrderCard) => <Card key={o.id} o={o} today={today} saving={saving.includes(o.id)} onMove={(to) => move(o, to)} />;

  return (
    <Shell business={business} notice={notice} title={tr("Orders")} sub={tr("Every enquiry from first message to delivery. Drag a card to move it.")}>
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pt-4 md:px-6">
          <select aria-label={tr("Delivery date")} value={when} onChange={(e) => setWhen(e.target.value as typeof when)} className={filter}><option value="any">{tr("Any date")}</option><option value="week">{tr("Due in 7 days")}</option><option value="late">{tr("Late")}</option></select>
          <select aria-label={tr("Payment")} value={money} onChange={(e) => setMoney(e.target.value as typeof money)} className={filter}><option value="all">{tr("All payments")}</option><option value="due">{tr("Money due")}</option><option value="paid">{tr("Fully paid")}</option></select>
          <p className="ml-auto text-[13.5px] text-ink-3">{tr("Pipeline value")}{" "}<b className="font-semibold text-ink">{inr(value)}</b></p>
        </div>
        {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-bad-soft px-4 py-2.5 text-[14.5px] text-bad md:mx-6">{error.text} <Link href={`/inbox?c=${error.chat}&order=1&o=${error.number}`} className="font-medium underline underline-offset-4">{tr("Open the order")}</Link></p>}
        {!orders.length && <p className="px-4 pt-4 text-[15px] text-ink-2 md:px-6">{tr("No orders yet. Press New order to add one from a chat, or choose a mode in Rules & automation and Docket fills them in from new messages.")}</p>}
        <DndContext
          id="orders" sensors={sensors} collisionDetection={under}
          onDragStart={(e) => { busy.current++; setHeld(String(e.active.id)); }}
          onDragCancel={() => { busy.current--; setHeld(null); }}
          onDragEnd={(e) => { busy.current--; setHeld(null); const o = orders.find((x) => x.id === e.active.id); if (o && e.over) void move(o, e.over.id as Stage); }}
        >
          <div className="min-h-0 flex-1 overflow-auto px-4 py-4 md:px-6">
            <div className="flex min-h-full gap-3">
              {columns.map((s) => <Column key={s} stage={s} from={lifted?.status} count={shown.filter((o) => o.status === s).length}>{shown.filter((o) => o.status === s).map(card)}</Column>)}
            </div>
            {cancelled.length > 0 && (
              <details className="mt-5">
                <summary className="text-[14.5px] text-ink-2">{tr(`Cancelled orders (${cancelled.length})`)}</summary>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{cancelled.map(card)}</ul>
              </details>
            )}
          </div>
          <DragOverlay dropAnimation={null}>{lifted && <div className="rotate-2 cursor-grabbing rounded-xl border border-ink/20 bg-surface p-3 shadow-card"><Face o={lifted} today={today} /></div>}</DragOverlay>
        </DndContext>
      </main>
    </Shell>
  );
}

function Column({ stage, from, count, children }: { stage: Stage; from?: Stage; count: number; children: React.ReactNode }) {
  const tr = useTr();
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section ref={setNodeRef} data-stage={stage} className={cx("flex w-[236px] shrink-0 flex-col rounded-2xl p-2.5 transition-colors xl:w-0 xl:min-w-[186px] xl:flex-1", isOver && from !== stage ? "bg-accent-soft ring-2 ring-accent/60" : "bg-bg-2")}>
      <h2 className="mb-2 flex items-center justify-between px-1 text-[13.5px] font-semibold text-ink-2">{tr(STAGE_LABEL[stage])}<span className="rounded-full bg-surface px-2 text-[12px] font-medium leading-5 text-ink-3">{count}</span></h2>
      <ul className="flex flex-1 flex-col gap-2">{children}</ul>
      {from && from !== stage && !count && <p className="pb-6 text-center text-[13px] text-ink-3">{tr("Drop here")}</p>}
    </section>
  );
}

const tagOf = (o: OrderCard, today: string): { tone: Tone; text: string } | null => {
  const gaps = missing(o);
  if (o.status === "returned") return { tone: "neutral", text: "Returned" };
  if (!isClosed(o.status) && o.due && o.due < today) return { tone: "bad", text: "Late" };
  if (o.status === "new" && gaps.length) return { tone: "warn", text: `Needs ${gaps[0]}${gaps.length > 1 ? ` +${gaps.length - 1}` : ""}` };
  if (o.status === "new" && !o.total) return { tone: "neutral", text: "Ready to quote" };
  if (sold(o) && o.total) return o.paid >= o.total ? { tone: "ok", text: "Paid" } : o.paid > 0 ? { tone: "ok", text: `${Math.floor((o.paid / o.total) * 100)}% paid` } : { tone: "neutral", text: "Not paid" };
  return null;
};

function Face({ o, today, saving, href }: { o: OrderCard; today: string; saving?: boolean; href?: string }) {
  const tr = useTr();
  const tag = tagOf(o, today), title = tr(summary(o));
  return (
    <>
      <div className="flex h-5 items-center text-[12.5px] text-ink-3">{saving ? <Working>{tr("Saving…")}</Working> : `#${o.number}`}</div>
      <p className="mt-1 text-[14.5px] font-semibold leading-snug [overflow-wrap:anywhere]">{href ? <Link href={href} draggable={false} className="after:absolute after:inset-0 after:rounded-xl">{title}</Link> : title}</p>
      <p className="mt-0.5 truncate text-[13px] text-ink-3">{o.customer}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2 text-[13.5px]">
        {o.total ? <b className="font-semibold">{inr(o.total)}</b> : <span className="text-ink-3">{tr("No price yet")}</span>}
        {o.due && <span suppressHydrationWarning className="flex items-center gap-1 text-[13px] text-ink-3"><Clock size={13} aria-hidden />{dueDay(o.due, tr.lang)}</span>}
      </div>
      {sold(o) && o.tasks > 0 && !isClosed(o.status) && <div className="mt-2.5" title={tr(`${o.tasks_done} of ${o.tasks} tasks done`)}><Bar pct={(o.tasks_done / o.tasks) * 100} /><span className="sr-only">{tr(`${o.tasks_done} of ${o.tasks} tasks done`)}</span></div>}
      {tag && <div className="mt-2.5"><Tag tone={tag.tone}>{tr(tag.text)}</Tag></div>}
    </>
  );
}

function Card({ o, today, saving, onMove }: { o: OrderCard; today: string; saving: boolean; onMove: (to: Stage) => void }) {
  const tr = useTr();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: o.id, disabled: saving });
  return (
    <li ref={setNodeRef} {...listeners} data-order={o.number} className={cx("relative cursor-grab touch-manipulation select-none rounded-xl border bg-surface p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-shadow hover:shadow-[0_2px_8px_rgb(0_0_0/0.08)]", tagOf(o, today)?.tone === "bad" ? "border-bad/40" : "border-line", isDragging && "opacity-40", saving && "opacity-70")}>
      <Face o={o} today={today} saving={saving} href={`/inbox?c=${o.conversation_id}&o=${o.number}${o.external_id ? "&side=1" : ""}`} />
      <span className="absolute right-1.5 top-1.5 z-10 flex items-center">
        <ChannelBadge ch={o.external_id ? "website" : "whatsapp"} size={17} />
        {/* The same move without dragging, for keyboards and screen readers. Also the way to cancel. */}
        <span className="relative grid h-8 w-7 place-items-center rounded-md text-ink-3 focus-within:outline-2 hover:text-ink"><EllipsisVertical size={16} aria-hidden /><select aria-label={tr(`Move order ${o.number}`)} value={o.status} disabled={saving} onChange={(e) => onMove(e.target.value as Stage)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="absolute inset-0 w-full opacity-0">{STAGES.filter((s) => o.external_id || !SITE_ONLY.includes(s)).map((s) => <option key={s} value={s}>{tr(STAGE_LABEL[s])}</option>)}</select></span>
      </span>
    </li>
  );
}
