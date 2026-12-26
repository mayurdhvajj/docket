"use client";

import { Mic } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api } from "@/lib/client";
import { openTalk, Shell } from "./Shell";
import { useTr } from "./Frame";

type Reply = { answer: string; orders: { number: number; chat: string; customer: string }[] };
type Turn = { role: "user" | "assistant"; content: string; orders?: Reply["orders"] };
const TRY = ["Who should I reply to first?", "Which payments are still pending?", "What is due this week?", "How much did I confirm this month, and at what margin?"];

/** "#1003" becomes a link to that customer's chat. */
function Answer({ t }: { t: Turn }) {
  return <p className="whitespace-pre-wrap text-[16px] leading-relaxed [overflow-wrap:anywhere]">{t.content.split(/(#\d{3,7})/g).map((part, i) => {
    const o = t.orders?.find((x) => `#${x.number}` === part);
    return o ? <Link key={i} href={`/inbox?c=${o.chat}`} className="font-medium underline underline-offset-4">{part} {o.customer}</Link> : part;
  })}</p>;
}

export function Ask({ business, on, talk }: { business: string; on: boolean; /** The voice agent is set up. */ talk: boolean }) {
  const tr = useTr();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [turns, busy]);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question.trim() }];
    setTurns(next);
    setText("");
    setError("");
    setBusy(true);
    try {
      const r = await api<Reply>("/api/ask", "POST", { turns: next.slice(-9).map(({ role, content }) => ({ role, content })) });
      setTurns([...next, { role: "assistant", content: r.answer, orders: r.orders }]);
    } catch (e) {
      setError((e as Error).message);
      setTurns(turns);
      setText(question);
    }
    setBusy(false);
  }

  // A question typed in the bar at the top of any screen.
  const handed = useEffectEvent(() => {
    const q = sessionStorage.getItem("docket-ask");
    sessionStorage.removeItem("docket-ask");
    if (q && on) void ask(q); else if (q) setText(q);
  });
  useEffect(() => {
    const go = () => handed();
    const t = setTimeout(go);
    window.addEventListener("docket-ask", go);
    return () => { clearTimeout(t); window.removeEventListener("docket-ask", go); };
  }, []);

  return (
    <Shell business={business} title={tr("Ask Docket")} sub={tr("Your orders, payments, margins and workload, in any language")}>
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
          <div className="mx-auto max-w-3xl">
            <p className="text-[15.5px] text-ink-2">{tr("Ask who is waiting for a reply, or about your orders, payments, margins or workload, in any language. Docket looks it up and counts it. It can't change anything from here.")}</p>
            {!on && <p className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-[15px] text-warn">{tr("AI help is off.")}{" "}<Link href="/rules" className="underline underline-offset-4">{tr("Turn it on in Rules & automation")}</Link></p>}
            {on && !turns.length && <ul className="mt-5 grid gap-2 sm:grid-cols-2">{TRY.map((q) => <li key={q}><button onClick={() => ask(tr(q))} className="h-full w-full rounded-xl border border-line bg-surface px-4 py-3 text-left text-[15px] leading-snug hover:border-ink/30">{tr(q)}</button></li>)}</ul>}
            <ol aria-live="polite" className="mt-6 space-y-5">
              {turns.map((t, i) => <li key={i} className={t.role === "user" ? "flex justify-end" : ""}>{t.role === "user" ? <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-bg-2 px-4 py-2.5 text-[16px] leading-snug">{t.content}</p> : <Answer t={t} />}</li>)}
              {busy && <li className="text-[15px] text-ink-3">{tr("Looking it up…")}</li>}
            </ol>
            <div ref={end} className="h-2" />
          </div>
        </div>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(text); }} className="shrink-0 border-t border-line bg-surface px-3 py-3 md:px-6">
          <div className="mx-auto max-w-3xl">
            {error && <p role="alert" className="mb-2 text-[14px] text-bad">{tr(error)}</p>}
            {talk && on && <button type="button" onClick={openTalk} className={cx(btn.base, btn.ghost, btn.md, "mb-3")}><Mic size={17} aria-hidden />{tr("Talk to Docket instead")}</button>}
            <div className="flex items-end gap-2">
              <label htmlFor="ask" className="sr-only">{tr("Your question")}</label>
              <textarea id="ask" rows={1} maxLength={2000} value={text} disabled={!on} placeholder={tr("Ask a question")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }} className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-2.5 text-[16px] leading-snug" />
              <button disabled={!on || busy || !text.trim()} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Asking…")}</Working> : tr("Ask")}</button>
            </div>
          </div>
        </form>
      </main>
    </Shell>
  );
}
