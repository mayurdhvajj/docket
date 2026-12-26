"use client";

import { useMemo, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { inr } from "@/lib/format";
import { SectionHead } from "./ui";
import { cx, section, wrap } from "./styles";
import { rich } from "@/lib/rich";
import { useTr } from "@/components/app/Frame";

const HERO_ITEMS = [
  { n: "Printed T-shirt", c: 350 },
  { n: "Engraved notebook", c: 250 },
  { n: "Custom mug", c: 200 },
  { n: "Canvas tote bag", c: 180 },
  { n: "Branded water bottle", c: 120 },
  { n: "Printed cap", c: 100 },
  { n: "Cookie box", c: 100 },
  { n: "Sticker sheet", c: 80 },
  { n: "Keychain", c: 100 },
];
const FILLER = 45; // cheapest small item
const BOX = 250, WRAP_EACH = 10, SHIP = 250, LABOUR = 150;

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; fmt: (n: number) => string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-[13.5px]">
        <span className="font-medium text-ink-2">{label}</span>
        <span className="font-display text-[20px] font-medium tracking-tight">{fmt(value)}</span>
      </span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full accent-accent [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:shadow-[0_1px_6px_rgb(0_0_0/0.3)]"
        style={{ background: `linear-gradient(90deg, var(--color-accent) ${pct}%, var(--color-line) ${pct}%)` }}
      />
    </label>
  );
}

export function QuoteEngine({ page }: { page?: boolean }) {
  const tr = useTr();
  const [budget, setBudget] = useState(5000);
  const [count, setCount] = useState(28);
  const [floor, setFloor] = useState(25);

  const q = useMemo(() => {
    const overhead = BOX + WRAP_EACH * count + SHIP + LABOUR;
    const allowed = budget * (1 - floor / 100) - overhead; // max spend on items
    const picked: typeof HERO_ITEMS = [];
    let spent = 0;
    for (const it of HERO_ITEMS) {
      const slotsLeft = count - picked.length - 1;
      if (slotsLeft < 0) break;
      if (spent + it.c + slotsLeft * FILLER <= allowed) { picked.push(it); spent += it.c; }
    }
    const fillers = Math.max(0, count - picked.length);
    // upgrade fillers if room
    const per = fillers ? Math.min(90, Math.max(FILLER, Math.floor((allowed - spent) / fillers))) : 0;
    const fillerCost = fillers * per;
    const cost = spent + fillerCost + overhead;
    const ok = cost <= budget * (1 - floor / 100) + 0.5;
    const minBudget = Math.ceil(((overhead + count * FILLER) / (1 - floor / 100)) / 100) * 100;
    return { picked, fillers, per, fillerCost, overhead, cost, profit: budget - cost, margin: ((budget - cost) / budget) * 100, ok, minBudget };
  }, [budget, count, floor]);

  return (
    <section id="quote-engine" className={cx(section, "bg-bg-2")}>
      <div className={wrap}>
        <SectionHead
          title={tr("See your profit before you send a price.")}
          lede={tr("Change the budget, the number of items or your minimum profit. Docket won't send a price that earns you less than the minimum you set.")}
          page={page}
        />
        <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <div className="flex flex-col gap-7 rounded-2xl bg-surface p-5 sm:p-7">
            <div className="rounded-xl bg-bg-2 p-4 text-[13.5px] leading-relaxed text-ink-2">
              <span className="mb-1 block text-[12px] text-ink-3">{tr("The customer asked")}</span>
              {tr(`“${count} personalised items for our event, each packed separately, budget ${inr(budget)} including shipping.”`)}</div>
            <Slider label={tr("Customer budget")} value={budget} min={1500} max={10000} step={100} onChange={setBudget} fmt={inr} />
            <Slider label={tr("Number of items")} value={count} min={5} max={40} step={1} onChange={setCount} fmt={(n) => String(n)} />
            <Slider label={tr("Your minimum profit")} value={floor} min={10} max={45} step={1} onChange={setFloor} fmt={(n) => n + "%"} />
            <p className="text-[12px] text-ink-3">{tr("These are sample items. Docket uses your own products and costs.")}</p>
          </div>

          <div className="flex flex-col rounded-2xl bg-surface p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] text-ink-3">{tr("Price for the customer")}</p>
                <p className="font-display text-[26px] font-medium tracking-[-0.03em]">{tr(`${count}-item order, ${inr(budget)}`)}</p>
              </div>
              <span className={cx("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", q.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
                {q.ok ? <Check size={14} strokeWidth={3} /> : <TriangleAlert size={14} />}
                {q.ok ? tr("Passes your rules") : tr("Below your minimum profit")}
              </span>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-[1fr_240px]">
              <ul className="divide-y divide-line-2 text-[14px]">
                {q.picked.map((p) => (
                  <li key={p.n} className="flex animate-rise justify-between py-2"><span>{tr(p.n)}</span><span className="tabular-nums text-ink-2">{inr(p.c)}</span></li>
                ))}
                {q.fillers > 0 && (
                  <li className="flex justify-between py-2"><span>{tr(`${q.fillers} smaller items`)}{" "}<span className="text-ink-3">@ {inr(q.per)}</span></span><span className="tabular-nums text-ink-2">{inr(q.fillerCost)}</span></li>
                )}
                <li className="flex justify-between py-2 text-ink-3"><span>{tr("Packing, delivery & work")}</span><span className="tabular-nums">{inr(q.overhead)}</span></li>
              </ul>

              <div className="flex flex-col rounded-xl bg-ink p-5 text-white">
                <div className="space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-white/60"><span>{tr("Total cost")}</span><span className="tabular-nums">{inr(q.cost)}</span></div>
                  <div className="flex justify-between text-white/60"><span>{tr("Customer pays")}</span><span className="tabular-nums">{inr(budget)}</span></div>
                  <div className="flex justify-between"><span>{tr("You earn")}</span><span className="font-semibold tabular-nums">{inr(q.profit)}</span></div>
                </div>
                <p className={cx("mt-4 font-display text-[44px] font-semibold leading-none tracking-[-0.04em]", q.ok ? "text-[#7fe0ad]" : "text-[#ff8f80]")}>{q.margin.toFixed(1)}%</p>
                <p className="text-[12px] text-white/60">{tr("your profit")}</p>
                <div className="relative mt-4 h-2 rounded-full bg-white/10">
                  <div className={cx("h-full rounded-full transition-[width,background-color] duration-200", q.ok ? "bg-[#7fe0ad]" : "bg-[#ff8f80]")} style={{ width: Math.max(0, Math.min(100, q.margin * 1.6)) + "%" }} />
                  <div className="absolute -top-1 bottom-[-4px] w-0.5 bg-white" style={{ left: Math.min(100, floor * 1.6) + "%" }} title={tr(`Minimum ${floor}%`)} />
                </div>
                <p className="mt-1.5 text-[11px] text-white/60">{tr(`White line = your ${floor}% minimum`)}</p>
              </div>
            </div>

            {!q.ok && (
              <div className="mt-5 animate-rise rounded-2xl border border-bad/25 bg-bad-soft/60 p-4 text-[13.5px]">
                <p className="text-ink-2"><b className="text-ink">{tr("Docket won't send this.")}</b>{" "}{rich(tr(`It would suggest a budget of <b>${inr(q.minBudget)}</b>, or fewer items, and check with you first.`), { b: (t) => <b className="text-ink">{t}</b> })}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
