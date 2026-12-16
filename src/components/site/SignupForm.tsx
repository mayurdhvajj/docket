"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { GOOGLE_CLIENT_ID, GoogleButton, GoogleChip, type GoogleProfile } from "./GoogleButton";

const CHANNELS = ["WhatsApp", "Instagram", "Email", "Website"];
const VOLUMES = ["Under 20", "20–100", "100–500", "500+"];

const input = "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-4 focus:ring-ink/5";
const label = "mb-1.5 block text-[13px] font-semibold text-ink-2";

export function SignupForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ first: string; whatsapp: boolean } | null>(null);
  const [error, setError] = useState("");
  const [google, setGoogle] = useState<GoogleProfile | null>(null);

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
    <form
      className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        const body = {
          kind: "signup",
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
          googleCredential: google?.credential,
          source: "signup",
        };
        const r = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
        const j = r ? ((await r.json().catch(() => ({}))) as { error?: string }) : { error: "No connection. Please try again." };
        setBusy(false);
        if (r?.ok) setDone({ first: String(body.name || google?.name || "").split(" ")[0], whatsapp: !!String(body.phone ?? "").trim() });
        else {
          setError(j.error ?? "Something went wrong. Please try again.");
          if (google && j.error?.startsWith("Google")) setGoogle(null);
        }
      }}
    >
      {GOOGLE_CLIENT_ID && (
        <div className="mb-6">
          {google ? (
            <GoogleChip profile={google} onClear={() => setGoogle(null)} />
          ) : (
            <>
              <GoogleButton text="signup_with" onSignIn={setGoogle} width={340} />
              <p className="mt-2 text-center text-[12.5px] text-ink-3">One tap is enough. The details below become optional.</p>
            </>
          )}
          <div className="mt-6 flex items-center gap-3 text-[12px] text-ink-3"><span className="h-px flex-1 bg-line" />{google ? "add more details if you like" : "or type your details"}<span className="h-px flex-1 bg-line" /></div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={label} htmlFor="su-name">Your name</label><input key={`n-${google?.email ?? ""}`} id="su-name" name="name" required={!google} maxLength={100} autoComplete="name" defaultValue={google?.name ?? ""} className={input} /></div>
        <div><label className={label} htmlFor="su-biz">Business name{google && <span className="font-normal text-ink-3"> (optional)</span>}</label><input id="su-biz" name="business" required={!google} maxLength={120} autoComplete="organization" className={input} /></div>
        <div><label className={label} htmlFor="su-email">Email{google && <span className="ml-1.5 font-normal text-ok">· verified by Google</span>}</label><input key={`e-${google?.email ?? ""}`} id="su-email" name="email" type="email" required autoComplete="email" defaultValue={google?.email ?? ""} readOnly={!!google} className={`${input} ${google ? "bg-bg-2 text-ink-2" : ""}`} /></div>
        <div><label className={label} htmlFor="su-phone">WhatsApp number{google && <span className="font-normal text-ink-3"> (optional)</span>}</label><input id="su-phone" name="phone" type="tel" required={!google} inputMode="tel" pattern="[0-9+ \-]{10,18}" placeholder="98765 43210" autoComplete="tel" className={input} /></div>
        <div><label className={label} htmlFor="su-city">City</label><input id="su-city" name="city" maxLength={80} autoComplete="address-level2" className={input} /></div>
        <div>
          <label className={label} htmlFor="su-cat">What do you sell? <span className="font-normal text-ink-3">(optional)</span></label>
          <input id="su-cat" name="category" maxLength={80} placeholder="e.g. custom gift hampers" className={input} />
        </div>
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
        <label className={label} htmlFor="su-msg">What takes most of your time today? <span className="font-normal text-ink-3">(optional)</span></label>
        <textarea id="su-msg" name="message" rows={3} maxLength={1500} className={`${input} h-auto py-2.5`} placeholder="e.g. replying to price enquiries, chasing payments, tracking deliveries" />
      </div>

      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />

      <label className="mt-5 flex items-start gap-2.5 text-[13.5px] text-ink-2">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]" />
        <span>I agree to the <Link href="/terms" className="font-semibold text-ink underline underline-offset-2">Terms</Link> and <Link href="/privacy" className="font-semibold text-ink underline underline-offset-2">Privacy Policy</Link>, and to Docket contacting me on WhatsApp and email about my account.</span>
      </label>

      {error && <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-4 py-2.5 text-[14px] font-medium text-bad">{error}</p>}

      <button type="submit" disabled={busy} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[15.5px] font-semibold text-white transition hover:bg-accent-ink active:scale-[0.99] disabled:opacity-70">
        {busy ? <Loader2 size={17} className="animate-spin" /> : null} Create my workspace {!busy && <ArrowRight size={16} />}
      </button>
    </form>
  );
}
