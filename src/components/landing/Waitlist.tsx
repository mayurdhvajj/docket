"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { cx } from "./ui";
import { GOOGLE_CLIENT_ID, GoogleButton, GoogleChip, type GoogleProfile } from "@/components/site/GoogleButton";

/** Quick waitlist form: saved to the leads database through /api/leads. */
export function Waitlist({ source = "landing" }: { source?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const [google, setGoogle] = useState<GoogleProfile | null>(null);
  const field = "h-12 w-full rounded-full border-0 bg-white px-5 text-[15px] text-ink placeholder:text-ink-3 outline-none focus:ring-4 focus:ring-white/40";

  if (state === "done")
    return (
      <div role="status" className="relative mx-auto mt-10 flex max-w-md animate-rise items-center justify-center gap-3 rounded-2xl bg-white/15 px-6 py-5 text-[16px] font-semibold">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-accent"><Check size={18} strokeWidth={3} /></span>
        You&apos;re on the list. We&apos;ll reach out on WhatsApp soon.
      </div>
    );

  return (
    <form
      className="relative mx-auto mt-10 grid max-w-2xl gap-2.5 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setState("busy");
        setError("");
        const r = await fetch("/api/leads", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ kind: "waitlist", business: f.get("business"), phone: f.get("whatsapp"), category: f.get("type"), website: f.get("website"), googleCredential: google?.credential, name: google?.name, source }),
        }).catch(() => null);
        const j = r ? ((await r.json().catch(() => ({}))) as { error?: string }) : { error: "No connection. Please try again." };
        if (r?.ok) setState("done");
        else { setState("idle"); setError(j.error ?? "Something went wrong. Please try again."); if (j.error?.startsWith("Google")) setGoogle(null); }
      }}
    >
      <label className="sr-only" htmlFor="wl-biz">Business name</label>
      <input id="wl-biz" name="business" required maxLength={120} placeholder="Business name" className={field} autoComplete="organization" />
      <label className="sr-only" htmlFor="wl-wa">WhatsApp number</label>
      <input id="wl-wa" name="whatsapp" type="tel" required inputMode="tel" pattern="[0-9+ \-]{10,18}" placeholder="WhatsApp number" className={field} autoComplete="tel" />
      <label className="sr-only" htmlFor="wl-type">What do you sell?</label>
      <select id="wl-type" name="type" required defaultValue="" className={cx(field, "appearance-none invalid:text-ink-3")}>
        <option value="" disabled>What do you sell?</option>
        <option>Custom gifting</option>
        <option>Home bakery</option>
        <option>Corporate merchandise</option>
        <option>Printing</option>
        <option>Something else</option>
      </select>
      {/* honeypot: hidden from people, bots fill it */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <button type="submit" disabled={state === "busy"} className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-white transition hover:bg-[#2b271f] active:scale-[0.98] disabled:opacity-70">
        {state === "busy" ? <Loader2 size={16} className="animate-spin" /> : null} Join the waitlist {state !== "busy" && <ArrowRight size={16} />}
      </button>
      {GOOGLE_CLIENT_ID && (
        <div className="order-first mb-1 flex flex-col items-center gap-1.5 sm:col-span-2">
          {google ? (
            <GoogleChip dark profile={google} onClear={() => setGoogle(null)} />
          ) : (
            <>
              <span className="text-[12px] text-white/75">Add your email in one tap (optional)</span>
              <GoogleButton onSignIn={setGoogle} width={300} />
            </>
          )}
        </div>
      )}
      {error && <p role="alert" className="rounded-xl bg-white/90 px-4 py-2 text-[13.5px] font-medium text-bad sm:col-span-2">{error}</p>}
      <p className="text-[12px] text-white/70 sm:col-span-2">
        By joining you agree to our <Link href="/privacy" className="underline underline-offset-2">Privacy Policy</Link>. Want an account now? <Link href="/signup" className="font-semibold underline underline-offset-2">Sign up</Link>
      </p>
    </form>
  );
}
