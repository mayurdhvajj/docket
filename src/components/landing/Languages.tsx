"use client";

import { useState } from "react";
import { Mic } from "lucide-react";
import { SectionHead } from "./ui";
import { cx, section, wrap } from "./styles";
import { useTr } from "@/components/app/Frame";

const LANGS = [
  {
    id: "gu", label: "Gujarati voice note", voice: true,
    text: "નમસ્તે, મારે પચાસ લાલ અને પચીસ વાદળી ટી-શર્ટ જોઈએ છે. શુક્રવાર પહેલાં રાજકોટમાં પહોંચાડજો.",
    order: [["Type", "New order"], ["Product", "T-shirts"], ["Colours", "50 red, 25 blue"], ["Deliver by", "Before Friday"], ["Deliver to", "Rajkot"], ["Missing", "Logo file"]],
    reply: "ચોક્કસ! 50 લાલ અને 25 વાદળી ટી-શર્ટ, શુક્રવાર પહેલાં રાજકોટમાં. પ્રિન્ટ માટે તમારો લોગો મોકલી શકશો?",
  },
  {
    id: "mix", label: "Hindi and English mixed", voice: false,
    text: "Bhaiya 2 kg chocolate cake chahiye Saturday shaam ko, upar 'Happy 30th Rohan' likhna. Eggless please, budget 1800",
    order: [["Type", "New order"], ["Product", "Chocolate cake, 2 kg"], ["Dietary", "Eggless"], ["Message on top", "Happy 30th Rohan"], ["Deliver by", "Saturday evening"], ["Budget", "₹1,800"], ["Missing", "Delivery address"]],
    reply: "Ji zaroor! 2 kg eggless chocolate cake ₹1,750 mein ho jayega. Delivery ka address bata dijiye?",
  },
  {
    id: "en", label: "Messy English", voice: false,
    text: "hey need like 100 tshirts printed for our offsite, mix of S M L XL, logo on front, by 15th?? whats the rate",
    order: [["Type", "Bulk quote"], ["Product", "Printed T-shirt"], ["Quantity", "100"], ["Sizes", "S, M, L, XL"], ["Print", "Logo, front"], ["Missing", "Size split, logo file"]],
    reply: "Happy to help! Could you share the size split and your logo file? I'll send a quote right after.",
  },
];

export function Languages() {
  const tr = useTr();
  const [i, setI] = useState(0);
  const L = LANGS[i];
  return (
    <section id="languages" className={section}>
      <div className={cx(wrap, "grid items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16")}>
        <div>
          <SectionHead
            title={tr("It understands the way your customers write.")}
            lede={tr("Voice notes, spelling mistakes, Hindi and English in one message. Docket understands them, fills in the order and replies in your customer's language.")}
          />
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l, j) => (
              <button key={l.id} onClick={() => setI(j)} className={cx("flex items-center min-h-11 gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors", i === j ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-ink/30")}>
                {l.voice && <Mic size={14} />}{tr(l.label)}
              </button>
            ))}
          </div>
          <p className="mt-6 max-w-md text-[14.5px] leading-relaxed text-ink-3">{tr("Works in English, Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi and Odia.")}</p>
        </div>
        <div key={L.id} className="space-y-3">
          <div className="animate-rise rounded-2xl border border-line bg-surface p-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[12px] text-ink-3">{L.voice ? <><Mic size={12} className="text-accent" />{tr("Voice note, written out")}</> : tr("Incoming message")}</p>
            <p className="text-[15.5px] leading-relaxed">“{L.text}”</p>
          </div>
          <div className="animate-rise rounded-2xl bg-ink p-5 text-[14px] text-white [animation-delay:60ms]">
            <p className="text-[12px] text-white/60">{tr("What Docket wrote down")}</p>
            <dl className="mt-2 divide-y divide-white/10">
              {L.order.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-2">
                  <dt className="text-white/60">{tr(k)}</dt>
                  <dd className={cx("text-right font-medium", k === "Missing" && "text-[#ff8a5c]")}>{tr(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="ml-auto max-w-[85%] animate-rise rounded-2xl rounded-tr-sm bg-wa p-4 text-[14.5px] leading-relaxed [animation-delay:120ms]">
            <p className="mb-1 text-[12px] font-medium text-ok">{tr("Reply written by Docket")}</p>
            {L.reply}
          </div>
        </div>
      </div>
    </section>
  );
}
