"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Mic, Play, RotateCcw, Sparkles } from "lucide-react";
import { ChannelBadge } from "@/components/dashboard/Dashboard";
import { Em, btn, cx } from "./ui";

/* Timeline: each tick reveals a bit more of the conversation → order. */
const TICKS = [400, 1300, 2000, 3000, 4500, 5500, 6600, 7900];
const STAGES = ["Message", "Understand", "Price", "Approve"];
const stageAt = (t: number) => (t < 2 ? 0 : t < 6 ? 1 : t < 7 ? 2 : 3);

type F = { k: string; v: string; at: number; missingAt?: number };
const FIELDS: F[] = [
  { k: "Language", v: "Romanised Gujarati", at: 2 },
  { k: "Occasion", v: "Husband's birthday", at: 2 },
  { k: "Quantity", v: "28 gifts", at: 2 },
  { k: "Budget", v: "Up to ₹5,000", at: 3 },
  { k: "Packaging", v: "Individually wrapped", at: 3 },
  { k: "Deliver by", v: "Before 25 Dec", at: 6, missingAt: 3 },
  { k: "PIN code", v: "395007 · Surat", at: 6, missingAt: 3 },
  { k: "Likes", v: "Cricket, perfume, wallet", at: 6, missingAt: 3 },
];

