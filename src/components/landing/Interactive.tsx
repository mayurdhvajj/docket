"use client";

import { useMemo, useState } from "react";
import { Check, Mic, TriangleAlert } from "lucide-react";
import { inr } from "@/components/dashboard/data";
import { SectionHead, cx } from "./ui";

/* ================= Quote engine playground ================= */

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
        <span className="font-display text-[20px] font-semibold tracking-tight">{fmt(value)}</span>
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

export function QuoteEngine() {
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
    <section id="quote-engine" className="scroll-mt-20 border-y border-line bg-bg-2/60 py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
        <SectionHead
          title="Move the sliders. Watch the margin hold."
          lede="This is the core of Docket: AI picks products that match what the customer asked for; plain code does the maths so a quote can't quietly drop below your floor."
        />
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <div className="flex flex-col gap-7 rounded-3xl border border-line bg-surface p-6">
            <div className="rounded-2xl bg-bg p-4 text-[13.5px] leading-relaxed text-ink-2">
              <span className="mb-1 block text-[12px] text-ink-3">The customer asked</span>
              “{count} personalised items for our event, each packed separately, budget {inr(budget)} including shipping.”
            </div>
            <Slider label="Customer budget" value={budget} min={1500} max={10000} step={100} onChange={setBudget} fmt={inr} />
            <Slider label="Number of items" value={count} min={5} max={40} step={1} onChange={setCount} fmt={(n) => String(n)} />
            <Slider label="Your minimum margin" value={floor} min={10} max={45} step={1} onChange={setFloor} fmt={(n) => n + "%"} />
            <p className="text-[12px] text-ink-3">Sample catalogue. Docket uses your products, supplier costs and packaging prices.</p>
          </div>

          <div className="flex flex-col rounded-3xl border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] text-ink-3">Draft quotation</p>
                <p className="font-display text-[26px] font-semibold tracking-[-0.03em]">{count}-item order, {inr(budget)}</p>
              </div>
              <span className={cx("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", q.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
                {q.ok ? <Check size={14} strokeWidth={3} /> : <TriangleAlert size={14} />}
                {q.ok ? "Passes your rules" : "Below your margin floor"}
              </span>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-[1fr_240px]">
              <ul className="divide-y divide-line-2 text-[14px]">
                {q.picked.map((p) => (
                  <li key={p.n} className="flex animate-rise justify-between py-2"><span>{p.n}</span><span className="tabular-nums text-ink-2">{inr(p.c)}</span></li>
                ))}
                {q.fillers > 0 && (
                  <li className="flex justify-between py-2"><span>{q.fillers} smaller items <span className="text-ink-3">@ {inr(q.per)}</span></span><span className="tabular-nums text-ink-2">{inr(q.fillerCost)}</span></li>
                )}
                <li className="flex justify-between py-2 text-ink-3"><span>Packing, shipping &amp; labour</span><span className="tabular-nums">{inr(q.overhead)}</span></li>
              </ul>

              <div className="flex flex-col rounded-2xl bg-ink p-5 text-white">
                <div className="space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-white/60"><span>Total cost</span><span className="tabular-nums">{inr(q.cost)}</span></div>
                  <div className="flex justify-between text-white/60"><span>Customer pays</span><span className="tabular-nums">{inr(budget)}</span></div>
                  <div className="flex justify-between"><span>Gross profit</span><span className="font-semibold tabular-nums">{inr(q.profit)}</span></div>
                </div>
                <p className={cx("mt-4 font-display text-[44px] font-semibold leading-none tracking-[-0.04em]", q.ok ? "text-[#7fe0ad]" : "text-[#ff8f80]")}>{q.margin.toFixed(1)}%</p>
                <p className="text-[12px] text-white/60">gross margin</p>
                <div className="relative mt-4 h-2 rounded-full bg-white/10">
                  <div className={cx("h-full rounded-full transition-[width,background-color] duration-200", q.ok ? "bg-[#7fe0ad]" : "bg-[#ff8f80]")} style={{ width: Math.max(0, Math.min(100, q.margin * 1.6)) + "%" }} />
                  <div className="absolute -top-1 bottom-[-4px] w-0.5 bg-white" style={{ left: Math.min(100, floor * 1.6) + "%" }} title={`Floor ${floor}%`} />
                </div>
                <p className="mt-1.5 text-[11px] text-white/60">White line = your {floor}% floor</p>
              </div>
            </div>

            {!q.ok && (
              <div className="mt-5 animate-rise rounded-2xl border border-bad/25 bg-bad-soft/60 p-4 text-[13.5px]">
                <p className="text-ink-2"><b className="text-ink">Docket won&apos;t send this.</b> It would suggest raising the budget to <b className="text-ink">{inr(q.minBudget)}</b>, or fewer items, and ask you before replying.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================= Languages ================= */

const LANGS = [
  {
    id: "es", label: "Spanish voice note", voice: true,
    text: "Hola, mándame cincuenta de los rojos y veinticinco de los azules, al mismo precio que la última vez. Los necesito antes del viernes.",
    order: [["Type", "Repeat order"], ["Items", "50 red, 25 blue"], ["Price", "Same as last order"], ["Deliver by", "Before Friday"], ["Missing", "Which product"]],
    reply: "¡Claro! 50 rojos y 25 azules al precio de la última vez. ¿De qué producto se trata? ¿Me envías una foto?",
  },
  {
    id: "mix", label: "Two languages at once", voice: false,
    text: "Bonjour! Need a 2 kg chocolate cake pour samedi soir, with 'Joyeux 30 ans Lucas' on top. Sans œufs svp, budget 1800.",
    order: [["Type", "New order"], ["Product", "Chocolate cake, 2 kg"], ["Dietary", "Eggless"], ["Message on top", "Joyeux 30 ans Lucas"], ["Deliver by", "Saturday evening"], ["Budget", "1,800"]],
    reply: "Avec plaisir ! A 2 kg eggless chocolate cake comes to 1,750. Could you share the delivery address and time?",
  },
  {
    id: "en", label: "Messy English", voice: false,
    text: "hey need like 100 tshirts printed for our offsite, mix of S M L XL, logo on front, by 15th?? whats the rate",
    order: [["Type", "Bulk quote"], ["Product", "Printed T-shirt"], ["Quantity", "100"], ["Sizes", "S, M, L, XL"], ["Print", "Logo, front"], ["Missing", "Size split, logo file"]],
    reply: "Happy to help! Could you share the size split and your logo file? I'll send a quote right after.",
  },
];

export function Languages() {
  const [i, setI] = useState(0);
  const L = LANGS[i];
  return (
    <section id="languages" className="py-24 sm:py-28">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <SectionHead
            title="Understands how your customers actually type."
            lede="Voice notes, slang, typos, two languages in one message, “same rate as last time”. Docket turns it all into structured orders and replies in the customer's own language."
          />
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l, j) => (
              <button key={l.id} onClick={() => setI(j)} className={cx("flex items-center min-h-11 gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors", i === j ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-ink/30")}>
                {l.voice && <Mic size={14} />}{l.label}
              </button>
            ))}
          </div>
        </div>
        <div key={L.id} className="space-y-3">
          <div className="animate-rise rounded-2xl border border-line bg-surface p-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[12px] text-ink-3">{L.voice ? <><Mic size={12} className="text-accent" />Voice note, transcribed</> : "Incoming message"}</p>
            <p className="text-[15.5px] leading-relaxed">“{L.text}”</p>
          </div>
          <div className="animate-rise rounded-2xl bg-ink p-5 text-[14px] text-white [animation-delay:60ms]">
            <p className="text-[12px] text-white/60">What Docket wrote down</p>
            <dl className="mt-2 divide-y divide-white/10">
              {L.order.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-2">
                  <dt className="text-white/60">{k}</dt>
                  <dd className={cx("text-right font-medium", k === "Missing" && "text-[#ff8a5c]")}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="ml-auto max-w-[85%] animate-rise rounded-2xl rounded-tr-sm bg-wa p-4 text-[14.5px] leading-relaxed [animation-delay:120ms]">
            <p className="mb-1 text-[12px] font-medium text-ok">Reply drafted by Docket</p>
            {L.reply}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================= Automation modes ================= */

const CAPS = ["Read & extract requirements", "Ask for missing details", "Reply to enquiries", "Send quotations", "Send payment links", "Discounts beyond your limit"];
const MODES = [
  { name: "Copilot", desc: "Docket drafts everything; you tap to send. Best for week one.", v: ["auto", "approve", "approve", "approve", "approve", "approve"] },
  { name: "Semi-auto", desc: "Docket handles the back-and-forth; anything involving money waits for you.", v: ["auto", "auto", "auto", "approve", "approve", "approve"] },
  { name: "Autopilot", desc: "Docket quotes and collects payment within your rules, and escalates the rest.", v: ["auto", "auto", "auto", "rules", "rules", "approve"] },
];

export function Modes() {
  const [m, setM] = useState(1);
  return (
    <section className="bg-ink py-24 text-white sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
        <SectionHead dark title="Start as a copilot. Graduate to autopilot." lede="Choose how much Docket does on its own. Pause it or take over any conversation, any time." />
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="flex flex-col gap-2" role="tablist" aria-label="Automation mode">
            {MODES.map((x, i) => (
              <button key={x.name} role="tab" aria-selected={m === i} onClick={() => setM(i)} className={cx("rounded-2xl border p-5 text-left transition-colors", m === i ? "border-[#ff8a5c] bg-white/[0.06]" : "border-white/10 hover:border-white/25")}>
                <span className="flex items-center justify-between"><b className="font-display text-[22px] font-semibold tracking-tight">{x.name}</b><span className={cx("h-4 w-4 rounded-full border-2 transition", m === i ? "border-[#ff8a5c] bg-[#ff8a5c] shadow-[inset_0_0_0_3px_var(--color-ink)]" : "border-white/30")} /></span>
                <span className="mt-1.5 block text-[14px] leading-relaxed text-white/60">{x.desc}</span>
              </button>
            ))}
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-2">
            {CAPS.map((c, i) => {
              const v = MODES[m].v[i];
              return (
                <div key={c} className="flex items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-4 last:border-0">
                  <span className="text-[15px]">{c}</span>
                  <span key={m + v} className={cx("animate-rise shrink-0 rounded-full px-3 py-1 text-[12.5px] font-medium", v === "auto" ? "bg-[#7fe0ad]/15 text-[#7fe0ad]" : v === "rules" ? "bg-[#f7d37a]/15 text-[#f7d37a]" : "bg-[#ff8a5c]/15 text-[#ff8a5c]")}>
                    {v === "auto" ? "Automatic" : v === "rules" ? "Auto, within rules" : "Needs your approval"}
                  </span>
                </div>
              );
            })}
            <div className="m-2 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="text-[13.5px] font-semibold text-[#ff8a5c]">AI decides</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-white/65">What the customer means, what&apos;s missing, which products fit, and how to say it.</p></div>
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="text-[13.5px] font-semibold text-[#7fe0ad]">Code decides</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-white/65">Prices, stock, margins, discounts and payments. “Payment done” never marks an order paid.</p></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
