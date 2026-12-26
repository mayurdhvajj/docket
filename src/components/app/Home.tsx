"use client";

import { AlertTriangle, Hand, Truck } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { cx } from "@/components/landing/styles";
import { LogoMark } from "@/components/Logo";
import { api, dueDay, usePoll } from "@/lib/client";
import { inr, plural } from "@/lib/format";
import { isMade, STAGE_LABEL, summary, type Overview } from "@/lib/orders";
import type { Mode } from "@/lib/desk";
import { when, type Lang } from "@/lib/tr";
import { act, Bar, panel, Spark, Tag } from "./bits";
import { CatchUp } from "./CatchUp";
import { ModePicker } from "./ModePicker";
import { Shell } from "./Shell";
import { useTr } from "./Frame";

const chat = (id: string) => `/inbox?c=${id}`;

/** Written by plain code from the same figures as the rest of the screen. */
function Briefing({ o }: { o: Overview }) {
  const tr = useTr();
  const names = o.risk.slice(0, 3).map((r) => r.customer), others = o.risk.length - names.length;
  return (
    <section aria-label={tr("Daily briefing")} className={cx(panel, "flex flex-wrap items-start gap-3 p-4 sm:flex-nowrap")}>
      <LogoMark size={26} className="shrink-0" />
      <p className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-ink-2">
        <b className="font-semibold text-ink">{tr("Daily briefing.")}</b>{" "}
        {o.risk.length > 0 && <>{tr(`${plural(o.risk.length, "order is", "orders are")} at risk of missing the delivery date: ${names.join(", ")}${others > 0 ? ` and ${others} more` : ""}.`)} </>}
        {o.open.count > 0 && <>{tr(`${plural(o.open.count, "quote")} worth ${inr(o.open.worth)} ${o.open.count === 1 ? "is" : "are"} waiting for an answer.`)} </>}
        {o.drafts > 0 ? tr(`I've written ${plural(o.drafts, "reply", "replies")} for you to check.`) : o.waiting > 0 ? tr(`${plural(o.waiting, "customer is", "customers are")} waiting for a reply.`) : !o.risk.length && !o.open.count ? tr("Nothing is late, and no one is waiting for you.") : tr("No one is waiting for a reply.")}
      </p>
      {(o.drafts > 0 || o.waiting > 0) && <Link href={o.drafts ? "/inbox?show=you" : "/inbox"} className={cx(act.base, act.line, "max-sm:w-full")}>{o.drafts ? tr(`Review ${plural(o.drafts, "draft")}`) : tr("Open inbox")}</Link>}
    </section>
  );
}

