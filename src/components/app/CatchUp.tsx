"use client";

import Link from "next/link";
import { useState } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api } from "@/lib/client";
import { plural } from "@/lib/format";
import { act, panel } from "./bits";
import { useTr } from "./Frame";

type Step = { chat: string; who: string; number: number | null; title: string; why: string; message: string; open: boolean };
type Found = { steps: Step[]; left: number; by: "agent" | "docket" };

/** One thing to do: read why, change the words if needed, and send. */
function Todo({ s }: { s: Step }) {
  const tr = useTr();
  const [text, setText] = useState(s.message);
  const [id] = useState(() => crypto.randomUUID()); // the same id on every try, so a second press can't send it twice
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const [error, setError] = useState("");
  async function send() {
    setState("busy"); setError("");
    try { await api(`/api/inbox/${s.chat}`, "POST", { messageId: id, text }); setState("sent"); } catch (e) { setError((e as Error).message); setState(""); }
  }
  const chat = <Link href={`/inbox?c=${s.chat}`} className={cx(act.base, act.line)}>{tr("Open chat")}</Link>;
  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-line-2 bg-bg p-3.5">
      <p className="truncate text-[13px] text-ink-3">{s.who}{s.number ? tr(`, order #${s.number}`) : ""}</p>
      <h3 className="mt-0.5 text-[15.5px] font-semibold leading-snug">{tr(s.title)}</h3>
      <p className="mt-1 text-[14px] leading-snug text-ink-2 [overflow-wrap:anywhere]">{tr(s.why)}</p>
      <div className="pt-3">
        {state === "sent" ? <p role="status" className="text-[14.5px] font-medium text-ok">{tr("Sent")}</p> : s.message ? <>
          <textarea aria-label={tr(`Message to ${s.who}`)} rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-[14.5px] leading-snug" />
          <div className="mt-2 flex flex-wrap gap-2">{s.open && <button type="button" onClick={send} disabled={state === "busy" || !text.trim()} className={cx(act.base, act.dark)}>{state === "busy" ? <Working>{tr("Sending…")}</Working> : tr("Send")}</button>}{chat}</div>
          {!s.open && <p className="mt-2 text-[13px] leading-snug text-ink-3">{tr("They last wrote over 24 hours ago, so WhatsApp needs one of your approved templates. Open the chat to send one.")}</p>}
        </> : chat}
        {error && <p role="alert" className="mt-2 text-[13.5px] text-bad">{tr(error)}</p>}
      </div>
    </li>
  );
}

/** Goes through everything the owner has put off and shows the three things to do first. */
export function CatchUp() {
  const tr = useTr();
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function look() {
    setBusy(true); setError("");
    try { setFound(await api<Found>("/api/catchup", "POST")); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <section aria-label={tr("Catch up")} className={cx(panel, "p-4")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60"><h2 className="text-[15.5px] font-semibold">{tr("Catch up")}</h2><p className="text-[14px] leading-snug text-ink-3">{found ? (found.steps.length ? tr(`Start with ${found.steps.length === 1 ? "this" : `these ${found.steps.length}`}.${found.left ? ` ${plural(found.left, "more thing")} can wait.` : ""}`) : tr("You're all caught up. Nothing is waiting.")) : tr("Docket reads what's waiting, picks the three things to do first, and writes the messages. You check and send.")}</p></div>
        <button type="button" onClick={look} disabled={busy} className={cx(act.base, found ? act.line : act.accent, "max-sm:w-full")}>{busy ? <Working>{tr("Reading your chats…")}</Working> : found ? tr("Check again") : tr("What should I do first?")}</button>
      </div>
      {error && <p role="alert" className="mt-3 text-[14px] text-bad">{tr(error)}</p>}
      {!!found?.steps.length && <ul className="mt-3.5 grid gap-3 lg:grid-cols-3">{found.steps.map((s, i) => <Todo key={`${s.chat}${s.title}${i}`} s={s} />)}</ul>}
    </section>
  );
}
