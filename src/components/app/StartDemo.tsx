"use client";

import { useState } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { leaveTo } from "@/lib/leave";
import { keepLang, useTr } from "@/components/app/Frame";

export function StartDemo({ going }: { going: boolean }) {
  const tr = useTr();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/demo", { method: "POST" });
      if (r.ok) { if (tr.lang !== "en") keepLang(tr.lang); return leaveTo("/demo/play"); }
      setError(tr((await r.json().catch(() => null))?.error ?? "The demo couldn't start. Please try again."));
    } catch { setError(tr("Couldn't connect. Please try again.")); }
    setBusy(false);
  }
  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        {going && <button onClick={() => leaveTo("/demo/play")} className={cx(btn.base, btn.primary, btn.lg)}>{tr("Continue your demo")}</button>}
        <button onClick={start} disabled={busy} className={cx(btn.base, going ? btn.ghost : btn.primary, btn.lg, "disabled:opacity-60")}>{busy ? <Working>{tr("Opening your shop…")}</Working> : going ? tr("Start a new one") : tr("Start the demo")}</button>
      </div>
      {error && <p role="alert" className="mt-3 text-[15px] text-bad">{error}</p>}
    </div>
  );
}