export function Home({ business, initial, now, mode: start, canAi }: { business: string; initial: Overview; now: { day: string; hour: number }; mode: Mode; canAi: boolean }) {
  const tr = useTr();
  const [o, setO] = useState(initial);
  const [mode, setMode] = useState(start);
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try { setO(await api<Overview>("/api/overview")); setNotice(""); } catch (e) { setNotice((e as Error).message); }
  }, []);
  usePoll(load, 15_000);

  async function tick(id: string) {
    setO((x) => ({ ...x, tasks: x.tasks.filter((t) => t.id !== id) }));
    try { await api(`/api/tasks/${id}`, "PATCH", { done: true }); } catch (e) { setNotice((e as Error).message); await load(); }
  }

  const change = o.newCustomers - o.newCustomersBefore;
  const cards = [
    { label: "New enquiries", value: String(o.newCustomers), note: `last 7 days, ${change === 0 ? "same as" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than`} before`, trend: o.enquiries, href: "/inbox" },
    { label: "Sent by Docket", value: `${o.replies.docket} / ${o.replies.all}`, note: o.replies.all ? `${Math.round((o.replies.docket / o.replies.all) * 100)}% of replies, last 7 days` : "no replies in 7 days", trend: o.replies.days, href: "/inbox" },
    { label: "Pending payments", value: inr(o.owed.amount), note: o.owed.customers ? plural(o.owed.customers, "customer") : "nothing to collect", trend: null, href: "/orders?money=due" },
    { label: "Est. gross profit", value: inr(o.profit.total), note: o.profit.margin === null ? "from accepted quotes, last 7 days" : `last 7 days, ${o.profit.margin.toFixed(1)}% margin`, trend: o.profit.days, href: "/quotes" },
  ];

  return (
    <Shell business={business} mode={mode} notice={notice} title={<>{tr(now.hour < 12 ? "Good morning" : now.hour < 17 ? "Good afternoon" : "Good evening")} <span aria-hidden className="max-sm:hidden">👋</span></>} sub={`${now.day}, ${tr(o.waiting ? `${plural(o.waiting, "customer")} waiting for a reply` : "no one is waiting for a reply")}`}>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6">
        <div className="mx-auto max-w-6xl space-y-4">
          <Briefing o={o} />
          {mode !== "off" && <CatchUp />}

          <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">
            {cards.map((c) => (
              <Link key={c.label} href={c.href} className={cx(panel, "min-w-0 p-4 transition-colors hover:border-ink/25")}>
                <span className="block text-[13.5px] font-medium text-ink-3">{tr(c.label)}</span>
                <span className="mt-1.5 flex items-end justify-between gap-2"><b className="font-display text-[24px] font-semibold tracking-[-0.03em] sm:text-[27px]">{c.value}</b>{c.trend && <Spark data={c.trend} />}</span>
                <span className="mt-1 block text-[13px] leading-snug text-ink-3">{tr(c.note)}</span>
              </Link>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
            <section className={cx(panel, "min-w-0 p-4")}>
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-[15.5px] font-semibold">{tr("Confirmed revenue")}</h2><p className="text-[13px] text-ink-3">{tr("Last 14 days, order prices")}</p></div>
                <p className="font-display text-[22px] font-semibold tracking-tight">{inr(o.days.reduce((a, d) => a + d.total, 0))}</p>
              </div>
              <Chart days={o.days} />
            </section>
            <section className={cx(panel, "min-w-0 p-4")}>
              <div className="flex items-center justify-between"><h2 className="text-[15.5px] font-semibold">{tr("Needs your attention")}</h2>{o.attention.length > 0 && <Tag tone="bad">{tr(`${o.attention.length} open`)}</Tag>}</div>
              {!o.attention.length && <p className="mt-3 text-[14.5px] text-ink-3">{tr("Nothing right now.")}</p>}
              <ul className="mt-1.5 divide-y divide-line-2">
                {o.attention.map((a) => (
                  <li key={a.id + a.what} className="flex items-center gap-3 py-2.5">
                    <span aria-hidden className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full", a.tone === "bad" ? "bg-bad-soft text-bad" : a.tone === "warn" ? "bg-warn-soft text-warn" : "bg-bg-2 text-ink-2")}>{a.tone === "neutral" ? <Hand size={15} /> : <AlertTriangle size={15} />}</span>
                    <span className="min-w-0 flex-1"><b className="block truncate text-[14.5px] font-semibold">{a.who}</b><span className="line-clamp-2 text-[13.5px] leading-snug text-ink-3">{tr(a.what)}</span></span>
                    <Link href={chat(a.chat)} aria-label={`${a.tone === "bad" ? "Review" : a.tone === "warn" ? "Check" : "Respond"}: ${a.who}`} className={cx(act.base, act.line, "!h-9 !px-3 !text-[13px]")}>{a.tone === "bad" ? tr("Review") : a.tone === "warn" ? tr("Check") : tr("Respond")}</Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {o.due.length > 0 && (
            <section className={cx(panel, "p-4")}>
              <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-[15.5px] font-semibold"><Truck size={17} aria-hidden className="text-ink-3" />{tr("Going out in the next 2 days")}</h2><span className="text-[13.5px] text-ink-3">{tr(plural(o.due.length, "order"))}</span></div>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {o.due.map((d) => {
                  const pct = isMade(d.status) ? 100 : d.tasks ? (d.tasks_done / d.tasks) * 100 : 0;
                  return (
                    <li key={d.id}>
                      <Link href={`${chat(d.conversation_id)}&o=${d.number}`} className="block rounded-xl border border-line-2 bg-bg p-3 transition-colors hover:border-ink/25">
                        <span className="flex items-center justify-between gap-2 text-[13px] text-ink-3"><span>#{d.number}, <span suppressHydrationWarning>{dueDay(d.due!, tr.lang)}</span></span><Tag tone={isMade(d.status) ? "ok" : d.status === "confirmed" ? "warn" : "neutral"}>{d.status === "confirmed" ? tr("Not started") : tr(STAGE_LABEL[d.status])}</Tag></span>
                        <b className="mt-1.5 block truncate text-[14.5px] font-semibold">{d.customer}</b>
                        <span className="block truncate text-[13.5px] text-ink-3">{tr(summary(d))}</span>
                        <span className="mt-2.5 block"><Bar pct={pct} tone={pct < 50 ? "warn" : "ok"} /></span>
                        {d.tasks > 0 && <span className="mt-1.5 block text-[12.5px] text-ink-3">{tr(`${d.tasks_done} of ${d.tasks} tasks done`)}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {o.tasks.length > 0 && (
            <section className={cx(panel, "p-4")}>
              <h2 className="text-[15.5px] font-semibold">{tr("To do by tomorrow")}</h2>
              <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                {o.tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 border-b border-line-2 py-2.5">
                    <input type="checkbox" aria-label={tr(`Done: ${t.title}, order ${t.number}`)} checked={false} onChange={() => tick(t.id)} className="h-5 w-5 shrink-0 accent-ink" />
                    <Link href={chat(t.chat)} className="min-w-0 flex-1"><span className="block text-[14.5px] leading-snug">{tr(t.title)}</span><span suppressHydrationWarning className="block truncate text-[13px] text-ink-3">{tr(`#${t.number} ${t.who}, by ${dueDay(t.due, tr.lang)}`)}</span></Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={cx(panel, "p-4")}>
            <h2 className="text-[15.5px] font-semibold">{mode === "off" ? tr("AI help is off") : tr("How much Docket does on its own")}</h2>
            <ModePicker mode={mode} canAi={canAi} onChange={(m) => { setMode(m); void load(); }} />
          </section>
        </div>
      </main>
    </Shell>
  );
}

