"use client";

import { DndContext, DragOverlay, MouseSensor, pointerWithin, rectIntersection, TouchSensor, useDndContext, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection } from "@dnd-kit/core";
import { Clock, EllipsisVertical, Undo2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { Select } from "@/components/Pick";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, dueDay, usePoll } from "@/lib/client";
import { inr } from "@/lib/format";
import { isClosed, isSold, missing, SITE_ONLY, STAGE_LABEL, STAGES, summary, type OrderCard, type Stage } from "@/lib/orders";
import { act, Bar, Tag, type Tone } from "./bits";
import { Shell } from "./Shell";
import { useTr } from "./Frame";

const COLUMNS = STAGES.filter((s) => s !== "cancelled" && s !== "returned");
const sold = (o: OrderCard) => isSold(o.status);
const allowed = (o: OrderCard) => STAGES.filter((s) => o.external_id || !SITE_ONLY.includes(s));
const NEXT: Partial<Record<Stage, string>> = { quoted: "Mark quote sent", confirmed: "Mark confirmed", making: "Start making", ready: "Mark ready", shipped: "Mark shipped", out_for_delivery: "Send for delivery", delivered: "Mark delivered" };
/** The stage after this one, or none if the order is finished. */
const nextOf = (o: OrderCard) => (isClosed(o.status) ? undefined : allowed(o)[allowed(o).indexOf(o.status) + 1]);
/** How long the Undo button shows. A little less than UNDO_MS on the server. */
const UNDO_SHOWN = 5000;
// The stages at the top lie over the columns, so they win. Then the column under the pointer, or near an edge the one the card covers most.
const under: CollisionDetection = (a) => {
  const hit = pointerWithin(a), top = hit.filter((h) => String(h.id).startsWith("to:"));
  if (top.length || hit.some((h) => h.id === "stages")) return top;
  return hit.length ? hit : rectIntersection({ ...a, droppableContainers: a.droppableContainers.filter((d) => !/^(to:|stages$)/.test(String(d.id))) });
};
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
  // Phones show one stage at a time.
  const [tab, setTab] = useState<Stage>(() => COLUMNS.find((s) => initial.some((o) => o.status === s)) ?? "new");
  const [moved, setMoved] = useState<{ order: OrderCard; to: Stage; back?: boolean } | null>(null);
  useEffect(() => { if (!moved) return; const t = setTimeout(() => setMoved(null), UNDO_SHOWN); return () => clearTimeout(t); }, [moved]);
  // While a card is held or being saved, a refresh would pull it back to its old column.
  const busy = useRef(0);
  const load = useCallback(async () => {
    if (busy.current) return;
    try { const r = await api<{ orders: OrderCard[] }>("/api/orders"); if (!busy.current) setOrders(r.orders); setNotice(""); } catch (e) { setNotice((e as Error).message); }
  }, []);
  usePoll(load, 8000);

  /** `back` undoes the last move. */
  async function move(o: OrderCard, status: Stage, back = false) {
    if (o.status === status || saving.includes(o.id)) return;
    setMoved(null);
    busy.current++;
    setError(null);
    setSaving((x) => [...x, o.id]);
    const put = (s: Stage) => setOrders((all) => all.map((x) => (x.id === o.id ? { ...x, status: s } : x)));
    put(status);
    try { await api(`/api/orders/${o.id}`, "PATCH", back ? { undo: true } : { status, pause: true }); setMoved({ order: o, to: status, back }); } catch (e) { put(o.status); setError({ text: `${o.customer}, #${o.number}: ${tr((e as Error).message)}`, chat: o.conversation_id, number: o.number }); }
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
  const cancelled = shown.filter((o) => o.status === "cancelled" || o.status === "returned"), lifted = orders.find((o) => o.id === held), count = (s: Stage) => shown.filter((o) => o.status === s).length;
  const card = (o: OrderCard) => <Card key={o.id} o={o} today={today} saving={saving.includes(o.id)} onMove={(to) => move(o, to)} />;

  return (
    <Shell business={business} notice={notice} title={tr("Orders")} sub={tr("Every enquiry from first message to delivery. Drag a card to move it.")}>
      <main className="relative flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pt-4 md:px-6">
          <Select label={tr("Delivery date")} value={when} onChange={setWhen} className={filter} options={[{ value: "any", label: tr("Any date") }, { value: "week", label: tr("Due in 7 days") }, { value: "late", label: tr("Late") }]} />
          <Select label={tr("Payment")} value={money} onChange={setMoney} className={filter} options={[{ value: "all", label: tr("All payments") }, { value: "due", label: tr("Money due") }, { value: "paid", label: tr("Fully paid") }]} />
          <p className="ml-auto text-[13.5px] text-ink-3">{tr("Pipeline value")}{" "}<b className="font-semibold text-ink">{inr(value)}</b></p>
        </div>
        {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-bad-soft px-4 py-2.5 text-[14.5px] text-bad md:mx-6">{error.text} <Link href={`/inbox?c=${error.chat}&order=1&o=${error.number}`} className="font-medium underline underline-offset-4">{tr("Open the order")}</Link></p>}
        {!orders.length && <p className="px-4 pt-4 text-[15px] text-ink-2 md:px-6">{tr("No orders yet. Press New order to add one from a chat, or choose a mode in Rules & automation and Docket fills them in from new messages.")}</p>}
        <DndContext
          id="orders" sensors={sensors} collisionDetection={under}
          onDragStart={(e) => { busy.current++; setHeld(String(e.active.id)); }}
          onDragCancel={() => { busy.current--; setHeld(null); }}
          onDragEnd={(e) => { busy.current--; setHeld(null); const o = orders.find((x) => x.id === e.active.id), to = e.over && (String(e.over.id).replace(/^to:/, "") as Stage); if (o && to && allowed(o).includes(to)) void move(o, to); }}
        >
          <Stages columns={columns} count={count} tab={tab} onTab={setTab} lifted={lifted} />
          <div className="min-h-0 flex-1 overflow-auto px-4 py-4 md:px-6">
            <div className="flex min-h-full gap-3">
              {columns.map((s) => <Column key={s} stage={s} open={tab === s} from={lifted?.status} count={count(s)}>{shown.filter((o) => o.status === s).map(card)}</Column>)}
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
        <div role="status" className="pointer-events-none absolute inset-x-3 bottom-4 z-30 flex justify-center">
          {moved && <p className="pointer-events-auto flex min-h-12 max-w-full items-center gap-3 rounded-xl bg-ink py-1.5 pl-4 pr-2 text-[14.5px] text-white shadow-card">
            <span className={cx("min-w-0", moved.back && "pr-2")}>{tr(`Order #${moved.order.number} is now in: ${STAGE_LABEL[moved.to]}`)}</span>
            {!moved.back && <button type="button" onClick={() => void move({ ...moved.order, status: moved.to }, moved.order.status, true)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-3 font-semibold hover:bg-white/25 focus-visible:!outline-white"><Undo2 size={15} aria-hidden />{tr("Undo")}</button>}
          </p>}
        </div>
      </main>
    </Shell>
  );
}

/** On phones, a tab for each stage. On computers they appear while a card is held, so every stage is close by. A card can be dropped on them in both. */
function Stages({ columns, count, tab, onTab, lifted }: { columns: Stage[]; count: (s: Stage) => number; tab: Stage; onTab: (s: Stage) => void; lifted?: OrderCard }) {
  const tr = useTr(), { setNodeRef } = useDroppable({ id: "stages" }), { over } = useDndContext();
  // Written out here as well, because the held card can cover the name.
  const at = over && (String(over.id).replace("to:", "") as Stage);
  const ends = lifted ? allowed(lifted).filter((s) => s === "cancelled" || s === "returned") : [];
  const wide = lifted ? allowed(lifted).length : columns.length;
  return (
    <div ref={setNodeRef} className={cx("px-4 pt-3 md:absolute md:inset-x-0 md:top-0 md:z-20 md:border-b md:border-line md:bg-surface md:px-6 md:py-3 md:shadow-card", !lifted && "md:hidden")}>
      {lifted && <p className="mb-2 text-[13.5px] text-ink-2 max-md:hidden">{tr(`Drop order #${lifted.number} on a stage`)}{at && at !== lifted.status && <b className="font-semibold text-ink">: {tr(STAGE_LABEL[at])}</b>}</p>}
      <div role="group" aria-label={tr("Stages")} style={{ "--wide": wide } as React.CSSProperties} className={cx("grid gap-1.5 md:grid-cols-[repeat(var(--wide),minmax(0,1fr))]", columns.length > 6 && tr.lang === "en" ? "grid-cols-4" : "grid-cols-3")}>
        {[...columns, ...ends].map((s) => <StageTab key={s} stage={s} count={count(s)} on={tab === s} onTab={onTab} lifted={lifted} end={s === "cancelled" || s === "returned"} />)}
      </div>
    </div>
  );
}
function StageTab({ stage, count, on, onTab, lifted, end }: { stage: Stage; count: number; on: boolean; onTab: (s: Stage) => void; lifted?: OrderCard; /** Not a column, so only there while a card is held. */ end: boolean }) {
  const tr = useTr(), can = !lifted || allowed(lifted).includes(stage), here = lifted?.status === stage;
  const { setNodeRef, isOver } = useDroppable({ id: `to:${stage}`, disabled: !can });
  return (
    <button
      ref={setNodeRef} type="button" data-to={stage} aria-pressed={on} onClick={() => onTab(stage)}
      className={cx("min-h-[52px] min-w-0 rounded-xl border px-1 py-1.5 leading-tight transition-colors [overflow-wrap:anywhere] md:min-h-14 md:font-medium", tr.lang === "en" ? "text-[12px] md:text-[13px]" : "text-[11px] md:text-[11.5px]",
        lifted ? (isOver && !here ? "border-accent bg-accent-soft ring-2 ring-accent/60" : here ? "border-line bg-bg-2 text-ink-3" : cx("border-dashed border-ink/30 bg-surface", stage === "cancelled" && "text-bad")) : on ? "border-ink bg-ink text-white" : "border-transparent bg-bg-2 text-ink-2",
        !can && "opacity-40 md:hidden", end && "max-md:hidden")}
    >
      <b className="block text-[15px] font-semibold md:hidden">{count}</b>{tr(STAGE_LABEL[stage])}
    </button>
  );
}

function Column({ stage, open, from, count, children }: { stage: Stage; /** The one a phone shows. */ open: boolean; from?: Stage; count: number; children: React.ReactNode }) {
  const tr = useTr();
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section ref={setNodeRef} data-stage={stage} className={cx("flex w-[236px] shrink-0 flex-col max-md:w-full max-md:bg-transparent max-md:p-0", !open && "max-md:hidden", " rounded-2xl p-2.5 transition-colors xl:w-0 xl:min-w-[186px] xl:flex-1", isOver && from !== stage ? "bg-accent-soft ring-2 ring-accent/60" : "bg-bg-2")}>
      <h2 className="mb-2 flex items-center justify-between px-1 max-md:sr-only text-[13.5px] font-semibold text-ink-2">{tr(STAGE_LABEL[stage])}<span className="rounded-full bg-surface px-2 text-[12px] font-medium leading-5 text-ink-3">{count}</span></h2>
      {!count && <p className="py-8 text-center text-[14px] text-ink-3 md:hidden">{tr("No orders here")}</p>}
      <ul className="flex flex-1 flex-col gap-2">{children}</ul>
      {from && from !== stage && !count && <p className="pb-6 text-center text-[13px] text-ink-3 max-md:hidden">{tr("Drop here")}</p>}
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
  const next = nextOf(o), options = allowed(o).map((s) => ({ value: s, label: tr(STAGE_LABEL[s]) }));
  // A press on these must not pick the card up.
  const still = { onPointerDown: (e: React.SyntheticEvent) => e.stopPropagation(), onMouseDown: (e: React.SyntheticEvent) => e.stopPropagation(), onTouchStart: (e: React.SyntheticEvent) => e.stopPropagation(), onKeyDown: (e: React.SyntheticEvent) => e.stopPropagation() };
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: o.id, disabled: saving });
  return (
    <li ref={setNodeRef} {...listeners} data-order={o.number} className={cx("relative cursor-grab touch-manipulation select-none rounded-xl border bg-surface p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-shadow hover:shadow-[0_2px_8px_rgb(0_0_0/0.08)]", tagOf(o, today)?.tone === "bad" ? "border-bad/40" : "border-line", isDragging && "opacity-40", saving && "opacity-70")}>
      <Face o={o} today={today} saving={saving} href={`/inbox?c=${o.conversation_id}&o=${o.number}${o.external_id ? "&side=1" : ""}`} />
      <span className="absolute right-1.5 top-1.5 z-10 flex items-center">
        <ChannelBadge ch={o.external_id ? "website" : "whatsapp"} size={17} />
        {/* The same move without dragging, for keyboards and screen readers. Also the way to cancel. */}
        <span {...still} className="max-md:hidden">
          <Select right label={tr(`Move order ${o.number}`)} value={o.status} disabled={saving} onChange={onMove} options={options} className="grid h-8 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-2 hover:text-ink"><EllipsisVertical size={16} aria-hidden /></Select>
        </span>
      </span>
      {/* On phones, moving is a tap. */}
      <div {...still} className="relative z-10 mt-3 flex gap-2 md:hidden">
        {next && <button type="button" disabled={saving} onClick={() => onMove(next)} className={cx(act.base, act.dark, "min-w-0 flex-1 !whitespace-normal leading-tight")}>{tr(NEXT[next] ?? "")}</button>}
        <Select right label={tr(`Move order ${o.number}`)} value={o.status} disabled={saving} onChange={onMove} options={options} className={cx(act.base, act.line, !next && "flex-1")}>{tr("Move to…")}</Select>
      </div>
    </li>
  );
}
