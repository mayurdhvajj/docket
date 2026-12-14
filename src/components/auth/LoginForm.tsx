"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { LogoMark } from "@/components/Logo";

export function LoginForm() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const next = params.get("next");
  const dest = next && next.startsWith("/app") ? next : "/app";

  return (
    <form
      className="w-full max-w-[360px] rounded-2xl border border-line bg-surface p-6 shadow-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const r = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        if (r.ok) {
          window.location.assign(dest); // full load so the live store starts fresh with the new session
          return;
        }
        setBusy(false);
        setError(j.error ?? "Could not log in");
      }}
    >
      <div className="mb-5 flex items-center gap-2.5">
        <LogoMark size={32} />
        <div className="leading-tight">
          <p className="font-display text-[18px] font-semibold">Docket</p>
          <p className="text-[12px] text-ink-3">Log in to your workspace</p>
        </div>
      </div>
      <label className="block text-[12px] font-semibold text-ink-2" htmlFor="pw">Owner password</label>
      <div className="relative mt-1">
        <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input id="pw" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} className="h-10 w-full rounded-lg border border-line bg-bg pl-8 pr-3 text-[14px] outline-none focus:border-ink/30 focus:bg-surface" />
      </div>
      {error && <p className="mt-2 text-[12.5px] text-bad" role="alert">{error}</p>}
      <button type="submit" disabled={busy || !password} className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink text-[14px] font-semibold text-white disabled:opacity-50">
        {busy && <Loader2 size={15} className="animate-spin" />} Log in
      </button>
      <p className="mt-4 text-center text-[12px] text-ink-3">
        No workspace yet? <Link href="/signup" className="font-semibold text-accent-ink hover:underline">Sign up</Link> · <Link href="/" className="hover:underline">Home</Link>
      </p>
    </form>
  );
}
