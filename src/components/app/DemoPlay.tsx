"use client";

import { Camera, Loader2, Mic, Send, Square } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { cx } from "@/components/landing/styles";
import { api, dueDay, usePoll } from "@/lib/client";
import { shrink, useRecorder } from "@/lib/media";
import { MODES, type Mode } from "@/lib/desk";
import { sitePath } from "@/lib/tr";
import { GUIDE, ORDER_STEPS, guideStep, type OwnerStep } from "@/lib/guide";
import type { MessageItem, Thread } from "@/lib/inbox";
import { inr } from "@/lib/format";
import { missing, STAGE_LABEL, summary } from "@/lib/orders";
import { act, Tag } from "./bits";
import { useFrame, useTr } from "./Frame";
import { Waiting } from "./Inbox";
import { OrderPanel } from "./OrderPanel";
import { Shell, openTalk } from "./Shell";

const VOICE_SECONDS = 20;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** What a customer might say next, so there's always something to press. */
function ideas(t: Thread | null, due: string, sells: string[]): string[] {
  const o = t?.order;
  if (!o && sells.length) {
    const [a, b = a, c = b] = sells;
    return [`Hi, I need 5 ${a} by ${due}`, `मुझे 2 ${b} चाहिए, कितने का होगा?`, `What is the price of ${c}?`];
  }
  if (!o) return [`Hi, I need 20 printed mugs by ${due}`, "मुझे 2 किलो का फोटो केक चाहिए, कितने का होगा?", "50 keychain joiye che, logo sathe. Bhav shu thase?"];
  if (o.status === "quoted") return t.quote?.discount ? ["Yes, please go ahead", "Can you do it any faster?"] : ["Can you do a little less?", "Yes, please go ahead"];
  if (o.status === "confirmed") return ["Payment done, please check", "What if the print is wrong?", "The print is bad, I want a refund"];
  const need = missing(o);
  return [need.includes("delivery date") && need.includes("address") ? `By ${due}, to 15 MG Road, Pune 411001` : need.includes("delivery date") ? `By ${due} please` : need.includes("address") ? "Deliver to 15 MG Road, Pune 411001" : "How much will it be?", "Do you deliver to Pune?"];
}

