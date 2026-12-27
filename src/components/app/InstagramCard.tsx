"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api } from "@/lib/client";
import { act, panel } from "./bits";
import { useTr } from "./Frame";

type State = { can: boolean; account: string | null };

/** Connects the shop's Instagram. Only shows where the server has been given access to an account. */
export function InstagramCard() {
  const tr = useTr();
  const [s, setS] = useState<State | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { api<State>("/api/shop/instagram").then(setS, () => {}); }, []);
  if (!s?.can && !s?.account) return null;
  async function connect() {
    setBusy(true); setError("");
    try { setS(await api<State>("/api/shop/instagram", "POST")); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <section className={cx(panel, "p-4 md:p-5")}>
      <h2 className="text-[17px] font-medium">Instagram</h2>
      <p className="mt-0.5 max-w-3xl text-[14px] text-ink-2">{tr("Text messages from Instagram come to the same inbox as WhatsApp. To see photos and hear voice notes, open Instagram.")}</p>
      {s.account
        ? <p role="status" className="mt-3 flex items-center gap-1.5 text-[14px] text-ok"><Check size={15} aria-hidden />{tr("Instagram connected")}: @{s.account}</p>
        : <button type="button" onClick={connect} disabled={busy} className={cx(act.base, act.dark, "mt-3")}>{busy ? <Working>{tr("Checking…")}</Working> : tr("Connect Instagram")}</button>}
      {error && <p role="alert" className="mt-2 text-[14px] text-bad">{tr(error)}</p>}
    </section>
  );
}
