"use client";

import { useState, type FormEvent } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { leaveTo } from "@/lib/leave";
import { keepLang, useTr } from "@/components/app/Frame";

export type Field = { name: string; label: string; type?: string; hint?: string; autoComplete?: string };

/** The login and setup forms: posts the fields as JSON, then opens the inbox. */
export function AccountForm({ action, fields, submit }: { action: string; fields: Field[]; submit: string }) {
  const tr = useTr();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(action, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
      if (res.ok) { if (tr.lang !== "en") keepLang(tr.lang); return leaveTo("/dashboard"); }
      setError(tr((await res.json().catch(() => null))?.error ?? "Something went wrong. Please try again."));
    } catch {
      setError(tr("Couldn't reach Docket. Check your connection and try again."));
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={onSubmit} className="mt-8 space-y-5">
      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="block text-[15px] font-medium">{f.label}</label>
          {f.hint && <p id={`${f.name}-hint`} className="mt-0.5 text-[14px] text-ink-3">{f.hint}</p>}
          <input
            id={f.name} name={f.name} type={f.type ?? "text"} required autoComplete={f.autoComplete ?? "off"}
            aria-describedby={f.hint ? `${f.name}-hint` : undefined}
            className="mt-2 h-12 w-full rounded-xl border border-line bg-surface px-4 text-[16px] outline-offset-0"
          />
        </div>
      ))}
      <p role="alert" className={cx("text-[15px] text-bad", !error && "hidden")}>{error}</p>
      <button disabled={busy} className={cx(btn.base, btn.primary, btn.lg, "w-full disabled:opacity-60")}>{busy ? <Working>{tr("One moment…")}</Working> : submit}</button>
    </form>
  );
}
