"use client";

import { useState } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { inr } from "@/lib/format";
import type { PublicQuote } from "@/server/quotes";

const day = (d: string) => new Date(d.length === 10 ? d + "T00:00:00+05:30" : d).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
const STATE: Record<PublicQuote["status"], string> = {
  open: "", approved: "Thank you! The shop will confirm your order in your chat.", confirmed: "Your order is confirmed. Thank you!",
  expired: "This quote has expired. Please ask the shop for a new one.", replaced: "The shop has sent you a newer quote. Please use the latest link in your chat.",
};

/** What a customer sees from the link in their chat. No login. */
export function CustomerQuote({ token, initial }: { token: string; initial: PublicQuote }) {
  const [q, setQ] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function approve() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/q/${token}`, { method: "POST" }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setQ(d.quote);
    } catch (e) { setError(e instanceof TypeError ? "Couldn't connect. Please try again." : (e as Error).message); }
    setBusy(false);
  }
  const pay = q.status === "confirmed" && q.upi && q.advance > 0;
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <p className="text-[15px] text-ink-2">{q.shop}</p>
      <h1 className="mt-0.5 font-display text-[26px] font-medium tracking-[-0.02em]">Your quote</h1>
      <p className="mt-1 text-[14px] text-ink-3">Order #{q.number}{q.due && `, delivery by ${day(q.due)}`}</p>
      <ul className="mt-5 divide-y divide-line-2 border-y border-line-2">
        {q.lines.map((l, i) => <li key={i} className="flex justify-between gap-4 py-3 text-[16px]"><span className="[overflow-wrap:anywhere]">{l.quantity} × {l.name}</span><span className="shrink-0">{inr(l.amount)}</span></li>)}
        {q.discount > 0 && <li className="flex justify-between py-3 text-[16px]"><span>Discount</span><span>{inr(-q.discount)}</span></li>}
        {q.delivery > 0 && <li className="flex justify-between py-3 text-[16px]"><span>Delivery</span><span>{inr(q.delivery)}</span></li>}
      </ul>
      <p className="mt-4 flex items-baseline justify-between"><span className="text-[16px]">Total</span><b className="font-display text-[28px] font-medium tracking-[-0.03em]">{inr(q.total)}</b></p>
      {q.status !== "open" && <p role="status" className={cx("mt-5 rounded-xl px-4 py-3 text-[15px] leading-snug", q.status === "confirmed" || q.status === "approved" ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>{STATE[q.status]}</p>}
      {pay && (
        <div className="mt-4 rounded-xl border border-line p-4 text-[15px]">
          <p>Advance to start: <b className="font-medium">{inr(q.advance)}</b></p>
          <p className="mt-1 text-ink-2 [overflow-wrap:anywhere]">UPI ID: {q.upi}</p>
          <a href={`upi://pay?pa=${encodeURIComponent(q.upi!)}&pn=${encodeURIComponent(q.shop)}&am=${q.advance}&cu=INR&tn=${encodeURIComponent(`Order ${q.number}`)}`} className={cx(btn.base, btn.primary, btn.md, "mt-3 w-full md:hidden")}>Pay with a UPI app</a>
          <p className="mt-2 text-[13.5px] text-ink-3">The shop checks every payment before marking it as received.</p>
        </div>
      )}
      {error && <p role="alert" className="mt-4 text-[14.5px] text-bad">{error}</p>}
      {q.status === "open" && <button onClick={approve} disabled={busy} className={cx(btn.base, btn.primary, "mt-5 h-12 w-full text-[16px] disabled:opacity-50")}>{busy ? <Working>Approving…</Working> : "Approve this quote"}</button>}
      {q.phone && <a href={`https://wa.me/${q.phone}?text=${encodeURIComponent(`About order #${q.number}: `)}`} className={cx(btn.base, btn.ghost, "mt-2.5 h-12 w-full text-[16px]")}>{q.status === "open" ? "Ask for a change on WhatsApp" : "Message the shop"}</a>}
      {q.status === "open" && q.until && <p className="mt-4 text-center text-[13.5px] text-ink-3">Open until {day(q.until)}</p>}
    </div>
  );
}
