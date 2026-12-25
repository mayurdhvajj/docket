"use client";

import { Mic, MicOff, Phone, PhoneOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { startCall, type Call, type CallState } from "@/lib/call";
import { api } from "@/lib/client";
import { Shell } from "./Shell";

type Reply = { answer: string; orders: { number: number; chat: string; customer: string }[] };
type Turn = { role: "user" | "assistant"; content: string; orders?: Reply["orders"] };
const TRY = ["Which payments are still pending?", "What is due this week?", "How much did I confirm this month, and at what margin?", "Can I take five more orders on Saturday?"];

/** "#1003" becomes a link to that customer's chat. */
function Answer({ t }: { t: Turn }) {
  return <p className="whitespace-pre-wrap text-[16px] leading-relaxed [overflow-wrap:anywhere]">{t.content.split(/(#\d{3,7})/g).map((part, i) => {
    const o = t.orders?.find((x) => `#${x.number}` === part);
    return o ? <Link key={i} href={`/inbox?c=${o.chat}`} className="font-medium underline underline-offset-4">{part} {o.customer}</Link> : part;
  })}</p>;
}

const DOING: Record<CallState, string> = { connecting: "Connecting…", listening: "Listening. Ask your question", looking: "Looking it up…", speaking: "Docket is speaking" };

/** A spoken conversation. What is said also appears in the list above. */
function Talk({ onSaid, onError, onBusy }: { onSaid: (t: Turn) => void; onError: (text: string) => void; onBusy: (on: boolean) => void }) {
  const [state, setState] = useState<CallState | null>(null);
  const [muted, setMuted] = useState(false);
  const call = useRef<Call | null>(null), gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; call.current?.stop(); }; }, []);

  async function start() {
    onError("");
    setMuted(false);
    onBusy(true);
    const c = await startCall(() => api<{ url: string; code: string; seconds: number }>("/api/voice/start", "POST"), {
      onState: (s) => { if (!gone.current) setState(s); },
      onSaid: ({ role, text }) => { if (!gone.current) onSaid({ role, content: text }); },
      onEnd: (problem) => { if (gone.current) return; setState(null); onBusy(false); if (problem) onError(problem); },
    });
    call.current = c;
    // They may have left while the browser was asking for the microphone.
    if (gone.current) c.stop();
  }
  if (!state) return (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" onClick={start} className={cx(btn.base, btn.ghost, btn.md)}><Phone size={17} aria-hidden />Talk to Docket</button>
      <p className="text-[13.5px] leading-snug text-ink-3">Ask out loud and hear the answer. Your voice goes to Sarvam AI.</p>
    </div>
  );
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-bg px-4 py-2.5">
      <p role="status" className="min-w-0 flex-1 text-[15px] font-medium">{muted && state === "listening" ? "Muted" : DOING[state]}</p>
      <button type="button" aria-pressed={muted} onClick={() => { call.current?.mute(!muted); setMuted(!muted); }} disabled={state === "connecting"} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[14px] disabled:opacity-50">{muted ? <><Mic size={16} aria-hidden />Unmute</> : <><MicOff size={16} aria-hidden />Mute</>}</button>
      <button type="button" onClick={() => call.current?.stop()} disabled={state === "connecting"} className="inline-flex h-10 items-center gap-2 rounded-full bg-bad px-4 text-[14px] text-white disabled:opacity-50"><PhoneOff size={16} aria-hidden />End call</button>
    </div>
  );
}

export function Ask({ business, on, talk }: { business: string; on: boolean; /** The voice agent is set up. */ talk: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [calling, setCalling] = useState(false);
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
    <Shell business={business} title="Ask Docket" sub="Your orders, payments, margins and workload, in any language">
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
          <div className="mx-auto max-w-3xl">
            <p className="text-[15.5px] text-ink-2">Ask about your orders, payments, margins or workload, in any language. Docket looks it up and counts it. It can&apos;t change anything from here.</p>
            {!on && <p className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-[15px] text-warn">AI help is off. <Link href="/rules" className="underline underline-offset-4">Turn it on in Rules &amp; automation</Link> to ask questions.</p>}
            {on && !turns.length && <ul className="mt-5 grid gap-2 sm:grid-cols-2">{TRY.map((q) => <li key={q}><button onClick={() => ask(q)} className="h-full w-full rounded-xl border border-line bg-surface px-4 py-3 text-left text-[15px] leading-snug hover:border-ink/30">{q}</button></li>)}</ul>}
            <ol aria-live="polite" className="mt-6 space-y-5">
              {turns.map((t, i) => <li key={i} className={t.role === "user" ? "flex justify-end" : ""}>{t.role === "user" ? <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-bg-2 px-4 py-2.5 text-[16px] leading-snug">{t.content}</p> : <Answer t={t} />}</li>)}
              {busy && <li className="text-[15px] text-ink-3">Looking it up…</li>}
            </ol>
            <div ref={end} className="h-2" />
          </div>
        </div>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(text); }} className="shrink-0 border-t border-line bg-surface px-3 py-3 md:px-6">
          <div className="mx-auto max-w-3xl">
            {error && <p role="alert" className="mb-2 text-[14px] text-bad">{error}</p>}
            {talk && on && <Talk onSaid={(t) => setTurns((all) => [...all, t])} onError={setError} onBusy={setCalling} />}
            <div className="flex items-end gap-2">
              <label htmlFor="ask" className="sr-only">Your question</label>
              <textarea id="ask" rows={1} maxLength={2000} value={text} disabled={!on || calling} placeholder={calling ? "On a call" : "Ask a question"} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }} className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-2.5 text-[16px] leading-snug" />
              <button disabled={!on || busy || calling || !text.trim()} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>Asking…</Working> : "Ask"}</button>
            </div>
          </div>
        </form>
      </main>
    </Shell>
  );
}
