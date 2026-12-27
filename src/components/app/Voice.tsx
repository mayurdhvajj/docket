"use client";

// Talk to Docket: a full-screen voice assistant. Speak, hear the answer, see it written with links to the orders. Loaded only when it's opened.

import { Mic, MicOff, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { cx } from "@/components/landing/styles";
import { LogoMark } from "@/components/Logo";
import { Working } from "@/components/Working";
import { startCall, type Call, type CallState } from "@/lib/call";
import { api } from "@/lib/client";
import { NEXT, STAGE_LABEL, type Ready } from "@/lib/orders";
import { act, Tag } from "./bits";
import { useTr } from "./Frame";

type Started = { url: string; code: string; seconds: number; facts: string; waiting: { chat: string; who: string; what: string }[]; people: { number: number; chat: string; customer: string }[] };
type Turn = { role: "user" | "assistant"; text: string };
const DOING: Record<CallState, string> = { asking: "Allow the microphone to start", connecting: "Getting your shop ready…", listening: "I'm listening", looking: "Looking it up…", speaking: "Tap to interrupt" };
const TRY = ["Who should I reply to?", "Which payments are pending?", "What is due this week?"];

/** "order 1003" becomes a link with the customer's name. The name is added here, on the owner's screen. The assistant never gets it. */
function Said({ text, people }: { text: string; people: Started["people"] }) {
  return <>{text.split(/((?:orders?\s+|#)\d{3,7}|(?<=\D)\d{4}(?!\d))/gi).map((part, i) => {
    const o = people.find((x) => String(x.number) === /\d+$/.exec(part)?.[0]);
    return i % 2 && o ? <Link key={i} href={`/inbox?c=${o.chat}`} className="font-medium underline decoration-accent underline-offset-4">{part} ({o.customer})</Link> : part;
  })}</>;
}

export default function Voice({ onClose }: { onClose: () => void }) {
  const tr = useTr();
  const [state, setState] = useState<CallState | null>("connecting");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [shop, setShop] = useState<Pick<Started, "waiting" | "people">>({ waiting: [], people: [] });
  const [problem, setProblem] = useState("");
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState<{ orders: Ready[]; none: boolean } | null>(null), asked = useRef(0);
  const starting = state === "asking" || state === "connecting";
  const call = useRef<Call | null>(null), gone = useRef(false), ring = useRef<HTMLSpanElement>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);

  /** When the owner asks for something to be done, its button appears. Only a tap does it. */
  async function prepare(said: string) {
    if (said.length < 4) return;
    const mine = ++asked.current;
    try { const r = await api<{ orders: Ready[]; none: boolean }>("/api/voice/ready", "POST", { said }); if (!gone.current && mine === asked.current && (r.orders.length || r.none)) setReady(r); } catch { /* the call goes on without it */ }
  }
  async function start() {
    setProblem(""); setReady(null); setMuted(false); setState("connecting");
    const c = await startCall(async () => { const s = await api<Started>("/api/voice/start", "POST"); if (!gone.current) setShop({ waiting: s.waiting, people: s.people }); return s; }, {
      onState: (s) => { if (!gone.current) setState(s); },
      onSaid: (t) => { if (!gone.current) setTurns((all) => [...all, t]); if (t.role === "user" && !gone.current) void prepare(t.text); },
      onEnd: (p) => { if (gone.current) return; setState(null); if (p) setProblem(p); },
    });
    call.current = c;
    if (gone.current) c.stop(); // closed while the browser was asking for the microphone
  }
  const begin = useEffectEvent(() => void start()), close = useEffectEvent(onClose);
  useEffect(() => {
    gone.current = false;
    box.current?.focus();
    const t = setTimeout(begin), key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    return () => { gone.current = true; clearTimeout(t); window.removeEventListener("keydown", key); call.current?.stop(); };
  }, []);
  // The ring follows whoever is speaking.
  useEffect(() => {
    if (!state || starting) return;
    let id = 0, size = 0;
    const draw = () => { size += ((call.current?.level() ?? 0) - size) * 0.25; if (ring.current) ring.current.style.transform = `scale(${1 + size * 0.45})`; id = requestAnimationFrame(draw); };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [state, starting]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [turns]);

  const press = () => { if (!state) void start(); else if (state === "speaking") call.current?.hush(); };
  const doing = !state ? "Tap to talk again" : muted && state === "listening" ? "Microphone off" : DOING[state];
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={tr("Talk to Docket")} onClick={(e) => { if ((e.target as Element).closest("a")) onClose(); }} className="fixed inset-0 z-50 flex flex-col bg-bg pb-[env(safe-area-inset-bottom)] outline-none">
      <div className="flex shrink-0 items-center justify-between px-4 py-3 md:px-6">
        <span className="flex items-center gap-2 text-[15px] font-semibold"><LogoMark size={24} />{tr("Talk to Docket")}</span>
        <button type="button" onClick={onClose} aria-label={tr("Close")} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface hover:border-ink/30"><X size={18} aria-hidden /></button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-end py-4">
          {!turns.length && <div className="my-auto text-center"><p className="font-display text-[24px] font-semibold tracking-[-0.02em] sm:text-[28px]">{tr("Ask about your shop")}</p><ul className="mt-3 space-y-1 text-[16px] text-ink-3">{TRY.map((t) => <li key={t}>“{tr(t)}”</li>)}</ul></div>}
          <ol aria-live="polite" className="space-y-4">
            {turns.map((t, i) => <li key={i} className={t.role === "user" ? "text-[15.5px] text-ink-3" : cx("leading-relaxed [overflow-wrap:anywhere]", i === turns.length - 1 ? "text-[20px] sm:text-[22px]" : "text-[17px] text-ink-2")}>{t.role === "user" ? <><span className="sr-only">{tr("You:")}{" "}</span>{t.text}</> : <Said text={t.text} people={shop.people} />}</li>)}
          </ol>
          <div ref={end} />
        </div>
      </div>

      <div className="shrink-0 px-5 pb-6 pt-2 text-center">
        {problem && <p role="alert" className="mx-auto mb-3 max-w-md text-[14.5px] text-bad">{tr(problem)}</p>}
        <div className="flex items-center justify-center gap-7">
          <button type="button" aria-pressed={muted} aria-label={muted ? tr("Turn the microphone on") : tr("Turn the microphone off")} disabled={!state || starting} onClick={() => { call.current?.mute(!muted); setMuted(!muted); }} className={cx("grid h-12 w-12 place-items-center rounded-full border disabled:opacity-40", muted ? "border-ink bg-ink text-white" : "border-line bg-surface")}>{muted ? <MicOff size={19} aria-hidden /> : <Mic size={19} aria-hidden />}</button>
          <span className="relative grid h-32 w-32 place-items-center">
            <span ref={ring} aria-hidden className="absolute inset-2 rounded-full bg-accent-soft motion-reduce:!transform-none" />
            <button type="button" onClick={press} aria-label={!state ? tr("Talk again") : state === "speaking" ? tr("Interrupt") : tr(doing)} className={cx("relative grid h-24 w-24 place-items-center rounded-full text-white transition-colors", !state || starting ? "bg-ink-3" : "bg-accent")}><Mic size={34} aria-hidden /></button>
          </span>
          <button type="button" onClick={onClose} aria-label={tr("End")} className="grid h-12 w-12 place-items-center rounded-full border border-line bg-surface"><X size={19} aria-hidden /></button>
        </div>
        <p role="status" className="mt-2 text-[15px] font-medium">{tr(doing)}</p>
        {ready && (
          <section aria-label={tr("Ready for your tap")} aria-live="polite" className="mx-auto mt-4 max-w-md rounded-2xl border border-accent bg-surface p-3 text-left">
            {ready.none ? <p className="text-center text-[14.5px] text-ink-2">{tr("No order is waiting for that.")}</p> : <>
              <p className="px-1 text-[13px] text-ink-3">{tr("Ready for your tap")}</p>
              <ul className="divide-y divide-line-2">{ready.orders.map((o) => <Tap key={`${o.id}${o.to}`} order={o} />)}</ul>
            </>}
          </section>
        )}
        {!ready && shop.waiting.length > 0 && (
          <div className="mx-auto mt-4 max-w-2xl">
            <p className="mb-2 text-[13px] text-ink-3">{tr("Waiting for you")}</p>
            <ul className="flex justify-center gap-2 max-sm:flex-col">{shop.waiting.slice(0, 3).map((w, i) => <li key={w.chat} className={cx("min-w-0 sm:flex-1", i > 1 && "max-sm:hidden")}><Link href={`/inbox?c=${w.chat}`} className={cx(act.line, "block rounded-xl px-3 py-2 text-left")}><b className="block truncate text-[14px] font-semibold">{w.who}</b><span className="block truncate text-[13px] text-ink-3">{tr(w.what)}</span></Link></li>)}</ul>
          </div>
        )}
        <p className="mt-4 text-[13px] text-ink-3">{tr("Your voice goes to Sarvam AI.")}{" "}<Link href="/ask" className="underline underline-offset-4">{tr("Type instead")}</Link></p>
      </div>
    </div>
  );
}

/** One order the owner asked about, with the button that does it. */
function Tap({ order: o }: { order: Ready }) {
  const tr = useTr();
  const [state, setState] = useState<"" | "saving" | "done">(""), [error, setError] = useState("");
  async function move() {
    setState("saving"); setError("");
    try { await api(`/api/orders/${o.id}`, "PATCH", { status: o.to }); setState("done"); } catch (e) { setState(""); setError((e as Error).message); }
  }
  return (
    <li className="px-1 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0"><b className="block truncate text-[15px] font-semibold">{tr(`Order #${o.number}`)}, {o.customer}</b><span className="block truncate text-[13.5px] text-ink-3">{o.what}</span></span>
        {state === "done" ? <Tag tone="ok">{tr(STAGE_LABEL[o.to!])}</Tag>
          : o.to ? <button type="button" onClick={move} disabled={!!state} className={cx(act.base, act.accent, "shrink-0")}>{state ? <Working>{tr("Saving…")}</Working> : tr(NEXT[o.to]!)}</button>
          : <Link href={`/inbox?c=${o.chat}`} className={cx(act.base, act.dark, "shrink-0")}>{tr("Open chat")}</Link>}
      </div>
      {error && <p role="alert" className="mt-1 text-[13.5px] text-bad">{tr(error)}</p>}
    </li>
  );
}
