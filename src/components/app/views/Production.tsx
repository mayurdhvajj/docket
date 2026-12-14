"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Camera, CheckCircle2, Circle, CircleDot, ClipboardCheck, Gift, IndianRupee, Package, Printer, ShoppingCart, Truck } from "lucide-react";
import { useStore, base } from "@/lib/store";
import { setTask } from "@/lib/actions";
import { capacityFor, orderRisk, TRANSIT_DAYS } from "@/lib/engine/production";
import { lateSuppliersFor } from "@/lib/engine/ops-helpers";
import { TODAY, addDays, daysBetween, fmtDate, relDays } from "@/lib/dates";
import { cx } from "@/lib/format";
import type { Order, Task } from "@/lib/types";
import { Page } from "../Shell";
import { Empty, PageHeader, Panel, PanelHead, Progress, Segmented, Tag, toast } from "../ui";

const KIND_ICON: Record<Task["kind"], typeof Gift> = { payment: IndianRupee, collect: Camera, purchase: ShoppingCart, produce: Printer, pack: Gift, qc: ClipboardCheck, ship: Truck, other: Package };
const NEXT: Record<Task["status"], Task["status"]> = { todo: "doing", doing: "done", done: "todo" };

type View = "orders" | "today" | "all";

export function ProductionView() {
  const s = useStore();
  const params = useSearchParams();
  const focus = params.get("o");
  const [view, setView] = useState<View>("orders");
  const [day, setDay] = useState<string | null>(null);

  const active = useMemo(
    () =>
      s.orders
        .filter((o) => !["delivered", "cancelled", "dispatched"].includes(o.status))
        .map((o) => ({ o, r: orderRisk(o), c: s.customers.find((x) => x.id === o.customerId)!, late: lateSuppliersFor(s, o) }))
        .sort((a, b) => (a.o.id === focus ? -1 : b.o.id === focus ? 1 : a.r.shipDate.localeCompare(b.r.shipDate))),
    [s, focus],
  );

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(TODAY, i)), []);
  const allTasks = useMemo(
    () => active.flatMap(({ o, c }) => o.tasks.map((t) => ({ t, o, c }))).sort((a, b) => a.t.due.localeCompare(b.t.due)),
    [active],
  );
  const overdue = allTasks.filter(({ t }) => t.status !== "done" && t.due < TODAY);
  const risks = active.filter((x) => x.r.level !== "ok" || x.late.length);

  const listTasks = allTasks.filter(({ t }) => (view === "today" ? t.status !== "done" && t.due <= TODAY : true)).filter(({ t }) => (day ? t.due === day : true));

  return (
    <Page>
      <PageHeader
        title="Production"
        sub={<>Every checklist is planned backwards from the delivery date: deliver-by − {TRANSIT_DAYS} days in transit = ship date, then packing, printing and purchasing before that.</>}
        actions={
          <Segmented<View>
            value={view}
            onChange={(v) => { setView(v); setDay(null); }}
            options={[
              { value: "orders", label: "By order" },
              { value: "today", label: <>Today <span className="text-ink-3">{allTasks.filter(({ t }) => t.status !== "done" && t.due <= TODAY).length}</span></> },
              { value: "all", label: "All tasks" },
            ]}
          />
        }
      />

      {/* 14-day strip */}
      <Panel className="p-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {days.map((d) => {
            const due = allTasks.filter(({ t }) => t.due === d && t.status !== "done");
            const ships = active.filter(({ r }) => r.shipDate === d);
            const cap = capacityFor(addDays(d, TRANSIT_DAYS), s.orders);
            const isToday = d === TODAY;
            const sel = day === d;
            const overdueHere = isToday ? overdue.length : 0;
            return (
              <button
                key={d}
                onClick={() => { setDay(sel ? null : d); setView((v) => (v === "orders" ? "all" : v)); }}
                className={cx("flex min-w-[86px] flex-1 flex-col rounded-xl border px-2.5 py-2 text-left transition", sel ? "border-ink bg-ink text-white" : isToday ? "border-accent/40 bg-accent-soft/50" : "border-line bg-surface hover:bg-bg")}
                title={`${due.length} tasks due · ${ships.length} shipping · capacity ${cap.booked}/${cap.perDay}`}
              >
                <span className={cx("text-[10.5px] font-semibold uppercase", sel ? "text-white/70" : "text-ink-3")}>{isToday ? "Today" : fmtDate(d, { dow: true }).split(",")[0]}</span>
                <span className="text-[15px] font-semibold">{fmtDate(d)}</span>
                <span className={cx("mt-1 text-[11px]", sel ? "text-white/80" : "text-ink-2")}>{due.length} task{due.length === 1 ? "" : "s"}</span>
                {overdueHere > 0 && <span className={cx("text-[11px] font-semibold", sel ? "text-white" : "text-bad")}>+{overdueHere} overdue</span>}
                {ships.length > 0 && <span className={cx("mt-0.5 flex items-center gap-1 text-[11px] font-semibold", sel ? "text-white" : "text-accent-ink")}><Truck size={11} /> {ships.length} ship</span>}
                <span className={cx("mt-1.5 h-1 overflow-hidden rounded-full", sel ? "bg-white/20" : "bg-line-2")}>
                  <span className={cx("block h-full rounded-full", cap.free === 0 ? "bg-bad" : sel ? "bg-white" : "bg-ink-3")} style={{ width: `${(cap.booked / cap.perDay) * 100}%` }} />
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-[11px] text-ink-3">Bar = dispatch capacity used that day (about {capacityFor(TODAY, []).perDay} orders/day). Click a day to see its tasks.</p>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {view === "orders" && !day ? (
            <div className="grid gap-3 md:grid-cols-2">
              {active.map(({ o, r, c, late }) => <OrderChecklist key={o.id} o={o} r={r} customer={c.name} late={late.map((x) => x.name)} highlight={o.id === focus} />)}
              {!active.length && <Empty title="Nothing in production" sub="Confirmed orders show up here with an auto-generated checklist." />}
            </div>
          ) : (
            <Panel>
              <PanelHead title={day ? `Tasks due ${fmtDate(day, { dow: true })}` : view === "today" ? "Due today & overdue" : "All tasks"} sub={`${listTasks.length} tasks`} right={day && <button className="text-[12px] font-semibold text-accent-ink" onClick={() => setDay(null)}>Clear day</button>} />
              <ul className="mt-2 divide-y divide-line-2">
                {listTasks.map(({ t, o, c }) => (
                  <TaskRow key={t.id} t={t} orderId={o.id} sub={`${o.id} · ${c.name}`} />
                ))}
                {!listTasks.length && <li className="flex items-center gap-2 px-4 py-6 text-[13px] text-ok"><CheckCircle2 size={16} /> Nothing due.</li>}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="space-y-4">
          <Panel>
            <PanelHead title="Risks" sub="Orders that may miss their date" right={<Tag tone={risks.some((x) => x.r.level === "risk") ? "bad" : "neutral"}>{risks.length}</Tag>} />
            <ul className="mt-2 divide-y divide-line-2">
              {risks.map(({ o, r, c, late }) => (
                <li key={o.id} className="px-4 py-3 text-[12.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`${base()}/orders?o=${encodeURIComponent(o.id)}`} className="font-semibold hover:underline">{o.id} · {c.name}</Link>
                    <Tag tone={r.level === "risk" ? "bad" : "warn"}>{r.level === "risk" ? "At risk" : "Watch"}</Tag>
                  </div>
                  <ul className="mt-1 space-y-0.5 text-[11.5px] text-ink-2">
                    {r.reasons.map((x) => <li key={x} className="flex gap-1.5"><AlertTriangle size={11} className="mt-0.5 shrink-0 text-bad" />{x}</li>)}
                    {r.dueToday.length > 0 && <li className="flex gap-1.5"><CircleDot size={11} className="mt-0.5 shrink-0 text-warn" />{r.dueToday.length} task(s) due today</li>}
                    {late.map((sup) => <li key={sup.id} className="flex gap-1.5"><Truck size={11} className="mt-0.5 shrink-0 text-warn" />{sup.name} is on time only {Math.round(sup.onTimeRate * 100)}%. Order a day early.</li>)}
                  </ul>
                </li>
              ))}
              {!risks.length && <li className="px-4 py-5 text-[12.5px] text-ok">Every order is on track.</li>}
            </ul>
          </Panel>
          <Panel className="p-4 text-[12px] text-ink-2">
            <p className="font-semibold text-ink">How the plan is built</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Ship date = delivery date − {TRANSIT_DAYS} days courier time.</li>
              <li>Packing, wrapping and QC the day before shipping.</li>
              <li>Each product is bought or printed its supplier&apos;s lead time before that.</li>
              <li>Photos are needed before printing starts; the advance before anything is bought ({s.rules.prepDays}-day prep rule).</li>
            </ol>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}

function OrderChecklist({ o, r, customer, late, highlight }: { o: Order; r: ReturnType<typeof orderRisk>; customer: string; late: string[]; highlight: boolean }) {
  const tone = r.level === "risk" ? "bad" : r.level === "watch" ? "warn" : "ok";
  return (
    <Panel className={cx("flex flex-col", highlight && "ring-2 ring-accent")}>
      <div className="px-4 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`${base()}/orders?o=${encodeURIComponent(o.id)}`} className="text-[13.5px] font-semibold hover:underline"><span className="font-mono">{o.id}</span> · {customer}</Link>
            <p className="truncate text-[11.5px] text-ink-3">{o.title}</p>
          </div>
          <Tag tone={tone}>{r.level === "risk" ? "At risk" : r.level === "watch" ? "Watch" : "On track"}</Tag>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
          <div><p className="text-ink-3">Ship by</p><p className="font-semibold">{fmtDate(r.shipDate)}</p></div>
          <div><p className="text-ink-3">Deliver by</p><p className="font-semibold">{fmtDate(o.deliverBy)}</p></div>
          <div><p className="text-ink-3">Slack</p><p className={cx("font-semibold", r.slackDays < 1 && "text-bad")}>{r.slackDays < 0 ? `${-r.slackDays}d late` : `${r.slackDays} day${r.slackDays === 1 ? "" : "s"}`}</p></div>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Progress value={r.progress} tone={tone} className="flex-1" />
          <span className="text-[11px] font-semibold tabular-nums">{r.progress}%</span>
        </div>
        {late.length > 0 && <p className="mt-2 rounded-lg bg-warn-soft px-2 py-1 text-[11px] text-warn">Supplier risk: {late.join(", ")} often deliver late</p>}
      </div>
      <ul className="mt-2 flex-1 divide-y divide-line-2 border-t border-line-2">
        {o.tasks.map((t) => <TaskRow key={t.id} t={t} orderId={o.id} compact />)}
      </ul>
    </Panel>
  );
}

function TaskRow({ t, orderId, sub, compact }: { t: Task; orderId: string; sub?: string; compact?: boolean }) {
  const Icon = KIND_ICON[t.kind];
  const overdue = t.status !== "done" && t.due < TODAY;
  const today = t.status !== "done" && t.due === TODAY;
  const StatusIcon = t.status === "done" ? CheckCircle2 : t.status === "doing" ? CircleDot : Circle;
  return (
    <li className={cx("flex items-center gap-2.5", compact ? "px-4 py-2" : "px-4 py-2.5")}>
      <button
        onClick={() => { setTask(orderId, t.id, NEXT[t.status]); if (NEXT[t.status] === "done") toast(`Done: ${t.title}`, "ok"); }}
        aria-label={`Mark ${t.title} as ${NEXT[t.status]}`}
        title={`Click to mark ${NEXT[t.status]}`}
        className={cx("shrink-0 transition hover:scale-110", t.status === "done" ? "text-ok" : t.status === "doing" ? "text-accent" : "text-ink-3")}
      >
        <StatusIcon size={17} />
      </button>
      <Icon size={13} className="shrink-0 text-ink-3" />
      <div className="min-w-0 flex-1">
        <p className={cx("truncate text-[12.5px]", t.status === "done" && "text-ink-3 line-through")}>{t.title}</p>
        {sub && <p className="text-[11px] text-ink-3">{sub}</p>}
      </div>
      <span className={cx("shrink-0 text-[11px] font-medium", overdue ? "font-semibold text-bad" : today ? "font-semibold text-warn" : "text-ink-3")}>
        {t.status === "done" ? fmtDate(t.due) : overdue ? `${daysBetween(t.due, TODAY)}d overdue` : today ? "today" : relDays(t.due)}
      </span>
    </li>
  );
}
