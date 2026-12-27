"use client";

import { ArrowLeft, Check, CheckCheck, Clock, Pencil, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { Select } from "@/components/Pick";
import { btn, cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { api, usePoll } from "@/lib/client";
import { MAX_TEXT, type ConversationItem, type MessageItem, type TemplateItem, type Thread, type Via } from "@/lib/inbox";
import { canRemember, MODES, type Draft } from "@/lib/desk";
import { LANGUAGES, missing, type Language } from "@/lib/orders";
import { when, type Lang } from "@/lib/tr";
import { Avatar } from "./Avatar";
import { act as button } from "./bits";
import { Dictate, joined } from "./Dictate";
import { OrderPanel } from "./OrderPanel";
import { Shell } from "./Shell";
import { useTr } from "./Frame";

const who = (c: { name: string | null; phone: string | null }) => c.name || (c.phone ? `+${c.phone}` : "WhatsApp customer");
const time = (iso: string, lang: Lang) => when(new Date(iso), lang, { hour: "numeric", minute: "2-digit" });
const day = (iso: string, lang: Lang = "en") => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? "Today" : when(d, lang, { day: "numeric", month: "short" });
};

export function Inbox({ business, initial }: { business: string; initial: ConversationItem[] }) {
  const tr = useTr();
  const params = useSearchParams(), open = params.get("c"), show = params.get("show");
  const [items, setItems] = useState(initial);
  const [offline, setOffline] = useState("");
  const [only, setOnly] = useState<"all" | "you" | "docket">(show === "you" ? "you" : "all");
  // The bell can be pressed while this screen is already open.
  const [seenShow, setSeenShow] = useState(show);
  if (show !== seenShow) { setSeenShow(show); if (show === "you") setOnly("you"); }

  const refresh = useCallback(async () => {
    try {
      setItems((await api<{ conversations: ConversationItem[] }>("/api/inbox")).conversations);
      setOffline("");
    } catch (e) {
      setOffline((e as Error).message);
    }
  }, []);
  usePoll(refresh);

  const waiting = items.filter((c) => c.needs).length;
  const shown = items.filter((c) => (only === "you" ? c.needs : only === "docket" ? c.direction === "out" && c.by_ai && !c.needs : true));
  const go = (id: string | null) => window.history.pushState(null, "", id ? `/inbox?c=${id}` : "/inbox");

  return (
    <Shell business={business} notice={offline} focus={!!open} title={tr("Inbox")} sub={tr("Every chat in one place")}>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[300px_1fr] xl:grid-cols-[320px_1fr]">
        <nav aria-label={tr("Conversations")} className={cx("min-h-0 overflow-y-auto border-line bg-surface lg:block lg:border-r", open && "hidden")}>
          {!items.length && (
            <div className="px-6 py-10 text-[15px] leading-relaxed text-ink-2">
              <p className="font-medium text-ink">{tr("No messages yet")}</p>
              <p className="mt-1">{tr("When a customer writes to your WhatsApp number, the chat appears here.")}</p>
            </div>
          )}
          {items.length > 0 && (
            <div role="group" aria-label={tr("Show")} className="no-scrollbar sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-line bg-surface px-2.5 py-2 *:shrink-0 *:whitespace-nowrap">
              {([["all", "All"], ["you", `Needs you${waiting ? ` (${waiting})` : ""}`], ["docket", "AI handling"]] as const).map(([k, label]) => (
                <button key={k} onClick={() => setOnly(k)} aria-pressed={only === k} className={cx("h-9 rounded-lg px-2.5 text-[13.5px]", only === k ? "bg-bg-2 font-semibold" : "text-ink-3 hover:text-ink")}>{tr(label)}</button>
              ))}
            </div>
          )}
          {items.length > 0 && !shown.length && <p className="px-6 py-8 text-[15px] text-ink-3">{only === "you" ? tr("Nothing needs you right now.") : tr("Docket hasn't answered any chats yet.")}</p>}
          <ul>
            {shown.map((c) => (
              <li key={c.id}>
                <button onClick={() => go(c.id)} aria-current={open === c.id ? "true" : undefined} className={cx("flex w-full gap-3 border-b border-line-2 px-3.5 py-3 text-left transition-colors focus-visible:-outline-offset-2", open === c.id ? "bg-accent-soft/60" : "hover:bg-bg-2/60")}>
                  <span className="relative shrink-0 self-start"><Avatar name={who(c)} /><span className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-surface"><ChannelBadge ch={c.via} size={15} /></span></span>
                  <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cx("truncate text-[14.5px]", c.unread ? "font-bold" : "font-semibold")}>{who(c)}</span>
                    <time dateTime={c.at} suppressHydrationWarning className="shrink-0 text-[12.5px] text-ink-3">{day(c.at) === "Today" ? time(c.at, tr.lang) : day(c.at, tr.lang)}</time>
                  </span>
                  <span className="mt-0.5 flex items-center justify-between gap-3">
                    <span className={cx("truncate text-[13.5px]", c.unread ? "text-ink" : "text-ink-3")}>{c.direction === "out" && (c.by_ai ? tr("Docket: ") : tr("You: "))}{c.body}</span>
                    {c.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[12px] font-semibold text-white">{c.unread}<span className="sr-only">{" "}{tr("unread")}</span></span>}
                  </span>
                  {(c.needs || (c.direction === "out" && !!c.by_ai)) && <span className={cx("mt-1 block truncate text-[12.5px]", c.needs ? "text-warn" : "text-ok")}>{c.needs ? tr(c.needs) : tr("Docket replied")}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <main className={cx("min-h-0 min-w-0 lg:block", !open && "hidden")}>
          {open ? <Chat key={open} id={open} onBack={() => go(null)} onChange={refresh} /> : <p className="grid h-full place-items-center text-[15px] text-ink-3">{tr("Choose a conversation")}</p>}
        </main>
      </div>
    </Shell>
  );
}

function Chat({ id, onBack, onChange }: { id: string; onBack: () => void; onChange: () => Promise<void> }) {
  const tr = useTr();
  const [thread, setThread] = useState<Thread | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const params = useSearchParams(), writing = params.get("order") === "1";
  // On smaller screens the order covers the chat. `side` opens it to read, `order` to fill it in.
  const [showOrder, setShowOrder] = useState(writing || params.get("side") === "1");
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef("");

  const load = useCallback(async () => {
    try {
      const t = await api<Thread>(`/api/inbox/${id}`);
      setThread(t);
      setNow(Date.now());
      setError("");
      const newest = t.messages.reduce((a, m) => (m.direction === "in" && m.received_at > a ? m.received_at : a), "");
      if (newest > seen.current) {
        await api(`/api/inbox/${id}`, "PATCH", { upTo: newest });
        seen.current = newest;
        await onChange();
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, onChange]);
  usePoll(load);

  // Follow new messages, unless the person has scrolled up to read older ones.
  const last = `${thread?.messages.at(-1)?.id} ${thread?.draft?.at}`;
  const atEnd = useRef(true);
  useEffect(() => {
    if (atEnd.current) box.current?.scrollTo(0, box.current.scrollHeight);
  }, [last]);
  const [adding] = useState(writing), start = Number(useSearchParams().get("o")) || undefined;

  // Meta only allows free replies for a day after the customer writes. After that the chat is left alone, and on WhatsApp a template can still be sent.
  const [template, setTemplate] = useState(false);
  const [pausing, setPausing] = useState(false);
  async function pause() {
    setPausing(true);
    try { await api(`/api/inbox/${id}`, "PATCH", { paused: !thread!.paused }); await load(); } catch (e) { setError((e as Error).message); }
    setPausing(false);
  }
  const sent = async () => { atEnd.current = true; await Promise.all([load(), onChange()]); };
  const free = !!thread?.closesAt && Date.parse(thread.closesAt) > now;

  return (
    <div className="flex h-full">
    <div className={cx("h-full min-w-0 flex-1 flex-col", showOrder ? "hidden xl:flex" : "flex")}>
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface px-2 md:px-4">
        <button onClick={onBack} aria-label={tr("Back to conversations")} className="grid h-11 w-11 place-items-center lg:hidden"><ArrowLeft size={20} /></button>
        {thread && <span className="relative shrink-0"><Avatar name={who(thread)} size={36} /><span className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-surface"><ChannelBadge ch={thread.via} size={14} /></span></span>}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15.5px] font-semibold leading-tight">{thread ? who(thread) : tr("Loading…")}</h2>
          {thread && <p className="truncate text-[13.5px] text-ink-3">{thread.name && thread.phone && <span className="max-sm:hidden">+{thread.phone}, </span>}{thread.site ? tr("From your website") : thread.mode === "off" ? tr("AI is off") : thread.paused ? tr("AI is paused here") : tr(MODES[thread.mode].name)}</p>}
        </div>
        {thread?.ai && <button onClick={pause} disabled={pausing} className={cx(button.base, thread.paused ? button.dark : button.line)}>{pausing ? <Working>{thread.paused ? tr("Resuming…") : tr("Pausing…")}</Working> : thread.paused ? tr("Resume AI") : tr("Pause AI")}</button>}
        {thread && <button onClick={() => setShowOrder(true)} className={cx(button.base, button.line, "xl:hidden")}>{thread.order ? tr(`Order #${thread.order.number}`) : tr("Add order")}</button>}
      </div>
      <div ref={box} onScroll={(e) => { const b = e.currentTarget; atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto bg-bg-2 px-4 py-5 md:px-6">
        {thread?.site && <SiteCustomer phone={thread.phone} email={thread.site.email} />}
        <ol className="mx-auto flex max-w-3xl flex-col gap-2">
          {thread?.messages.map((m, i, all) => (
            <li key={m.id} className="flex flex-col">
              {(!i || day(all[i - 1].at) !== day(m.at)) && <p className="my-3 text-center text-[13px] text-ink-3">{tr(day(m.at, tr.lang))}</p>}
              <Bubble m={m} chat={id} via={thread.via} ai={thread.ai} onChange={load} />
            </li>
          ))}
          {thread?.draft && <li className="mt-2 w-full self-end sm:w-[85%]"><Waiting key={thread.draft.at} id={id} draft={thread.draft} free={free} margin={marginOf(thread)} onDone={sent} /></li>}
        </ol>
      </div>
      {error && <p role="alert" className="shrink-0 bg-bad-soft px-4 py-2 text-[14px] text-bad md:px-6">{tr(error)}</p>}
      {thread && !thread.site && (free || thread.via === "whatsapp") && (
        <div className="shrink-0 border-t border-line bg-surface px-3 py-3 md:px-6">
          <div className="mx-auto max-w-3xl">
            {free ? <Reply id={id} ai={thread.ai} suggested={suggestion(thread)} onSent={sent} /> : template ? <TemplateReply id={id} onSent={sent} /> : <button onClick={() => setTemplate(true)} className={cx(button.base, button.line)}>{tr("Send template")}</button>}
          </div>
        </div>
      )}
    </div>
    {thread && (
      <aside aria-label={tr("Order")} className={cx("h-full w-full shrink-0 border-line bg-surface xl:block xl:w-[320px] xl:border-l", !showOrder && "hidden")}>
        <OrderPanel key={start} chat={id} thread={thread} adding={adding} start={start} onClose={() => setShowOrder(false)} onSaved={load} />
      </aside>
    )}
    </div>
  );
}

/** Someone who ordered on the shop's website. There is no chat, only ways to reach them. */
function SiteCustomer({ phone, email }: { phone: string | null; email: string | null }) {
  const tr = useTr();
  const link = "block py-1.5 font-medium underline decoration-accent underline-offset-4 [overflow-wrap:anywhere]";
  return (
    <section className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-5 text-[15px] leading-relaxed">
      <p>{tr("This order was placed on your website, so there is no chat here.")}</p>
      {(phone || email) && <div className="mt-2">{phone && <a href={`tel:+${phone}`} className={link}>+{phone}</a>}{email && <a href={`mailto:${email}`} className={link}>{email}</a>}</div>}
    </section>
  );
}

/** A follow-up for a customer who has gone quiet. Written by plain code, sent only by the owner. */
function suggestion(t: Thread) {
  const last = t.messages.at(-1), o = t.order;
  if (!o || t.draft || last?.direction !== "out" || Date.now() - Date.parse(last.at) < 4 * 3_600_000) return null;
  if (o.status === "quoted") return "Hello! Did you get a chance to look at the quote? Happy to change anything you like.";
  if (o.status === "new" && missing(o).length) return `Hello! To send you a price, we still need your ${missing(o).join(" and ")}.`;
  if (o.status === "confirmed" && t.advance > o.paid) return "Hello! A small reminder about the advance, so we can start on your order.";
  return null;
}

/** What the owner keeps from every quote in the waiting message. */
function marginOf({ draft, orders }: Thread) {
  const all = draft?.action === "quote" ? orders.flatMap((f) => (f.quote && [draft.quote, ...(draft.also ?? [])].includes(f.quote.id) ? [f.quote] : [])) : [];
  const total = all.reduce((a, q) => a + q.total, 0);
  return total ? (1 - all.reduce((a, q) => a + q.cost, 0) / total) * 100 : undefined;
}

/** A message Docket wrote but wants the owner to decide on. */
export function Waiting({ id, draft, free, margin, onDone }: { id: string; draft: Draft; free: boolean; /** Of the quote in this message, for the owner only. */ margin?: number; onDone: () => Promise<void> }) {
  const tr = useTr();
  const [text, setText] = useState(draft.text);
  const [answers, setAnswers] = useState<string[]>([]);
  const [busy, setBusy] = useState<"" | "send" | "keep" | "drop">("");
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const open = draft.open ?? [], said = open.map((_, i) => (answers[i] ?? "").trim());
  const message = [said.filter(Boolean).join("\n"), text.trim()].filter(Boolean).join("\n\n");
  async function act(what: "send" | "keep" | "drop") {
    setBusy(what);
    setError("");
    try {
      await api(`/api/inbox/${id}/draft`, what === "drop" ? "DELETE" : "POST", what === "drop" ? undefined : { at: draft.at, text: open.length ? message : text, ...(what === "keep" && { answers: said }) });
    } catch (e) { setError((e as Error).message); }
    await onDone();
    setBusy("");
  }
  return (
    <section aria-label={tr("Waiting for you")} className="mb-3 rounded-2xl border-2 border-dashed border-accent/50 bg-surface p-3.5">
      <p className="flex justify-between gap-3 text-[13.5px] font-medium leading-snug text-accent-ink"><span>{tr((open.length ? draft.reason?.replace(/don't cover: .*$/, "don't cover this. What should Docket say?") : draft.reason) ?? (draft.action === "quote" ? "Quote ready. Check it, then send" : "Reply ready. Check it, then send"))}</span>{margin !== undefined && <span className="shrink-0 font-normal text-ink-3">{tr(`margin ${margin.toFixed(1)}%`)}</span>}</p>
      {open.map((q, i) => (
        <label key={q} className="mt-2.5 block text-[14px] font-medium leading-snug">{q}?
          <textarea value={answers[i] ?? ""} maxLength={600} rows={1} placeholder={tr("Your answer")} onChange={(e) => setAnswers(open.map((_, n) => (n === i ? e.target.value : answers[n] ?? "")))} className="field-sizing-content mt-1 block max-h-40 min-h-11 w-full resize-none rounded-lg border border-line bg-bg px-3 py-2.5 text-[16px] font-normal leading-snug" />
        </label>
      ))}
      {open.length > 0 && draft.text && <p className="mt-2.5 text-[13.5px] text-ink-3">{tr("Then the rest of the reply:")}</p>}
      {draft.text && <textarea ref={box} aria-label={tr("Message to send")} value={text} maxLength={MAX_TEXT} onChange={(e) => setText(e.target.value)} className="field-sizing-content mt-2 block max-h-48 min-h-11 w-full resize-none rounded-lg border border-transparent bg-transparent px-1 py-1 text-[15px] leading-snug hover:border-line focus:border-line focus:bg-bg" />}
      {draft.action === "accept" && <p className="mt-1.5 text-[13.5px] text-ink-2">{tr(`Sending this also confirms the ${draft.also?.length ? "orders" : "order"}.`)}</p>}
      {error && <p role="alert" className="mt-1.5 text-[14px] text-bad">{tr(error)}</p>}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {free && open.some(canRemember) && <button onClick={() => act("keep")} disabled={!!busy || !open.some((q, i) => said[i] && canRemember(q))} className={cx(button.base, button.accent)}>{busy === "keep" ? <Working>{tr("Sending…")}</Working> : <><Check size={15} aria-hidden />{tr("Send and remember")}</>}</button>}
        {free && open.length > 0 && <button onClick={() => act("send")} disabled={!!busy || !message} className={cx(button.base, button.line)}>{busy === "send" ? <Working>{tr("Sending…")}</Working> : tr("Send once")}</button>}
        {free && !open.length && draft.text && <button onClick={() => act("send")} disabled={!!busy || !text.trim()} className={cx(button.base, button.accent)}>{busy === "send" ? <Working>{tr("Sending…")}</Working> : <><Check size={15} aria-hidden />{tr("Approve & send")}</>}</button>}
        {!open.length && draft.text && <button onClick={() => { box.current?.focus(); box.current?.setSelectionRange(text.length, text.length); }} disabled={!!busy} className={cx(button.base, button.line)}><Pencil size={14} aria-hidden />{tr("Edit")}</button>}
        <button onClick={() => act("drop")} disabled={!!busy} className={cx(button.base, draft.text || open.length ? "text-ink-3 hover:text-ink" : button.line)}>{busy === "drop" ? <Working>{draft.text || open.length ? tr("Dismissing…") : tr("Saving…")}</Working> : draft.text || open.length ? tr("Dismiss") : tr("Done, I've handled it")}</button>
      </div>
      {open.some(canRemember) && <p className="mt-2 text-[13px] leading-snug text-ink-3">{tr("If you choose remember, your answer is added to your shop notes and Docket uses it when anyone asks this again.")}</p>}
    </section>
  );
}

const STATUS: Record<string, [label: string, icon: typeof Check, tone?: string]> = {
  sending: ["Sending", Clock],
  // WhatsApp has it. Meta reports "sent", "delivered" or "failed" afterwards, through the webhook.
  accepted: ["Sent", Check],
  sent: ["Sent", Check],
  delivered: ["Delivered", CheckCheck],
  read: ["Read", CheckCheck, "text-[#0a6ebd]"],
  played: ["Played", CheckCheck, "text-[#0a6ebd]"],
  failed: ["Not sent", TriangleAlert, "text-bad"],
  unknown: ["Not confirmed", TriangleAlert, "text-warn"],
};

/** A photo, recording, video or file, opened through our own server. */
function Media({ m, chat, via, ai, onChange }: { m: MessageItem; chat: string; via: Via; ai: boolean; onChange: () => Promise<void> }) {
  const tr = useTr();
  const [state, setState] = useState<"" | "busy" | "broken">("");
  const [other, setOther] = useState(false); // a shared post can be a photo or a video, and only opening it tells
  const [error, setError] = useState("");
  const src = `/api/inbox/${chat}/files/${m.id}`;
  const lost = <p className="mb-1 text-[14px] text-ink-3">{via === "instagram" ? tr("This couldn't be opened here. Look for it in Instagram.") : tr("This file couldn't be opened. WhatsApp only keeps files for 7 days.")}</p>;

  async function write() {
    setState("busy");
    setError("");
    try { await api(src, "POST"); await onChange(); } catch (e) { setError((e as Error).message); }
    setState("");
  }

  if (m.type === "image" || m.type === "sticker") {
    if (state === "broken") return lost;
    return (
      <a href={src} target="_blank" rel="noreferrer" className="mb-1.5 block">
        {/* Private and already sized for phones, so it skips Next's image service. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={tr("Photo from the customer. Opens full size.")} loading="lazy" onError={() => setState("broken")} className={cx("rounded-xl object-cover", m.type === "sticker" ? "h-28 w-28" : "h-56 w-full min-w-48 bg-bg-2")} />
      </a>
    );
  }
  if (m.type === "audio") {
    return (
      <div className="mb-1">
        {state === "broken" ? lost : <audio controls preload="none" src={src} onError={() => setState("broken")} className="h-11 w-64 max-w-full" />}
        {m.transcript && <p className="mt-2 whitespace-pre-wrap text-[15.5px] leading-snug [overflow-wrap:anywhere]">{m.transcript}</p>}
        {m.transcript === "" && <p className="mt-1.5 text-[14px] text-ink-3">{tr("No words heard in this one.")}</p>}
        {m.transcript === null && ai && <button onClick={write} disabled={state === "busy"} className="min-h-9 text-[14px] underline underline-offset-4 disabled:no-underline disabled:opacity-60">{state === "busy" ? <Working>{tr("Writing it out…")}</Working> : tr("Write it out")}</button>}
        {error && <p role="alert" className="text-[13.5px] leading-snug text-bad">{tr(error)}</p>}
      </div>
    );
  }
  if (m.type === "video") return state === "broken" ? lost : <video controls preload="metadata" src={src} onError={() => setState("broken")} className="mb-1.5 max-h-72 w-full rounded-xl bg-ink" />;
  if (["share", "reel", "story"].includes(m.type)) {
    const next = () => (other ? setState("broken") : setOther(true));
    if (state === "broken") return lost;
    if ((m.type === "reel") !== other) return <video key="video" controls playsInline preload="metadata" src={src} onError={next} className="mb-1.5 max-h-80 w-full rounded-xl bg-ink" />;
    // eslint-disable-next-line @next/next/no-img-element
    return <a href={src} target="_blank" rel="noreferrer" className="mb-1.5 block"><img key="image" src={src} alt={m.body} loading="lazy" onError={next} className="max-h-80 w-full min-w-48 rounded-xl bg-bg-2 object-cover" /></a>;
  }
  return <a href={src} download className="mb-1 inline-flex min-h-9 items-center text-[14.5px] underline underline-offset-4">{tr("Download file")}</a>;
}

/** Links open in a new tab: shared posts, reels and maps often arrive as one. */
function withLinks(text: string) {
  return text.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/g).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{part}</a> : part));
}

function Bubble({ m, chat, via, ai, onChange }: { m: MessageItem; chat: string; via: Via; ai: boolean; onChange: () => Promise<void> }) {
  const tr = useTr();
  // The label is only useful where the photo or recording itself isn't shown.
  const caption = m.media && ["image", "sticker", "audio", "video"].includes(m.type) ? m.body.replace(/^(Photo|Sticker|Voice note|Audio|Video)(: |$)/, "") : m.body;
  const out = m.direction === "out";
  const [label, Icon, tone] = STATUS[m.status] ?? STATUS.accepted;
  return (
    <div className={cx("max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[70%]", out ? "self-end rounded-br-md bg-accent-soft" : "self-start rounded-bl-md border border-line bg-surface")}>
      {out && !!m.by_ai && <p className="mb-0.5 text-[12.5px] font-medium text-accent-ink">{tr("Sent by Docket")}</p>}
      {m.media && <Media m={m} chat={chat} via={via} ai={ai} onChange={onChange} />}
      {caption && <p className="whitespace-pre-wrap text-[15.5px] leading-snug [overflow-wrap:anywhere]">{m.type === "location" && !out ? <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(caption.replace(/^Location: /, ""))}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{caption}</a> : withLinks(caption)}</p>}
      {m.voice && <div className="mt-2 border-t border-ink/10 pt-2"><p className="mb-1 text-[12.5px] text-ink-3">{tr("Also sent as a voice note")}</p><audio controls preload="none" src={`/api/inbox/${chat}/files/${m.id}`} className="h-10 w-64 max-w-full" /></div>}
      <p className="mt-1 flex items-center justify-end gap-1 text-[12.5px] text-ink-3">
        <time dateTime={m.at}>{time(m.at, tr.lang)}</time>
        {out && <span className={cx("flex items-center gap-1", tone)}><Icon size={14} aria-hidden />{tr(label)}</span>}
      </p>
      {m.error && <p className="mt-1 border-t border-ink/10 pt-1.5 text-[13.5px] leading-snug text-bad">{tr(m.error)}</p>}
    </div>
  );
}

function Reply({ id, ai, suggested, onSent }: { id: string; ai: boolean; suggested: string | null; onSent: () => Promise<void> }) {
  const tr = useTr();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [before, setBefore] = useState<string | null>(null); // the reply as it was before translating
  const [translating, setTranslating] = useState(false);

  async function translate(to: Language) {
    setTranslating(true);
    setError("");
    try {
      const r = await api<{ text: string }>("/api/translate", "POST", { text, to });
      setBefore(text);
      setText(r.text);
    } catch (x) {
      setError((x as Error).message);
    }
    setTranslating(false);
  }

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (busy || translating || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/inbox/${id}`, "POST", { messageId: crypto.randomUUID(), text });
      setText("");
      setBefore(null);
    } catch (x) {
      setError((x as Error).message);
    }
    await onSent();
    setBusy(false);
  }

  return (
    <form onSubmit={send}>
      {suggested && !text && (
        <button type="button" onClick={() => setText(suggested)} className="mb-2.5 block w-full rounded-2xl border border-line bg-bg px-4 py-2.5 text-left text-[15px] leading-snug hover:border-ink/30">
          <span className="block text-[13px] text-ink-3">{tr("Follow-up. Tap to edit, then send.")}</span>{suggested}
        </button>
      )}
      <div className="flex items-end gap-2">
        <label htmlFor="reply" className="sr-only">{tr("Reply")}</label>
        <textarea
          id="reply" rows={1} value={text} maxLength={MAX_TEXT} readOnly={translating} placeholder={tr("Write a reply")}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(); } }}
          className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-2.5 text-[16px] leading-snug outline-offset-0"
        />
        {ai && <Dictate disabled={busy || translating} label={tr("Dictate a reply")} onError={setError} onText={(t) => { setBefore(null); setText((x) => joined(x, t, MAX_TEXT)); }} />}
        <button disabled={busy || translating || !text.trim()} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Sending…")}</Working> : tr("Send")}</button>
      </div>
      {ai && text.trim() && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-2">
          {before !== null
            ? <button type="button" onClick={() => { setText(before); setBefore(null); }} className="min-h-9 underline underline-offset-4">{tr("Undo translation")}</button>
            : (
              <Select label={tr("Translate this reply")} value="" placeholder={translating ? tr("Translating…") : tr("Translate to")} disabled={translating} onChange={translate} options={(Object.entries(LANGUAGES) as [Language, string][]).map(([value, label]) => ({ value, label }))} className="h-9 rounded-lg border border-line bg-bg px-2.5 text-[14px] hover:border-ink/30" />
            )}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-[13px] text-bad">{tr(error)}</p>}
    </form>
  );
}

function TemplateReply({ id, onSent }: { id: string; onSent: () => Promise<void> }) {
  const tr = useTr();
  const [templates, setTemplates] = useState<TemplateItem[] | null>(null);
  const [pick, setPick] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api<{ templates: TemplateItem[] }>(`/api/inbox/${id}/templates`).then((r) => live && setTemplates(r.templates), (e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [id]);

  const t = templates?.[pick];
  async function send(e: FormEvent) {
    e.preventDefault();
    if (busy || !t) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/inbox/${id}`, "POST", { messageId: crypto.randomUUID(), template: t.name, language: t.language, values: t.fields.map((f) => values[f] ?? "") });
      setValues({});
    } catch (x) {
      setError((x as Error).message);
    }
    await onSent();
    setBusy(false);
  }

  return (
    <form onSubmit={send} className="space-y-3">
      {error && <p role="alert" className="text-[14px] text-bad">{tr(error)}</p>}
      {!templates && !error && <p className="text-[14px] text-ink-3">{tr("Loading templates…")}</p>}
      {templates && !templates.length && <p className="text-[14px] text-ink-3">{tr("You have no approved text templates yet. Create one in Meta's WhatsApp Manager.")}</p>}
      {t && (
        <>
          <label className="block text-[14px] font-medium">{tr("Template")}<Select label={tr("Template")} value={String(pick)} onChange={(v) => { setPick(Number(v)); setValues({}); }} options={templates.map((x, i) => ({ value: String(i), label: `${x.name} (${x.language})` }))} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-3 text-[16px] font-normal hover:border-ink/30" />
          </label>
          <p className="max-h-32 overflow-y-auto whitespace-pre-wrap rounded-xl bg-accent-soft px-4 py-3 text-[15px] leading-snug">{t.body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, f: string) => values[f] || `[${f}]`)}</p>
          {t.fields.map((f) => (
            <label key={f} className="block text-[14px] font-medium">
              {/^\d+$/.test(f) ? tr(`Blank ${f}`) : f.replaceAll("_", " ")}
              <input required value={values[f] ?? ""} onChange={(e) => setValues({ ...values, [f]: e.target.value })} className="mt-1 block h-11 w-full rounded-xl border border-line bg-bg px-3 text-[16px] font-normal" />
            </label>
          ))}
          <button disabled={busy} className={cx(btn.base, btn.primary, btn.md, "disabled:opacity-50")}>{busy ? <Working>{tr("Sending…")}</Working> : tr("Send template")}</button>
        </>
      )}
    </form>
  );
}
