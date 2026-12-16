"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID, GoogleButton, type GoogleProfile } from "./GoogleButton";

const CHANNELS = ["WhatsApp", "Instagram", "Email", "Website"];
const VOLUMES = ["Under 20", "20–100", "100–500", "500+"];

const input = "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-4 focus:ring-ink/5";
const label = "mb-1.5 block text-[13px] font-semibold text-ink-2";
const optional = <span className="font-normal text-ink-3">(optional)</span>;
const errorBox = "rounded-xl bg-bad-soft px-4 py-2.5 text-[14px] font-medium text-bad";

/**
 * Sign-up. Two ways in:
 *  1. "Sign up with Google": sends straight away with the verified name and email.
 *  2. Typed details: name, business and email (WhatsApp number optional).
 */
export function SignupForm() {
  const [busy, setBusy] = useState<"form" | "google" | null>(null);
  const [done, setDone] = useState<{ first: string; whatsapp: boolean } | null>(null);
  const [error, setError] = useState<{ text: string; from: "form" | "google" } | null>(null);

  async function send(body: Record<string, unknown>, google?: GoogleProfile) {
    const from = google ? "google" : "form";
    setBusy(from);
    setError(null);
    const r = await fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "signup", source: "signup", ...body, googleCredential: google?.credential }),
    }).catch(() => null);
    const j = r ? ((await r.json().catch(() => ({}))) as { error?: string }) : { error: "No connection. Please try again." };
    setBusy(null);
    if (r?.ok) setDone({ first: String(body.name ?? "").split(" ")[0], whatsapp: !!String(body.phone ?? "").trim() });
    else setError({ text: j.error ?? "Something went wrong. Please try again.", from });
  }

  if (done)
    return (
      <div role="status" className="rounded-3xl border border-line bg-surface p-8 shadow-card">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-ok-soft text-ok"><Check size={24} strokeWidth={3} /></span>
        <h2 className="mt-5 font-display text-[28px] font-semibold tracking-[-0.03em]">Thanks{done.first ? `, ${done.first}` : ""}! You&apos;re in.</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">We&apos;ll {done.whatsapp ? "message you on WhatsApp" : "email you"} within 2 working days to set up your workspace and connect your number.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14.5px] font-semibold text-white hover:bg-[#2b271f]">Back to home <ArrowRight size={15} /></Link>
        </div>
      </div>
    );

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
      {GOOGLE_CLIENT_ID && (
        <div className="mb-6">
          <p className="mb-3 text-center text-[13.5px] font-semibold text-ink-2">Sign up in one tap</p>
          <div className="flex justify-center">
            {busy === "google" ? (
              <p className="flex h-10 items-center gap-2 text-[14px] font-semibold text-ink-2"><Loader2 size={15} className="animate-spin" /> Creating your request…</p>
            ) : (
              <GoogleButton text="signup_with" onSignIn={(p) => send({ name: p.name, email: p.email, consent: true }, p)} width={340} />
            )}
          </div>
          <p className="mt-2 text-center text-[12px] text-ink-3">
            By continuing with Google you agree to the <Link href="/terms" className="underline underline-offset-2">Terms</Link> and <Link href="/privacy" className="underline underline-offset-2">Privacy Policy</Link>.
          </p>
          {error?.from === "google" && <p role="alert" className={`mt-3 ${errorBox}`}>{error.text}</p>}
          <div className="mt-6 flex items-center gap-3 text-[12.5px] font-medium text-ink-3"><span className="h-px flex-1 bg-line" />or type your details<span className="h-px flex-1 bg-line" /></div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          send({
            name: f.get("name"),
            business: f.get("business"),
            email: f.get("email"),
            phone: f.get("phone"),
            city: f.get("city"),
            category: f.get("category"),
            channels: f.getAll("channels"),
            volume: f.get("volume"),
            message: f.get("message"),
            consent: f.get("consent") === "on",
            website: f.get("website"),
          });
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="su-name">Your name</label><input id="su-name" name="name" required maxLength={100} autoComplete="name" className={input} /></div>
          <div><label className={label} htmlFor="su-biz">Business name</label><input id="su-biz" name="business" required maxLength={120} autoComplete="organization" className={input} /></div>
          <div><label className={label} htmlFor="su-email">Email</label><input id="su-email" name="email" type="email" required maxLength={200} autoComplete="email" className={input} /></div>
          <div><label className={label} htmlFor="su-phone">WhatsApp number {optional}</label><input id="su-phone" name="phone" type="tel" inputMode="tel" pattern="[0-9+ \-]{10,18}" placeholder="98765 43210" autoComplete="tel" className={input} /></div>
          <div><label className={label} htmlFor="su-city">City {optional}</label><input id="su-city" name="city" maxLength={80} autoComplete="address-level2" className={input} /></div>
          <div><label className={label} htmlFor="su-cat">What do you sell? {optional}</label><input id="su-cat" name="category" maxLength={80} placeholder="e.g. custom gift hampers" className={input} /></div>
        </div>

        <fieldset className="mt-5">
          <legend className={label}>Where do customers message you?</legend>
          <div className="flex flex-wrap gap-2">
            {CHANNELS.map((c) => (
              <label key={c} className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[14px] has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white">
                <input type="checkbox" name="channels" value={c} defaultChecked={c === "WhatsApp"} className="sr-only" /> {c}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className={label}>Custom orders per month</legend>
          <div className="flex flex-wrap gap-2">
            {VOLUMES.map((v) => (
              <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[14px] has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white">
                <input type="radio" name="volume" value={v} className="sr-only" /> {v}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-5">
          <label className={label} htmlFor="su-msg">What takes most of your time today? {optional}</label>
          <textarea id="su-msg" name="message" rows={3} maxLength={1500} className={`${input} h-auto py-2.5`} placeholder="e.g. replying to price enquiries, chasing payments, tracking deliveries" />
        </div>

        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />

        <label className="mt-5 flex items-start gap-2.5 text-[13.5px] text-ink-2">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]" />
          <span>I agree to the <Link href="/terms" className="font-semibold text-ink underline underline-offset-2">Terms</Link> and <Link href="/privacy" className="font-semibold text-ink underline underline-offset-2">Privacy Policy</Link>, and to Docket contacting me by email or WhatsApp about my account.</span>
        </label>

        {error?.from === "form" && <p role="alert" className={`mt-4 ${errorBox}`}>{error.text}</p>}

        <button type="submit" disabled={!!busy} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[15.5px] font-semibold text-white transition hover:bg-accent-ink active:scale-[0.99] disabled:opacity-70">
          {busy === "form" ? <Loader2 size={17} className="animate-spin" /> : null} Create my workspace {busy !== "form" && <ArrowRight size={16} />}
        </button>
      </form>
    </div>
  );
}
