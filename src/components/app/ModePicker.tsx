"use client";

import { useState } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api } from "@/lib/client";
import { MODES, type Mode, type Settings } from "@/lib/desk";
import { useTr } from "./Frame";

/** Chooses how much Docket does on its own. */
export function ModePicker({ mode, canAi, onChange }: { mode: Mode; canAi: boolean; onChange: (m: Mode) => void }) {
  const tr = useTr();
  const [busy, setBusy] = useState<Mode | "">("");
  const [error, setError] = useState("");
  async function pick(m: Mode) {
    if (m === mode || busy) return;
    setBusy(m);
    setError("");
    try { onChange((await api<{ settings: Settings }>("/api/shop", "PATCH", { mode: m })).settings.mode); } catch (e) { setError((e as Error).message); }
    setBusy("");
  }
  if (!canAi) return <p className="mt-1 text-[14.5px] text-ink-2">{tr("Add SARVAM_API_KEY on the server to use AI help.")}</p>;
  return (
    <>
      <div role="radiogroup" aria-label={tr("How much Docket does on its own")} className="mt-3 grid gap-3 md:grid-cols-3">
        {(Object.keys(MODES) as (keyof typeof MODES)[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} disabled={!!busy} onClick={() => pick(k)} className={cx("flex flex-col justify-start rounded-xl border p-4 text-left", mode === k ? "border-ink bg-surface ring-1 ring-ink" : "border-line bg-bg hover:border-ink/30")}>
            <span className="flex w-full items-baseline justify-between gap-2"><b className="text-[16px] font-medium">{tr(MODES[k].name)}</b><span className="text-[13px] text-ink-3">{busy === k ? <Working>{tr("Saving…")}</Working> : tr(MODES[k].short)}</span></span>
            <span className="mt-1 block text-[14px] leading-snug text-ink-2">{tr(MODES[k].what)}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="max-w-2xl text-[13.5px] leading-snug text-ink-3">{tr("Chat text and voice notes are sent to Sarvam AI, without names or phone numbers. Your costs and margins never are, unless you ask about them in Ask Docket.")}</p>
        {mode !== "off" && <button type="button" onClick={() => pick("off")} disabled={!!busy} className={cx(btn.base, btn.ghost, "h-10 px-4 text-[14.5px]")}>{busy === "off" ? <Working>{tr("Turning off…")}</Working> : tr("Turn AI off")}</button>}
      </div>
      {error && <p role="alert" className="mt-2 text-[14px] text-bad">{tr(error)}</p>}
    </>
  );
}
