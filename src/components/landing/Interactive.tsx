"use client";

import { useMemo, useState } from "react";
import { Check, Mic, Sparkles, TriangleAlert } from "lucide-react";
import { inr } from "@/components/dashboard/data";
import { Em, Reveal, SectionHead, cx } from "./ui";

/* ================= Quote engine playground ================= */

const HERO_ITEMS = [
  { n: "Leather wallet (engraved)", c: 250 },
  { n: "Perfume", c: 200 },
  { n: "Graphic T-shirt", c: 350 },
  { n: "Spotify plaque", c: 180 },
  { n: "Personalised newspaper", c: 100 },
  { n: "Photo frame", c: 120 },
  { n: "Love-notes jar", c: 100 },
  { n: "Open-when letters", c: 80 },
  { n: "Bracelet", c: 100 },
];
const FILLER = 45; // cheapest small gift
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
    const allowed = budget * (1 - floor / 100) - overhead; // max spend on gifts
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
          eyebrow="Try the quote engine"
          title={<>Move the sliders. <Em>Watch the margin hold.</Em></>}
          lede="This is the core of Docket: AI picks products that match what the customer asked for; plain code does the maths so a quote can't quietly drop below your floor."
        />
        <Reveal className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <div className="flex flex-col gap-7 rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="rounded-2xl bg-bg p-4 text-[13.5px] leading-relaxed text-ink-2">
              <span className="mb-1 flex items-center gap-1.5 font-mono text-[11px] text-ink-3"><Sparkles size={12} className="text-accent" />customer asked</span>
              “{count} individually wrapped gifts for my boyfriend, budget {inr(budget)} including shipping.”
            </div>
            <Slider label="Customer budget" value={budget} min={1500} max={10000} step={100} onChange={setBudget} fmt={inr} />
            <Slider label="Number of gifts" value={count} min={5} max={40} step={1} onChange={setCount} fmt={(n) => String(n)} />
            <Slider label="Your minimum margin" value={floor} min={10} max={45} step={1} onChange={setFloor} fmt={(n) => n + "%"} />
            <p className="text-[12px] text-ink-3">Sample catalogue. Docket uses your products, supplier costs and packaging prices.</p>
          </div>

          <div className="flex flex-col rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-3">Draft quotation</p>
                <p className="font-display text-[26px] font-semibold tracking-[-0.03em]">{count}-gift box · {inr(budget)}</p>
              </div>
              <span className={cx("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold", q.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
                {q.ok ? <Check size={14} strokeWidth={3} /> : <TriangleAlert size={14} />}
                {q.ok ? "Passes your rules" : "Below your margin floor"}
              </span>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-[1fr_240px]">
              <ul className="divide-y divide-line-2 text-[14px]">
                {q.picked.map((p) => (
                  <li key={p.n} className="flex animate-rise justify-between py-2"><span>{p.n}</span><span className="font-mono text-[13px] text-ink-2">{inr(p.c)}</span></li>
                ))}
                {q.fillers > 0 && (
                  <li className="flex justify-between py-2"><span>{q.fillers} smaller gifts <span className="text-ink-3">@ {inr(q.per)}</span></span><span className="font-mono text-[13px] text-ink-2">{inr(q.fillerCost)}</span></li>
                )}
                <li className="flex justify-between py-2 text-ink-3"><span>Box, wrapping, shipping &amp; labour</span><span className="font-mono text-[13px]">{inr(q.overhead)}</span></li>
              </ul>

              <div className="flex flex-col rounded-2xl bg-ink p-5 text-white">
                <div className="space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-white/60"><span>Total cost</span><span className="font-mono">{inr(q.cost)}</span></div>
                  <div className="flex justify-between text-white/60"><span>Customer pays</span><span className="font-mono">{inr(budget)}</span></div>
                  <div className="flex justify-between"><span>Gross profit</span><span className="font-mono font-semibold">{inr(q.profit)}</span></div>
                </div>
                <p className={cx("mt-4 font-display text-[44px] font-semibold leading-none tracking-[-0.04em]", q.ok ? "text-[#7fe0ad]" : "text-[#ff8f80]")}>{q.margin.toFixed(1)}%</p>
                <p className="text-[12px] text-white/50">gross margin</p>
                <div className="relative mt-4 h-2 rounded-full bg-white/10">
                  <div className={cx("h-full rounded-full transition-all duration-300", q.ok ? "bg-[#7fe0ad]" : "bg-[#ff8f80]")} style={{ width: Math.max(0, Math.min(100, q.margin * 1.6)) + "%" }} />
                  <div className="absolute -top-1 bottom-[-4px] w-0.5 bg-white" style={{ left: Math.min(100, floor * 1.6) + "%" }} title={`Floor ${floor}%`} />
                </div>
                <p className="mt-1.5 text-[11px] text-white/45">White line = your {floor}% floor</p>
              </div>
            </div>

            {!q.ok && (
              <div className="mt-5 flex animate-rise items-start gap-3 rounded-2xl border border-bad/25 bg-bad-soft/60 p-4 text-[13.5px]">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-accent" />
                <p className="text-ink-2"><b className="text-ink">Docket won&apos;t send this.</b> It would suggest raising the budget to <b className="text-ink">{inr(q.minBudget)}</b>, or fewer gifts, and ask you before replying.</p>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================= Languages ================= */

const LANGS = [
  {
    id: "es", label: "Spanish voice note", voice: true,
    text: "Hola, mándame cincuenta de los rojos y veinticinco de los azules, al mismo precio que la última vez. Los necesito antes del viernes.",
    json: [["intent", '"repeat_order"'], ["items", '[{ red: 50 }, { blue: 25 }]'], ["pricing", '"previous_order_rate"'], ["deliver_by", '"before Friday"'], ["missing", '["product_identity"]']],
    reply: "¡Claro! 50 rojos y 25 azules al precio de la última vez. ¿De qué producto se trata? ¿Me envías una foto?",
  },
  {
    id: "mix", label: "Two languages at once", voice: false,
    text: "Bonjour! Need a 2 kg chocolate cake pour samedi soir, with 'Joyeux 30 ans Lucas' on top. Sans œufs svp, budget 1800.",
    json: [["intent", '"new_order"'], ["product", '"chocolate cake, 2 kg"'], ["dietary", '"eggless"'], ["message", '"Joyeux 30 ans Lucas"'], ["deliver_by", '"Sat evening"'], ["budget", "1800"]],
    reply: "Avec plaisir ! A 2 kg eggless chocolate cake comes to 1,750. Could you share the delivery address and time?",
  },
  {
    id: "en", label: "Messy English", voice: false,
    text: "hey need like 100 tshirts printed for our offsite, mix of S M L XL, logo on front, by 15th?? whats the rate",
    json: [["intent", '"bulk_quote"'], ["product", '"printed T-shirt"'], ["quantity", "100"], ["sizes", '"S, M, L, XL (split unknown)"'], ["print", '"logo, front"'], ["missing", '["size_split", "logo_file"]']],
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
            eyebrow="Any language"
            title={<>Understands how your customers <Em>actually</Em> type.</>}
            lede="Voice notes, slang, typos, two languages in one message, “same rate as last time”. Docket turns it all into structured orders and replies in the customer's own language."
          />
          <Reveal className="flex flex-wrap gap-2">
            {LANGS.map((l, j) => (
              <button key={l.id} onClick={() => setI(j)} className={cx("flex items-center gap-1.5 rounded-full border px-4 py-2 text-[14px] font-semibold transition", i === j ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-ink/30")}>
                {l.voice && <Mic size={14} />}{l.label}
              </button>
            ))}
          </Reveal>
        </div>
        <Reveal key={L.id} className="space-y-3">
          <div className="animate-rise rounded-2xl border border-line bg-surface p-4 shadow-card">
            <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] text-ink-3">{L.voice ? <><Mic size={12} className="text-accent" />voice note · transcribed</> : "incoming message"}</p>
            <p className="text-[15.5px] leading-relaxed">“{L.text}”</p>
          </div>
          <pre className="animate-rise overflow-x-auto rounded-2xl bg-[#1b1813] p-5 font-mono text-[12.5px] leading-[1.75] text-[#e9e1d2] shadow-float [animation-delay:120ms]">
            <span className="text-[#7d7464]">{"// extracted by Docket"}</span>{"\n{\n"}
            {L.json.map(([k, v], idx) => (
              <span key={k}>
                {"  "}<span className="text-[#f2b179]">&quot;{k}&quot;</span>: <span className={/^\d/.test(v) ? "text-[#f7d37a]" : "text-[#a6dcb8]"}>{v}</span>{idx < L.json.length - 1 ? "," : ""}{"\n"}
              </span>
            ))}
            {"}"}
          </pre>
          <div className="ml-auto max-w-[85%] animate-rise rounded-2xl rounded-tr-sm bg-wa p-4 text-[14.5px] leading-relaxed shadow-card [animation-delay:240ms]">
            <p className="mb-1 flex items-center gap-1 font-mono text-[10.5px] text-ok"><Sparkles size={11} />reply drafted by Docket</p>
            {L.reply}
          </div>
        </Reveal>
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
        <SectionHead dark eyebrow="You stay in control" title={<>Start as a copilot. <Em className="text-[#ff8a5c]">Graduate to autopilot.</Em></>} lede="Choose how much Docket does on its own. Pause it or take over any conversation, any time." />
        <Reveal className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="flex flex-col gap-2" role="tablist" aria-label="Automation mode">
            {MODES.map((x, i) => (
              <button key={x.name} role="tab" aria-selected={m === i} onClick={() => setM(i)} className={cx("rounded-2xl border p-5 text-left transition-all", m === i ? "border-[#ff8a5c] bg-white/[0.06]" : "border-white/10 hover:border-white/25")}>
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
                  <span key={m + v} className={cx("animate-rise rounded-full px-3 py-1 font-mono text-[12px]", v === "auto" ? "bg-[#7fe0ad]/15 text-[#7fe0ad]" : v === "rules" ? "bg-[#f7d37a]/15 text-[#f7d37a]" : "bg-[#ff8a5c]/15 text-[#ff8a5c]")}>
                    {v === "auto" ? "Automatic" : v === "rules" ? "Auto, within rules" : "Needs your approval"}
                  </span>
                </div>
              );
            })}
            <div className="m-2 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="font-mono text-[11px] uppercase tracking-wider text-[#ff8a5c]">AI decides</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-white/65">What the customer means, what&apos;s missing, which products fit, and how to say it.</p></div>
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="font-mono text-[11px] uppercase tracking-wider text-[#7fe0ad]">Code decides</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-white/65">Prices, stock, margins, discounts and payments. “Payment done” never marks an order paid.</p></div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
