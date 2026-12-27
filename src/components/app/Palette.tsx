"use client";

import { CornerDownLeft, MessageCircleQuestionMark, Mic, Plus, Search, X, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/components/landing/styles";
import { api } from "@/lib/client";
import type { ConversationItem } from "@/lib/inbox";
import { STAGE_LABEL, summary, type OrderCard } from "@/lib/orders";
import { Avatar } from "./Avatar";
import { Tag } from "./bits";
import { useTr } from "./Frame";

export const TRY = ["Who should I reply to first?", "Which payments are still pending?", "What is due this week?", "How much did I confirm this month, and at what margin?"];
type Item = { key: string; group: string; title: string; note?: string; lead: ReactNode; end?: ReactNode; go: () => void };
const Icon = ({ of: I, tone }: { of: LucideIcon; tone?: string }) => <span aria-hidden className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-lg", tone ?? "bg-bg-2 text-ink-2")}><I size={17} /></span>;

/** Ctrl K: finds an order, a customer or a screen, or hands a question to Docket. */
export function Palette({ screens, talk, onAsk, onNew, onTalk, onClose }: { screens: { href: string; label: string; icon: LucideIcon }[]; /** The voice agent is on. */ talk: boolean; onAsk: (q: string) => void; onNew: () => void; onTalk: () => void; onClose: () => void }) {
  const tr = useTr(), router = useRouter(), box = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState(""), [at, setAt] = useState(0), [error, setError] = useState(false);
  const [orders, setOrders] = useState<OrderCard[] | null>(null), [chats, setChats] = useState<ConversationItem[] | null>(null);
  useEffect(() => {
    if (!box.current?.open) box.current?.showModal();
    api<{ orders: OrderCard[] }>("/api/orders").then((r) => setOrders(r.orders), () => setError(true));
    api<{ conversations: ConversationItem[] }>("/api/inbox").then((r) => setChats(r.conversations), () => setError(true));
  }, []);
  const text = q.trim(), loading = !error && (!orders || !chats);

  const items = useMemo(() => {
    const words = text.toLowerCase().replaceAll("#", "").split(/\s+/).filter(Boolean), has = (s: string) => words.every((w) => s.toLowerCase().includes(w));
    const name = (c: ConversationItem) => c.name || (c.phone ? `+${c.phone}` : tr("WhatsApp customer")), open = (href: string) => () => router.push(href);
    const ask: Item = { key: "ask", group: tr("Ask Docket"), title: text, note: tr("Docket looks up the answer in your own orders"), lead: <Icon of={MessageCircleQuestionMark} tone="bg-accent-soft text-accent-ink" />, go: () => onAsk(text) };
    const places: Item[] = screens.filter((s) => !text || has(`${tr(s.label)} ${s.label}`)).map((s) => ({ key: s.href, group: tr("Go to"), title: tr(s.label), lead: <Icon of={s.icon} />, go: open(s.href) }));
    const acts: Item[] = [{ label: "New order", icon: Plus, go: onNew }, ...(talk ? [{ label: "Talk to Docket", icon: Mic, go: onTalk }] : [])].filter((a) => !text || has(`${tr(a.label)} ${a.label}`)).map((a) => ({ key: a.label, group: tr("Do"), title: tr(a.label), lead: <Icon of={a.icon} />, go: a.go }));
    if (!text) return [...TRY.slice(0, 3).map((t, i): Item => ({ key: t, group: tr("Ask Docket"), title: tr(t), lead: <Icon of={MessageCircleQuestionMark} tone="bg-accent-soft text-accent-ink" />, go: () => onAsk(tr(TRY[i])) })), ...acts, ...places];
    // An exact order number first, then the newest.
    const found = (orders ?? []).filter((o) => has(`${o.number} ${o.customer} ${o.product ?? ""} ${o.external_id ?? ""} ${o.address ?? ""}`)).sort((a, b) => Number(String(b.number) === words[0]) - Number(String(a.number) === words[0]) || b.number - a.number).slice(0, 6)
      .map((o): Item => ({ key: o.id, group: tr("Orders"), title: `#${o.number} ${o.customer}`, note: tr(summary(o)), lead: <Avatar name={o.customer} size={36} />, end: <Tag tone={o.status === "new" || o.status === "quoted" ? "warn" : o.status === "cancelled" || o.status === "returned" ? "bad" : "ok"}>{tr(STAGE_LABEL[o.status])}</Tag>, go: open(`/inbox?c=${o.conversation_id}&o=${o.number}${o.external_id ? "&side=1" : ""}`) }));
    const people = (chats ?? []).filter((c) => has(`${name(c)} ${c.phone ?? ""}`)).slice(0, 5).map((c): Item => ({ key: c.id, group: tr("Customers"), title: name(c), note: c.body, lead: <Avatar name={name(c)} size={36} />, go: open(`/inbox?c=${c.id}`) }));
    // Something that reads like a question goes to Docket first.
    const question = /[?？]$/.test(text) || text.split(/\s+/).length > 3, rest = [...found, ...people, ...places, ...acts];
    return question ? [ask, ...rest] : [...rest, ask];
  }, [text, orders, chats, tr, router, screens, talk, onAsk, onNew, onTalk]);

  const now = Math.min(at, items.length - 1), run = (i: Item) => { box.current?.close(); i.go(); };
  function key(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); return run(items[now]); }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (now + step + items.length) % items.length; setAt(n); document.getElementById(`pal${n}`)?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  return (
    <dialog ref={box} aria-label={tr("Search")} onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }} className="mx-auto mb-0 mt-3 w-[min(640px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-ink/35 sm:mt-[11vh]">
      <div className="flex items-center gap-3 border-b border-line pl-4 pr-2">
        <Search size={18} aria-hidden className="shrink-0 text-ink-3" />
        <input autoFocus role="combobox" aria-expanded aria-controls="pal" aria-activedescendant={`pal${now}`} aria-label={tr("Search orders and customers, or ask a question")} value={q} maxLength={2000} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={key} placeholder={tr("Search orders and customers, or ask a question")} className="h-14 min-w-0 flex-1 text-ellipsis bg-transparent text-[16.5px] !outline-none placeholder:text-ink-3" />
        <button type="button" onClick={() => box.current?.close()} aria-label={tr("Close")} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-ink-3 hover:text-ink"><X size={18} aria-hidden /></button>
      </div>
      <div id="pal" role="listbox" aria-label={tr("Search")} className="max-h-[min(66dvh,500px)] overflow-y-auto p-2">
        {items.map((i, n) => (
          <div key={i.group + i.key} role="presentation">
            {items[n - 1]?.group !== i.group && <p role="presentation" className={cx("px-2.5 pb-1 text-[12.5px] font-medium text-ink-3", n ? "pt-3" : "pt-1.5")}>{i.group}</p>}
            <div id={`pal${n}`} role="option" aria-selected={n === now} onClick={() => run(i)} onPointerMove={() => { if (n !== now) setAt(n); }} className={cx("flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2", n === now && "bg-bg-2")}>
              {i.lead}
              <span className="min-w-0 flex-1"><b className="block truncate text-[15px] font-medium">{i.title}</b>{i.note && <span className="block truncate text-[13.5px] text-ink-3">{i.note}</span>}</span>
              {i.end}
              <CornerDownLeft size={15} aria-hidden className={cx("shrink-0 text-ink-3 max-sm:hidden", n !== now && "invisible")} />
            </div>
          </div>
        ))}
        {text && (loading || error) && <p role="status" className="px-2.5 py-3 text-[14px] text-ink-3">{loading ? tr("Loading…") : tr("Couldn't load your orders. You can still ask Docket.")}</p>}
      </div>
    </dialog>
  );
}
