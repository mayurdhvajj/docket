"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID, GoogleButton, type GoogleProfile } from "@/components/site/GoogleButton";
import { rich } from "@/lib/rich";
import { useTr } from "@/components/app/Frame";

type Fields = { business?: string; email?: string; category?: string; website?: string };

/**
 * Quick waitlist form, saved through /api/leads. Two ways in:
 *  1. "Continue with Google": joins immediately, nothing else to fill in.
 *  2. Business name + email typed by hand.
 */
export function Waitlist({ source = "landing" }: { source?: string }) {
  const tr = useTr();
  const [state, setState] = useState<"idle" | "busy" | "google" | "done">("idle");
  const [who, setWho] = useState("");
  const [error, setError] = useState("");
  const field = "h-12 w-full rounded-full border-0 bg-white px-5 text-[16px] text-ink placeholder:text-ink-3 outline-none focus:ring-2 focus:ring-ink";

  async function join(fields: Fields, google?: GoogleProfile) {
    setState(google ? "google" : "busy");
    setError("");
    const r = await fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "waitlist", ...fields, googleCredential: google?.credential, name: google?.name, source }),
    }).catch(() => null);
    const j = r ? ((await r.json().catch(() => ({}))) as { error?: string }) : { error: "No connection. Please try again." };
    if (r?.ok) {
      setWho(google?.name.split(" ")[0] ?? "");
      setState("done");
    } else {
      setState("idle");
      setError(tr(j.error ?? "Something went wrong. Please try again."));
    }
  }

  if (state === "done")
    return (
      <div role="status" className="relative mx-auto mt-10 flex max-w-md animate-rise items-center justify-center gap-3 rounded-2xl bg-white px-6 py-5 text-[16px] font-semibold">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ok-soft text-ok"><Check size={18} strokeWidth={3} /></span>{tr(who ? `You're on the list, ${who}. We'll be in touch soon.` : "You're on the list. We'll be in touch soon.")}</div>
    );

  return (
    <div className="relative mx-auto mt-10 max-w-2xl">
      {GOOGLE_CLIENT_ID && (
        <>
          <div className="flex flex-col items-center gap-2">
            <p className="text-[14px] font-medium">{tr("Join in one tap")}</p>
            {state === "google" ? (
              <p className="flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-ink"><Loader2 size={15} className="animate-spin" />{" "}{tr("Adding you to the list…")}</p>
            ) : (
              <GoogleButton onSignIn={(p) => join({}, p)} width={300} />
            )}
          </div>
          <div className="my-5 flex items-center gap-3 text-[12.5px] font-medium">
            <span className="h-px flex-1 bg-ink/25" />{tr("or type your details")}<span className="h-px flex-1 bg-ink/25" />
          </div>
        </>
      )}
      <form
        className="grid gap-2.5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const s = (k: string) => String(f.get(k) ?? "");
          join({ business: s("business"), email: s("email"), category: s("type"), website: s("website") });
        }}
      >
        <label className="sr-only" htmlFor="wl-biz">{tr("Business name")}</label>
        <input id="wl-biz" name="business" required maxLength={120} placeholder={tr("Business name")} className={field} autoComplete="organization" />
        <label className="sr-only" htmlFor="wl-email">{tr("Email")}</label>
        <input id="wl-email" name="email" type="email" required maxLength={200} placeholder={tr("Email")} className={field} autoComplete="email" />
        <label className="sr-only" htmlFor="wl-type">{tr("What do you sell?")}</label>
        <input id="wl-type" name="type" maxLength={80} placeholder={tr("What do you sell? (optional)")} className={field} />
        {/* honeypot: hidden from people, bots fill it */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <button type="submit" disabled={state !== "idle"} className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[16px] font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#2b271f] active:scale-[0.97] disabled:opacity-70">
          {state === "busy" ? <Loader2 size={16} className="animate-spin" /> : null}{" "}{tr("Join the waitlist")}</button>
      </form>
      {error && <p role="alert" className="mt-2.5 rounded-xl bg-white px-4 py-2 text-[13.5px] font-medium text-bad">{error}</p>}
      <p className="mt-2.5 text-[13px]">{rich(tr("By joining you agree to our <a>Privacy Policy</a>."), { a: (t) => <Link href="/privacy" className="underline underline-offset-2">{t}</Link> })}
      </p>
    </div>
  );
}