function HeroDemo() {
  const [t, setT] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ids = reduced ? [setTimeout(() => setT(TICKS.length), 0)] : TICKS.map((ms, i) => setTimeout(() => setT(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [run]);
  const stage = stageAt(t);
  const done = t >= TICKS.length;

  return (
    <div className="relative min-w-0">
      <div aria-hidden className="absolute -inset-x-10 -inset-y-12 -z-10 rounded-[48px] bg-[radial-gradient(closest-side,rgb(255_138_92/0.28),transparent)]" />
      {/* stepper */}
      <div className="mb-3 flex items-center gap-1.5 rounded-full border border-line bg-surface/80 p-1 pl-1.5 shadow-card backdrop-blur">
        {STAGES.map((s, i) => (
          <div key={s} className={cx("flex min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-1.5 py-1.5 text-[11px] font-semibold sm:gap-1.5 sm:px-2 sm:text-[12px] transition-all duration-500", i === stage ? "bg-ink text-white" : i < stage ? "text-ok" : "text-ink-3")}>
            {i < stage ? <Check size={13} strokeWidth={3} className="shrink-0" /> : <span className="hidden font-mono text-[10px] opacity-60 sm:inline">0{i + 1}</span>}
            {s}
          </div>
        ))}
        <button onClick={() => { setT(0); setRun((r) => r + 1); }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-bg-2 hover:text-ink" aria-label="Replay demo">
          {done ? <RotateCcw size={14} /> : <Play size={13} />}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1.05fr_1fr]">
        {/* phone */}
        <div className="flex min-h-[460px] flex-col overflow-hidden rounded-[26px] border border-line bg-[#efe9df] shadow-float">
          <div className="flex items-center gap-2.5 bg-wa-head px-4 py-3 text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#f3c4a2] text-[11px] font-bold text-[#7a3a10]">PS</span>
            <div className="flex-1 leading-tight"><b className="text-[13px]">Priya S.</b><p className="text-[11px] text-white/70">{t >= 1 && t < 4 ? "typing…" : "online"}</p></div>
            <ChannelBadge ch="whatsapp" size={18} />
          </div>
          <div className="flex flex-1 flex-col gap-2 p-3 text-[12.5px] leading-[1.45]">
            {t >= 1 && (
              <div className="max-w-[90%] animate-rise self-start rounded-xl rounded-tl-sm bg-white px-3 py-2 shadow-[0_1px_0_rgb(0_0_0/0.06)]">
                Hello, mare mara husband mate birthday gift box banavvu che. 28 gifts joie che ane budget 5000 sudhi che. Badhi gifts alag alag wrap kareli joie. Delivery Surat ma.
                <span className="block text-right text-[10px] text-ink-3">10:42</span>
              </div>
            )}
            {t >= 4 && (
              <div className="max-w-[90%] animate-rise self-end rounded-xl rounded-tr-sm bg-wa px-3 py-2 shadow-[0_1px_0_rgb(0_0_0/0.06)]">
                <span className="mb-0.5 flex items-center gap-1 font-mono text-[10px] text-ok"><Sparkles size={10} />drafted by Docket</span>
                Haa, ame tamara budget ma banavi shakiye! Delivery kai tarikhe joie? PIN code ane ene su game che?
                <span className="block text-right text-[10px] text-ink-3">10:42 ✓✓</span>
              </div>
            )}
            {t >= 5 && (
              <div className="max-w-[90%] animate-rise self-start rounded-xl rounded-tl-sm bg-white px-3 py-2 shadow-[0_1px_0_rgb(0_0_0/0.06)]">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-wa-head text-white"><Mic size={12} /></span>
                  <span className="flex h-4 flex-1 items-center gap-[2px]">
                    {Array.from({ length: 28 }, (_, i) => (
                      <i key={i} className="w-[2px] rounded-full bg-[#9bb0ab]" style={{ height: 4 + Math.abs(Math.sin(i * 1.7)) * 12 }} />
                    ))}
                  </span>
                  <span className="text-[10.5px] text-ink-3">0:14</span>
                </div>
                <p className="mt-1.5 border-t border-dashed border-line pt-1 text-[11.5px] italic text-ink-2">“25 December pela joie che. Ene cricket game che, perfume, wallet… PIN 395007.”</p>
              </div>
            )}
            {t >= 8 && (
              <div className="max-w-[90%] animate-rise self-end rounded-xl rounded-tr-sm bg-wa px-3 py-2 shadow-[0_1px_0_rgb(0_0_0/0.06)]">
                <span className="mb-0.5 flex items-center gap-1 font-mono text-[10px] text-ok"><Check size={10} strokeWidth={3} />quote · owner approved</span>
                28 wrapped gifts: wallet, perfume, cricket gifts, photo frame &amp; love letters. <b>₹4,999</b> incl. shipping 🎁
                <span className="block text-right text-[10px] text-ink-3">10:51 ✓✓</span>
              </div>
            )}
          </div>
        </div>

        {/* order card */}
        <div className="flex flex-col rounded-[26px] border border-line bg-surface p-4 shadow-float">
          <div className="flex items-center justify-between">
            <div><p className="font-mono text-[10.5px] text-ink-3">ENQUIRY</p><b className="font-display text-[18px] tracking-tight">#1042</b></div>
            <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-500", t >= 7 ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>
              {t >= 7 ? "Quote ready" : t >= 3 ? "Asking for details" : "Listening…"}
            </span>
          </div>
          <dl className="mt-3 divide-y divide-line-2 border-y border-line-2 text-[12.5px]">
            {FIELDS.map((f) => {
              const filled = t >= f.at;
              const missing = !filled && f.missingAt !== undefined && t >= f.missingAt;
              return (
                <div key={f.k} className="flex items-center justify-between gap-3 py-[7px]">
                  <dt className="text-ink-3">{f.k}</dt>
                  <dd key={filled ? "f" : missing ? "m" : "p"} className={cx("rounded px-1 text-right font-semibold", filled && "animate-flash", missing && "font-medium text-bad", !filled && !missing && "font-normal text-line")}>
                    {filled ? f.v : missing ? "Missing" : "-"}
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className={cx("mt-auto rounded-2xl bg-ink p-3.5 text-[12px] text-white transition-all duration-700", t >= 7 ? "opacity-100" : "translate-y-1 opacity-20")}>
            <div className="flex justify-between text-white/60"><span>Est. cost</span><span className="font-mono">₹3,930</span></div>
            <div className="flex justify-between text-white/60"><span>Selling price</span><span className="font-mono">₹4,999</span></div>
            <div className="mt-2 flex justify-between border-t border-white/15 pt-2 text-[14px] font-semibold"><span>Margin</span><span className="text-[#7fe0ad]">21.4% ✓</span></div>
            <p className="text-[10.5px] text-white/45">Above your 20% floor</p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[11px] font-semibold">
              <span className={cx("rounded-lg py-1.5 transition", t >= 8 ? "bg-ok" : "bg-accent")}>{t >= 8 ? "Sent ✓" : "Approve"}</span>
              <span className="rounded-lg bg-white/10 py-1.5">Edit</span>
              <span className="rounded-lg bg-white/10 py-1.5">Take over</span>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[11.5px] text-ink-3">Illustrative example. Prices &amp; margins come from deterministic code, never guessed by AI.</p>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="dot-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-5 pb-20 pt-12 sm:px-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:pt-20">
        <div>
          <a href="#waitlist" className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-[13px] text-ink-2 shadow-card transition hover:border-ink/20">
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent-ink">Pilot</span>
            Onboarding gifting &amp; home-bakery brands
            <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
          </a>
          <h1 className="mt-7 font-display text-[clamp(44px,6.4vw,80px)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance">
            Every order is different. <Em className="tracking-[-0.02em]">Your margin</Em> shouldn&apos;t be.
          </h1>
          <p className="mt-6 max-w-[540px] text-[18px] leading-relaxed text-ink-2 text-pretty">
            Docket is the AI back office for businesses that sell custom products on WhatsApp &amp; Instagram. It reads chats and voice notes in
            Gujarati, Hindi or English, quotes from your real costs, and runs every order to delivery.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#waitlist" className={cx(btn.base, btn.accent, btn.lg)}>Join the pilot <ArrowRight size={16} /></a>
            <Link href="/signup" className={cx(btn.base, btn.ghost, btn.lg, "whitespace-nowrap")}>Sign up</Link>
          </div>
          <ul className="mt-9 grid max-w-[520px] grid-cols-3 gap-3 sm:gap-4 border-t border-line pt-6">
            {[
              ["~30s", "target time from chat to priced quote"],
              ["0 apps", "for your customers to install"],
              ["100%", "of quotes checked against your margin rules"],
            ].map(([a, b]) => (
              <li key={a}>
                <p className="font-display text-[24px] font-semibold tracking-[-0.03em]">{a}</p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{b}</p>
              </li>
            ))}
          </ul>
        </div>
        <HeroDemo />
      </div>
    </section>
  );
}
