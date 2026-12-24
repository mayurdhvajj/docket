"use client";

import { ChevronRight, Truck } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { cx } from "@/components/landing/styles";
import { api, dueDay, usePoll } from "@/lib/client";
import { inr, plural } from "@/lib/format";
import { STAGE_LABEL, summary, type Overview } from "@/lib/orders";
import type { Mode } from "@/lib/desk";
import { ModePicker } from "./ModePicker";
import { panel, Shell } from "./Shell";

const chat = (id: string) => `/inbox?c=${id}`;

export function Home({ business, initial, mode: start, canAi }: { business: string; initial: Overview; mode: Mode; canAi: boolean }) {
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
    { label: "New customers", value: String(o.newCustomers), note: `last 7 days, ${change === 0 ? "same as" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than`} the 7 before` },
    { label: "Waiting for your reply", value: String(o.waiting), note: o.waiting ? "the customer wrote last" : "you're all caught up" },
    { label: "Orders in progress", value: String(o.active), note: "confirmed, making or ready" },
    { label: "Confirmed this month", value: inr(o.monthTotal), note: o.quotes.sent ? `${o.quotes.accepted} of ${o.quotes.sent} quoted orders said yes in 30 days${o.quotes.margin === null ? "" : `, ${o.quotes.margin.toFixed(0)}% margin`}` : "order prices, not payments" },
  ];

  return (
    <Shell business={business} notice={notice}>
      <main className="min-h-0 flex-1 overflow-y-auto bg-bg-2/50 px-4 py-5 md:px-6 md:py-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display text-[26px] font-medium tracking-[-0.02em]">Home</h1>
          <p className="mt-1 text-[15.5px] text-ink-2">
            {o.waiting ? `${plural(o.waiting, "customer is", "customers are")} waiting for a reply` : "No one is waiting for a reply"}
            {o.due.length ? `, and ${plural(o.due.length, "order is", "orders are")} due in the next 2 days.` : ", and nothing is due in the next 2 days."}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {cards.map((c) => (
              <div key={c.label} className={cx(panel, "p-4")}>
                <p className="text-[14px] text-ink-2">{c.label}</p>
                <p className="mt-1.5 font-display text-[26px] font-medium tracking-[-0.03em]">{c.value}</p>
                <p className="mt-1 text-[13px] leading-snug text-ink-3">{c.note}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[7fr_5fr]">
            <section className={cx(panel, "min-w-0 p-4")}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-medium">Confirmed orders</h2>
                <p className="text-[14px] text-ink-3">{inr(o.days.reduce((a, d) => a + d.total, 0))} in 14 days</p>
              </div>
              <Chart days={o.days} />
            </section>
            <section className={cx(panel, "min-w-0 p-4")}>
              <h2 className="text-[16px] font-medium">Needs your attention</h2>
              {!o.attention.length && <p className="mt-3 text-[15px] text-ink-3">Nothing right now.</p>}
              <ul className="mt-1.5 divide-y divide-line-2">
                {o.attention.map((a) => (
                  <li key={a.id + a.what}>
                    <Link href={chat(a.chat)} className="flex items-center gap-3 py-3 hover:bg-bg-2/60">
                      <span aria-hidden className={cx("h-2 w-2 shrink-0 rounded-full", a.tone === "bad" ? "bg-bad" : a.tone === "warn" ? "bg-[#d98200]" : "bg-ink-3/50")} />
                      <span className="min-w-0 flex-1"><b className="block truncate text-[15px] font-medium">{a.who}</b><span className="block text-[14px] leading-snug text-ink-2">{a.what}</span></span>
                      <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-3" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {o.tasks.length > 0 && (
            <section className={cx(panel, "mt-4 p-4")}>
              <h2 className="text-[16px] font-medium">To do by tomorrow</h2>
              <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                {o.tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 border-b border-line-2 py-2.5">
                    <input type="checkbox" aria-label={`Done: ${t.title}, order ${t.number}`} checked={false} onChange={() => tick(t.id)} className="h-5 w-5 shrink-0 accent-ink" />
                    <Link href={chat(t.chat)} className="min-w-0 flex-1"><span className="block text-[15px] leading-snug">{t.title}</span><span suppressHydrationWarning className="block truncate text-[13.5px] text-ink-3">#{t.number} {t.who}, by {dueDay(t.due)}</span></Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {o.due.length > 0 && (
            <section className={cx(panel, "mt-4 p-4")}>
              <h2 className="flex items-center gap-2 text-[16px] font-medium"><Truck size={17} aria-hidden className="text-ink-3" />Due in the next 2 days</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {o.due.map((d) => (
                  <li key={d.id}>
                    <Link href={chat(d.conversation_id)} className="block rounded-xl border border-line-2 bg-bg p-3 hover:border-ink/25">
                      <span className="flex justify-between gap-2 text-[13px] text-ink-3"><span>#{d.number}, {STAGE_LABEL[d.status].toLowerCase()}</span><span suppressHydrationWarning>{dueDay(d.due!)}</span></span>
                      <b className="mt-1 block truncate text-[15px] font-medium">{d.customer}</b>
                      <span className="block truncate text-[14px] text-ink-2">{summary(d)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={cx(panel, "mt-4 p-4")}>
            <h2 className="text-[16px] font-medium">{mode === "off" ? "AI help is off" : "How much Docket does on its own"}</h2>
            <ModePicker mode={mode} canAi={canAi} onChange={(m) => { setMode(m); void load(); }} />
          </section>
        </div>
      </main>
    </Shell>
  );
}

const label = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function Chart({ days }: { days: Overview["days"] }) {
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(...days.map((d) => d.total));
  // Round the top of the scale up to 1, 2 or 5 times a power of ten.
  const power = 10 ** Math.floor(Math.log10(Math.max(most, 1000)));
  const top = [1, 2, 5, 10].map((x) => x * power).find((x) => x >= most)!;
  const short = (n: number) => (n >= 100_000 ? `${n / 100_000}L` : n >= 1000 ? `${n / 1000}k` : String(n));
  if (!most) return <p className="grid h-44 place-items-center px-6 text-center text-[15px] text-ink-3">Orders you confirm with a price show up here.</p>;
  return (
    <div className="relative mt-4 pl-9" onMouseLeave={() => setAt(null)}>
      <div className="relative h-40">
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-line-2" style={{ top: `${(1 - f) * 100}%` }}><span className="absolute -left-9 -translate-y-1/2 text-[12px] text-ink-3">{short(top * f)}</span></div>
        ))}
        <ul className="absolute inset-0 flex items-end gap-[3px] sm:gap-1.5">
          {days.map((d, i) => (
            <li key={d.day} onMouseEnter={() => setAt(i)} className="flex h-full flex-1 items-end">
              <span className="sr-only">{label(d.day)}: {inr(d.total)}</span>
              <span aria-hidden className={cx("w-full rounded-t-[4px]", at === null || at === i ? "bg-accent" : "bg-[#ffc7b0]")} style={{ height: `${(d.total / top) * 100}%` }} />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-ink-3"><span>{label(days[0].day)}</span><span>{at === null ? "" : `${label(days[at].day)}: ${inr(days[at].total)}`}</span><span>Today</span></div>
    </div>
  );
}