/** The visitor plays the customer on the left. The shop's side, built from the real app, is on the right. */
export function DemoPlay({ business, chat, due, sells }: { business: string; chat: string; due: string; sells: string[] }) {
  const tr = useTr();
  const [thread, setThread] = useState<Thread | null>(null);
  const [now, setNow] = useState(0);
  const [offline, setOffline] = useState("");
  const [error, setError] = useState("");
  const [side, setSide] = useState<"customer" | "shop">("customer");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<Mode | "">("");
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try { setThread(await api<Thread>(`/api/inbox/${chat}`)); setNow(Date.now()); setOffline(""); } catch (e) { setOffline((e as Error).message); }
  }, [chat]);
  usePoll(load, 2000);

  // Which owner steps are done. Kept for this visit, because Catch up opens another page.
  const { talk } = useFrame(), kept = `docket-guide-${chat}`;
  const [done, setDone] = useState<OwnerStep[]>(() => { try { return JSON.parse(sessionStorage.getItem(kept) ?? "[]"); } catch { return []; } });
  const finish = useCallback((s: OwnerStep) => setDone((all) => { const next = all.includes(s) ? all : [...all, s]; try { sessionStorage.setItem(kept, JSON.stringify(next)); } catch {} return next; }), [kept]);
  const step = guideStep(thread, talk ? done : ["talk", ...done]);
  const messages = thread?.messages ?? [], last = messages.at(-1);
  const waiting = last?.direction === "in" && !thread!.draft && thread!.ai && !thread!.paused && now - Date.parse(last.received_at) < 60_000;
  const stage = thread?.order?.status, priced = thread?.quote?.total;
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [last?.id, waiting, side, stage, priced]);

  async function say(body: string | Blob) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/demo/say", { method: "POST", headers: { "content-type": typeof body === "string" ? "application/json" : body.type }, body: typeof body === "string" ? JSON.stringify({ text: body }) : body });
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? "That didn't send. Please try again.");
      await load();
      return true;
    } catch (e) {
      setError(e instanceof TypeError ? "Couldn't connect. Please try again." : (e as Error).message);
      return false;
    } finally { setBusy(false); }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    if (text.trim() && (await say(text))) setText("");
  }
  async function photo(file: File | undefined) {
    if (!file) return;
    let small: Blob;
    try { small = await shrink(file); } catch { return setError("That file isn't a photo we can open."); }
    await say(small);
  }
  const { recording, toggle: record } = useRecorder(VOICE_SECONDS, (clip) => void say(clip), setError);
  async function setMode(mode: Mode) {
    setSaving(mode);
    try { await api("/api/shop", "PATCH", { mode }); await load(); } catch (e) { setError((e as Error).message); }
    setSaving("");
  }

  return (
    <Shell business={business} notice={offline} mode={thread?.mode} title={tr("Live demo")} sub={tr("You are the customer. Docket runs the shop.")}>
      <div role="group" aria-label={tr("Show")} className="grid shrink-0 grid-cols-2 border-b border-line xl:hidden">
        {([["customer", "You, the customer"], ["shop", thread?.draft ? "The shop (needs you)" : "The shop"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setSide(k)} aria-pressed={side === k} className={cx("h-12 text-[15px] focus-visible:-outline-offset-2", side === k ? "border-b-2 border-accent font-medium" : "text-ink-3")}>{tr(label)}</button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1">
        <main className={cx("min-h-0 min-w-0 flex-1 flex-col bg-bg-2 xl:flex xl:items-center xl:py-5", side === "customer" ? "flex" : "hidden")}>
          <section aria-label={tr("Customer's phone")} className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-bg-2 xl:max-w-[430px] xl:rounded-2xl xl:border xl:border-line">
            <div className="shrink-0 border-b border-line bg-surface px-4 py-3 max-xl:hidden">
              <p className="text-[16px] font-medium leading-tight">{business}</p>
              <p className="text-[13.5px] text-ink-3">{tr("You are the customer here")}</p>
            </div>
            {thread && <Guide step={step} onDone={finish} />}
            <div ref={box} className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
              <ol aria-live="polite" className="flex min-h-full flex-col justify-end gap-2">
                {thread && !messages.length && <li className="mx-auto max-w-[280px] py-6 text-center text-[15px] leading-relaxed text-ink-2">{tr("Write to the shop, or pick one of the examples below.")}{!sells.length && <Link href={`${sitePath(tr.lang, "/demo")}#own`} className="mt-3 block font-medium text-ink underline decoration-accent underline-offset-4">{tr("Or use your own price list")}</Link>}</li>}
                {messages.map((m) => <Message key={m.id} m={m} chat={chat} />)}
                {thread && <ShopSide thread={thread} onOpen={() => setSide("shop")} />}
                {waiting && <li className="self-start rounded-2xl rounded-bl-md bg-surface px-3.5 py-2.5 text-[14.5px] text-ink-3">{tr("Docket is reading…")}</li>}
                {last?.direction === "in" && thread?.draft && <li className="mx-auto max-w-[300px] py-2 text-center text-[14px] leading-snug text-warn">{thread.draft.reason ? tr("Docket called the owner for this one.") : tr("The reply is waiting for the owner's tap.")}<button onClick={() => setSide("shop")} className="ml-1 underline underline-offset-2 xl:hidden">{tr("See it")}</button></li>}
              </ol>
            </div>
            <div className="shrink-0 border-t border-line bg-surface p-3">
              {error && <p role="alert" className="mb-2 text-[14px] leading-snug text-bad">{tr(error)}</p>}
              <div className="mb-2.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {ideas(thread, due, sells).filter((x) => !messages.some((m) => m.body === x)).map((x, i) => <button key={x} onClick={() => say(x)} disabled={busy || recording} className={cx("h-10 shrink-0 rounded-full border bg-bg px-3.5 text-[14px] disabled:opacity-50", i === 0 && step < ORDER_STEPS ? "border-accent" : "border-line hover:border-ink/30")}>{x}</button>)}
              </div>
              <form onSubmit={send} className="flex items-end gap-1.5">
                <label className="grid h-11 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-ink-2 focus-within:outline-2 hover:bg-bg-2"><span className="sr-only">{tr("Send a photo")}</span><Camera size={20} aria-hidden /><input type="file" accept="image/*" className="sr-only" disabled={busy || recording} onChange={(e) => { void photo(e.target.files?.[0]); e.target.value = ""; }} /></label>
                <button type="button" onClick={record} disabled={busy} aria-label={recording ? tr("Stop and send") : tr("Record a voice note")} className={cx("grid h-11 w-10 shrink-0 place-items-center rounded-full", recording ? "bg-bad text-white" : "text-ink-2 hover:bg-bg-2")}>{recording ? <Square size={16} aria-hidden /> : <Mic size={20} aria-hidden />}</button>
                <textarea aria-label={tr("Your message")} rows={1} value={text} maxLength={1000} disabled={recording} placeholder={recording ? tr("Listening, up to 20 seconds") : tr("Message")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} className="field-sizing-content block max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-line bg-bg px-3.5 py-2.5 text-[16px] leading-snug" />
                <button disabled={busy || recording || !text.trim()} aria-label={tr("Send")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40">{busy ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <Send size={18} aria-hidden />}</button>
              </form>
            </div>
          </section>
        </main>
        <aside aria-label={tr("The shop's side")} className={cx("min-h-0 w-full flex-col border-line bg-surface xl:flex xl:w-[400px] xl:border-l", side === "shop" ? "flex" : "hidden")}>
          <div className="shrink-0 border-b border-line px-4 py-3">
            <p className="text-[14px] font-medium">{tr("How much Docket does on its own")}</p>
            <div role="radiogroup" aria-label={tr("How much Docket does on its own")} className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-bg-2 p-1">
              {(Object.keys(MODES) as (keyof typeof MODES)[]).map((k) => <button key={k} type="button" role="radio" aria-checked={thread?.mode === k} disabled={!!saving || !thread} onClick={() => setMode(k)} className={cx("h-10 rounded-lg text-[14px]", thread?.mode === k ? "bg-surface font-medium ring-1 ring-line" : "text-ink-2")}>{saving === k ? <Loader2 size={16} aria-label={tr("Saving")} className="mx-auto animate-spin" /> : tr(MODES[k].name)}</button>)}
            </div>
            {thread && thread.mode !== "off" && <p className="mt-2 text-[13.5px] leading-snug text-ink-2">{tr(MODES[thread.mode].what)}</p>}
            {thread?.draft && <div className="-mb-3 mt-3"><Waiting key={thread.draft.at} id={chat} draft={thread.draft} free onDone={load} /></div>}
          </div>
          <div className="min-h-0 flex-1">{thread && <OrderPanel chat={chat} thread={thread} onClose={() => setSide("customer")} onSaved={load} />}</div>
        </aside>
      </div>
    </Shell>
  );
}

/** What Docket did for the shop, right in the chat. On a wide screen the shop's side is next to it instead. */
function ShopSide({ thread: { orders: [file] }, onOpen }: { thread: Thread; onOpen: () => void }) {
  const tr = useTr();
  if (!file) return null;
  const { order: o, quote: q, tasks } = file, gaps = missing(o);
  const rows: [string, string | null][] = [
    ["Deliver by", o.due && dueDay(o.due, tr.lang)],
    ["Still missing", o.status === "new" && gaps.length ? gaps.map((g) => tr(g)).join(", ") : null],
    ["Price", q ? inr(q.total) : null],
    ["Your profit", q ? `${inr(q.total - q.cost)} (${Math.round((1 - q.cost / q.total) * 100)}%)` : null],
    ["Tasks", tasks.length ? tr(`${tasks.filter((t) => t.done).length} of ${tasks.length} tasks done`) : null],
  ];
  return (
    <li className="my-1 rounded-2xl border border-accent/40 bg-accent-soft/50 px-3.5 py-3 xl:hidden">
      <p className="flex items-center justify-between gap-3 text-[13px] text-ink-2">{tr("The shop's side")}<Tag tone={o.status === "new" || o.status === "quoted" ? "warn" : "ok"}>{tr(STAGE_LABEL[o.status])}</Tag></p>
      <p className="mt-1 text-[15.5px] font-semibold leading-snug [overflow-wrap:anywhere]">{tr(`Order #${o.number}`)}: {summary(o)}</p>
      <dl className="mt-1.5 space-y-0.5 text-[14px]">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="shrink-0 text-ink-2">{tr(k)}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
      <button type="button" onClick={onOpen} className="-mb-1 mt-1 h-9 text-[14px] font-medium underline underline-offset-4">{tr("Open the order")}</button>
    </li>
  );
}

/** What to do next, so a visitor sees the whole order through. */
function Guide({ step, onDone }: { step: number; onDone: (s: OwnerStep) => void }) {
  const tr = useTr();
  const now = GUIDE[step];
  return (
    <div className="shrink-0 border-b border-line bg-surface px-4 py-3">
      <div aria-hidden className="flex gap-1">{GUIDE.map((g, i) => <span key={g.do} className={cx("h-1 flex-1 rounded-full", i < step ? "bg-accent" : "bg-line")} />)}</div>
      <div aria-live="polite" className="mt-2.5">
        {now ? <>
          <p className="text-[15px] font-medium leading-snug">{tr(now.do)} <span className="font-normal text-ink-3">{tr(`(step ${step + 1} of ${GUIDE.length})`)}</span></p>
          <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{tr(now.hint)}</p>
          {step >= ORDER_STEPS && <div className="mt-2.5 flex gap-2">
            {step === ORDER_STEPS ? <button type="button" onClick={() => { onDone("talk"); openTalk(); }} className={cx(act.base, act.accent)}><Mic size={16} aria-hidden />{tr("Talk")}</button>
              : <Link href="/dashboard" onClick={() => onDone("catchup")} className={cx(act.base, act.accent)}>{tr("Open Catch up")}</Link>}
            <button type="button" onClick={() => onDone(step === ORDER_STEPS ? "talk" : "catchup")} className={cx(act.base, act.line)}>{tr("Skip")}</button>
          </div>}
        </> : <>
          <p className="text-[15px] font-medium leading-snug">{tr("That's a whole order, from chat to checkout.")}</p>
          <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{tr("Look around the shop:")} <Link href="/orders" className="underline underline-offset-2">{tr("Orders")}</Link>, <Link href="/ask" className="underline underline-offset-2">{tr("Ask Docket")}</Link></p>
        </>}
      </div>
    </div>
  );
}

/** The customer's own messages are green and on the right here, the mirror image of the shop's inbox. */
function Message({ m, chat }: { m: MessageItem; chat: string }) {
  const tr = useTr();
  const mine = m.direction === "in", src = `/api/inbox/${chat}/files/${m.id}`;
  return (
    <li className={cx("max-w-[85%] rounded-2xl px-3.5 py-2.5", mine ? "self-end rounded-br-md bg-wa" : "self-start rounded-bl-md bg-surface")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a private file, not a site image */}
      {m.media && m.type === "image" ? <img src={src} alt={tr("Photo you sent")} className="max-h-56 rounded-lg" />
        : m.media && m.type === "audio" ? <><audio controls src={src} className="h-10 w-56 max-w-full" />{m.transcript && <p className="mt-1.5 text-[14px] leading-snug text-ink-2">{m.transcript}</p>}</>
        : <p className="whitespace-pre-wrap text-[15.5px] leading-snug [overflow-wrap:anywhere]"><Linked text={m.body} /></p>}
      {m.voice && <audio controls preload="none" src={src} aria-label={tr("The same reply as a voice note")} className="mt-2 h-10 w-56 max-w-full" />}
      <p className="mt-1 text-right text-[12.5px] text-ink-3">{!mine && !!m.by_ai && tr("Sent by Docket, ")}<time dateTime={m.at}>{time(m.at)}</time></p>
    </li>
  );
}
/** Only our own quote links become links. */
const Linked = ({ text }: { text: string }) => text.split(/(https:\/\/\S+\/q\/[\w-]{24})/).map((s, i) => (i % 2 ? <a key={i} href={new URL(s).pathname} target="_blank" className="underline underline-offset-2">{s}</a> : s));