const label = (d: string, lang: Lang) => when(new Date(d + "T00:00:00Z"), lang, { day: "numeric", month: "short", timeZone: "UTC" });

function Chart({ days }: { days: Overview["days"] }) {
  const tr = useTr();
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(...days.map((d) => d.total));
  // Round the top of the scale up to 1, 2, 3 or 5 times a power of ten.
  const power = 10 ** Math.floor(Math.log10(Math.max(most, 1000)));
  const top = [1, 2, 3, 5, 10].map((x) => x * power).find((x) => x >= most)!;
  const short = (n: number) => (n >= 100_000 ? `${+(n / 100_000).toFixed(1)}L` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(Math.round(n)));
  if (!most) return <p className="grid h-52 place-items-center px-6 text-center text-[14.5px] text-ink-3">{tr("Orders you confirm with a price show up here.")}</p>;
  const lines = top / power === 3 ? [3, 2, 1, 0].map((x) => x / 3) : [1, 0.5, 0];
  return (
    <div className="mt-5 pl-9" onMouseLeave={() => setAt(null)}>
      <div className="relative h-48">
        {lines.map((f) => <div key={f} className="absolute inset-x-0 border-t border-line-2" style={{ top: `${(1 - f) * 100}%` }}><span className="absolute -left-9 -translate-y-1/2 text-[12px] text-ink-3">{short(top * f)}</span></div>)}
        <ul className="absolute inset-0 flex items-end gap-[3px] sm:gap-1">
          {days.map((d, i) => (
            <li key={d.day} onMouseEnter={() => setAt(i)} className="relative flex h-full flex-1 items-end">
              <span className="sr-only">{label(d.day, tr.lang)}: {inr(d.total)}</span>
              <span aria-hidden className={cx("w-full rounded-t-[4px] transition-colors", at === null || at === i ? "bg-accent" : "bg-[#ffc7b0]")} style={{ height: `${(d.total / top) * 100}%` }} />
              {at === i && <span aria-hidden className={cx("pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-white shadow-card", i < 2 ? "left-0" : i > 11 ? "right-0" : "left-1/2 -translate-x-1/2")} style={{ bottom: `min(calc(${(d.total / top) * 100}% + 6px), calc(100% - 30px))` }}><span className="block text-white/70">{label(d.day, tr.lang)}</span><b className="font-semibold">{inr(d.total)}</b></span>}
            </li>
          ))}
        </ul>
      </div>
      <ul aria-hidden className="mt-2 flex text-[12px] text-ink-3">{days.map((d, i) => <li key={d.day} className="flex flex-1 justify-center whitespace-nowrap"><span className="w-0 text-center"><span className="inline-block -translate-x-1/2">{(days.length - 1 - i) % 3 === 0 ? label(d.day, tr.lang) : ""}</span></span></li>)}</ul>
    </div>
  );
}
