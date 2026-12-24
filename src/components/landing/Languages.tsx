"use client";

import { useState } from "react";
import { Mic } from "lucide-react";
import { SectionHead } from "./ui";
import { cx, section, wrap } from "./styles";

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
    <section id="languages" className={section}>
      <div className={cx(wrap, "grid items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16")}>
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
