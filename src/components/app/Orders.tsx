"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, dueDay, usePoll } from "@/lib/client";
import { inr, plural } from "@/lib/format";
import { isClosed, missing, STAGE_LABEL, STAGES, summary, type OrderCard, type Stage } from "@/lib/orders";
import { Shell } from "./Shell";

const COLUMNS = STAGES.filter((s) => s !== "cancelled");

export function Orders({ business, initial, today }: { business: string; initial: OrderCard[]; /** yyyy-mm-dd in India */ today: string }) {
  const [orders, setOrders] = useState(initial);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setOrders((await api<{ orders: OrderCard[] }>("/api/orders")).orders); setNotice(""); } catch (e) { setNotice((e as Error).message); }
  }, []);
  usePoll(load, 8000);

  async function move(o: OrderCard, status: Stage) {
    setError("");
    try { await api(`/api/orders/${o.id}`, "PATCH", { status }); } catch (e) { setError(`${o.customer}, #${o.number}: ${(e as Error).message}`); }
    await load();
  }
  const value = orders.filter((o) => !isClosed(o.status)).reduce((a, o) => a + (o.total ?? 0), 0);

  return (
    <Shell business={business} notice={notice}>
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-5 md:px-6 md:pt-6">
          <h1 className="font-display text-[26px] font-medium tracking-[-0.02em]">Orders</h1>
          <p className="text-[14.5px] text-ink-2">{inr(value)} in open orders</p>
        </div>
        {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-bad-soft px-4 py-2.5 text-[14.5px] text-bad md:mx-6">{error}</p>}
        {!orders.length && <p className="px-4 pt-4 text-[15.5px] text-ink-2 md:px-6">No orders yet. Open a chat in your inbox to add one, or choose a mode in Shop and Docket fills them in from new messages.</p>}
        <div className="relative min-h-0 flex-1 overflow-auto px-4 py-4 md:px-6">
          <div className="flex flex-col gap-4 lg:grid lg:min-w-[1080px] lg:grid-cols-6 lg:gap-3">
            {COLUMNS.map((s) => {
              const own = orders.filter((o) => o.status === s);
              return (
                <section key={s} className={cx("rounded-2xl bg-bg-2 p-2.5", !own.length && "max-lg:hidden")}>
                  <h2 className="flex justify-between px-1.5 pb-2 pt-1 text-[14.5px] font-medium text-ink-2">{STAGE_LABEL[s]}<span className="text-ink-3">{own.length}<span className="sr-only"> {plural(own.length, "order").split(" ")[1]}</span></span></h2>
                  <ul className="flex flex-col gap-2">{own.map((o) => <Card key={o.id} o={o} today={today} onMove={(to) => move(o, to)} />)}</ul>
                </section>
              );
            })}
          </div>
          {orders.some((o) => o.status === "cancelled") && (
            <details className="mt-5">
              <summary className="cursor-pointer text-[14.5px] text-ink-2">Cancelled orders</summary>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{orders.filter((o) => o.status === "cancelled").map((o) => <Card key={o.id} o={o} today={today} onMove={(to) => move(o, to)} />)}</ul>
            </details>
          )}
        </div>
      </main>
    </Shell>
  );
}

function Card({ o, today, onMove }: { o: OrderCard; today: string; onMove: (to: Stage) => Promise<void> }) {
  const [moving, setMoving] = useState(false);
  const gaps = missing(o);
  const late = !isClosed(o.status) && !!o.due && o.due < today;
  return (
    <li className="rounded-xl border border-line bg-surface p-3">
      <div className="flex items-center justify-between text-[13px] text-ink-3">
        <span>{moving ? <Working>Moving…</Working> : `#${o.number}`}</span>
        <Link href={`/inbox?c=${o.conversation_id}`} aria-label={`Open the chat with ${o.customer}`} className="-m-2 p-2 hover:text-ink"><MessageCircle size={16} aria-hidden /></Link>
      </div>
      <p className="mt-0.5 text-[15px] font-medium leading-snug [overflow-wrap:anywhere]">{summary(o)}</p>
      <p className="truncate text-[14px] text-ink-2">{o.customer}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-[14px]">
        <b className="font-medium">{o.total ? inr(o.total) : <span className="font-normal text-ink-3">No price yet</span>}{!!o.total && o.paid > 0 && <span className="font-normal text-ink-3">{o.paid >= o.total ? ", paid" : `, ${inr(o.paid)} paid`}</span>}</b>
        {o.due && <span suppressHydrationWarning className={late ? "text-bad" : "text-ink-3"}>{late ? "Late, " : ""}{dueDay(o.due)}</span>}
      </div>
      {o.status === "new" && gaps.length > 0 && <p className="mt-2 rounded-lg bg-warn-soft px-2 py-1.5 text-[13px] leading-snug text-warn">Still to ask: {gaps.join(", ")}</p>}
      <select aria-label={`Stage of order ${o.number}`} value={o.status} disabled={moving} onChange={(e) => { setMoving(true); void onMove(e.target.value as Stage).finally(() => setMoving(false)); }} className="disabled:opacity-60 mt-2.5 h-10 w-full rounded-lg border border-line bg-bg px-2 text-[14.5px]">
        {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
      </select>
    </li>
  );
}
