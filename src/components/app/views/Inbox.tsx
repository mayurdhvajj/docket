"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle, ArrowLeft, Bot, Check, CheckCheck, Clock3, ClipboardPaste, FileText, FlaskConical, Hand, Image as ImageIcon, Mic, PauseCircle, Pencil, PlayCircle, Plus, Search, Send, Sparkles, Split, Trash2, Upload, UserRound,
} from "lucide-react";
import { useStore, useStoreStatus, base } from "@/lib/store";
import {
  approveDraft, createEnquiryFromPaste, receiveCustomerMessage, rejectDraft, resolveConflict, sendOwnerReply, setConversation,
} from "@/lib/actions";
import { extract } from "@/lib/engine/extract";
import { calcQuote, missingInfo } from "@/lib/engine/pricing";
import { askMissing, LANG_LABEL } from "@/lib/engine/replies";
import { fmtDate, fmtTime } from "@/lib/dates";
import { cx, inr, pct } from "@/lib/format";
import type { Channel, Enquiry, Intent, Lang, Message, State } from "@/lib/types";
import { Avatar, Button, ChannelBadge, Empty, Field, Input, MarginBar, Modal, Panel, Select, Tag, Textarea, Toggle, toast, type Tone } from "../ui";

/* ---------------- shared bits ---------------- */

export const INTENT_LABEL: Record<Intent, { label: string; tone: Tone }> = {
  new_enquiry: { label: "New enquiry", tone: "accent" },
  modification: { label: "Modification", tone: "warn" },
  payment_claim: { label: "Payment claim", tone: "bad" },
  delivery_enquiry: { label: "Delivery status", tone: "neutral" },
  urgent: { label: "Urgent", tone: "bad" },
  negotiation: { label: "Negotiation", tone: "warn" },
  confirmation: { label: "Confirmation", tone: "ok" },
  details: { label: "Details", tone: "neutral" },
  feedback: { label: "Feedback", tone: "ok" },
  general: { label: "General", tone: "neutral" },
};

const CHANNEL_LABEL: Record<Channel, string> = { whatsapp: "WhatsApp", instagram: "Instagram", email: "Email", website: "Website", manual: "Manual" };

type Filter = "all" | "approval" | "unread" | Channel;

const SAMPLES: Record<Lang, string[]> = {
  gu: ["Budget 4000 kari do", "Perfume kadhi nakho ane ena badle watch muki do", "Payment done ✅", "Order kyare aavse?", "ok confirm"],
  hi: ["Mujhe 20 nahi 25 gifts chahiye", "Payment kar diya ✅", "Order kab tak aayega?", "4500 mein ho jayega?", "ok confirm"],
  en: ["Can you do it for 4500?", "Add a personalised mug please", "Payment done ✅", "When will my order arrive?", "ok confirm"],
};

const SAMPLE_CHAT = `[12/12, 7:41 pm] Sneha: Hi! Didi ke birthday ke liye gift hamper chahiye
[12/12, 7:42 pm] Sneha: 18 gifts, budget 3500 tak
[12/12, 7:42 pm] Me: Sure! Kab tak chahiye?
[12/12, 7:45 pm] Sneha: 27 December tak Ahmedabad 380015. Usko candles, chocolates aur photo frame bahut pasand hai
[12/12, 7:46 pm] Sneha: Sab alag alag wrap karna please`;

const SAMPLE_VOICE = "Kem cho! Mare mara papa mate retirement gift box joie che, 15 gifts, budget 4000 sudhi. 30 December pela Vadodara 390007 ma delivery. Emne wallet ane watch game che.";
const SAMPLE_PDF = "Hello team, we need 40 Diwali hampers for our dealers, ₹1,200 each including branding. Delivery to our Surat office by 28 December. Please include dry fruits and a branded diary.";

const lastOf = (s: State, convId: string) => s.messages.filter((m) => m.convId === convId && m.status !== "rejected").at(-1);
const enquiryFor = (s: State, convId: string) => s.enquiries.find((e) => e.convId === convId);
const latestQuote = (s: State, e?: Enquiry) => (e ? s.quotes.filter((q) => e.quoteIds.includes(q.id) && q.status !== "superseded").at(-1) : undefined);

/* ---------------- page ---------------- */

export function InboxView() {
  const s = useStore();
  const params = useSearchParams();
  const [picked, setPicked] = useState<string | null>(null);
  const [mobileThread, setMobileThread] = useState(!!params.get("c"));
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);

  const convs = useMemo(() => {
    const ql = query.trim().toLowerCase();
    return s.conversations
      .map((c) => {
        const cust = s.customers.find((x) => x.id === c.customerId)!;
        const last = lastOf(s, c.id);
        const lastCustomer = s.messages.filter((m) => m.convId === c.id && m.from === "customer").at(-1);
        const drafts = s.messages.filter((m) => m.convId === c.id && m.status === "draft").length;
        return { c, cust, last, lastCustomer, drafts };
      })
      .filter((x) => {
        if (filter === "approval" && !x.drafts) return false;
        if (filter === "unread" && !x.c.unread) return false;
        if (!["all", "approval", "unread"].includes(filter) && x.c.channel !== filter) return false;
        if (ql && !(x.cust.name.toLowerCase().includes(ql) || s.messages.some((m) => m.convId === x.c.id && m.text.toLowerCase().includes(ql)))) return false;
        return true;
      })
      .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
  }, [s, filter, query]);

  const selId = picked ?? params.get("c") ?? convs[0]?.c.id;
  const conv = s.conversations.find((c) => c.id === selId);

  const select = (id: string) => {
    setPicked(id);
    setMobileThread(true);
    const c = s.conversations.find((x) => x.id === id);
    if (c?.unread) setConversation(id, { unread: 0 });
  };

  const counts = {
    all: s.conversations.length,
    approval: s.conversations.filter((c) => s.messages.some((m) => m.convId === c.id && m.status === "draft")).length,
    unread: s.conversations.filter((c) => c.unread).length,
  };
  const chips: { v: Filter; label: React.ReactNode }[] = [
    { v: "all", label: `All ${counts.all}` },
    { v: "approval", label: `Needs approval ${counts.approval}` },
    { v: "unread", label: `Unread ${counts.unread}` },
    ...(["whatsapp", "instagram", "email", "website"] as Channel[]).map((ch) => ({ v: ch as Filter, label: <span className="flex items-center gap-1"><ChannelBadge ch={ch} size={12} />{CHANNEL_LABEL[ch]}</span> })),
  ];

  return (
    <div className="mx-auto flex h-full w-full max-w-[1600px] flex-col px-3 py-4 sm:px-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-[22px] font-semibold tracking-[-0.03em]">Inbox</h1>
          <p className="text-[12.5px] text-ink-3">WhatsApp, Instagram, email and website in one place. Every message is read, classified and turned into order details.</p>
        </div>
        <Button variant="primary" onClick={() => setAdding(true)}><Plus size={14} /> Add enquiry</Button>
      </div>

      <div className="grid min-h-[620px] flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface md:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_340px]">
        {/* list */}
        <div className={cx("flex min-h-0 flex-col border-r border-line", mobileThread && "hidden md:flex")}>
          <div className="space-y-2 border-b border-line p-3">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people or messages" className="h-8 pl-8 text-[12.5px]" />
            </div>
            <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
              {chips.map((c) => (
                <button key={c.v} onClick={() => setFilter(c.v)} className={cx("shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition", filter === c.v ? "border-ink bg-ink text-white" : "border-line text-ink-2 hover:bg-bg")}>{c.label}</button>
              ))}
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {convs.map(({ c, cust, last, lastCustomer, drafts }) => (
              <li key={c.id}>
                <button onClick={() => select(c.id)} className={cx("flex w-full gap-2.5 border-b border-line-2 px-3 py-3 text-left transition", c.id === selId ? "bg-accent-soft/60" : "hover:bg-bg")}>
                  <div className="relative">
                    <Avatar name={cust.name} size={36} />
                    <span className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-surface"><ChannelBadge ch={c.channel} size={15} /></span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cx("truncate text-[13px]", c.unread ? "font-bold" : "font-semibold")}>{cust.name}</p>
                      <span className="shrink-0 text-[10.5px] text-ink-3">{fmtTime(last?.at)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-ink-3">
                      {last?.from !== "customer" && <span className="font-medium text-ink-2">{last?.from === "ai" ? "AI: " : "You: "}</span>}
                      {last?.kind === "voice" ? "🎤 " : last?.kind === "image" ? "🖼️ " : last?.kind === "pdf" ? "📄 " : ""}{last?.text}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {(lastCustomer?.intents ?? []).slice(0, 2).map((i) => <Tag key={i} tone={INTENT_LABEL[i].tone}>{INTENT_LABEL[i].label}</Tag>)}
                      {drafts > 0 && <Tag tone="accent"><Sparkles size={10} /> Draft</Tag>}
                      {c.takenOver && <Tag tone="ink">You</Tag>}
                      {c.unread > 0 && <span className="ml-auto grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{c.unread}</span>}
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {!convs.length && <li className="p-6 text-center text-[12.5px] text-ink-3">No conversations match.</li>}
          </ul>
        </div>

        {/* thread */}
        <div className={cx("flex min-h-0 min-w-0 flex-col", !mobileThread && "hidden md:flex")}>
          {conv ? <Thread key={conv.id} convId={conv.id} onBack={() => setMobileThread(false)} /> : <div className="p-6"><Empty title="No conversation selected" /></div>}
        </div>

        {/* live order */}
        <div className="hidden min-h-0 overflow-y-auto border-l border-line bg-bg/60 xl:block">
          {conv && <LiveOrder convId={conv.id} />}
        </div>
      </div>

      <AddEnquiry open={adding} onClose={() => setAdding(false)} onOpenChat={(id) => { setAdding(false); select(id); }} />
    </div>
  );
}

/* ---------------- thread ---------------- */

function Waveform() {
  const bars = [6, 10, 16, 9, 14, 20, 12, 7, 15, 18, 11, 8, 13, 17, 9, 6, 12, 16, 10, 7];
  return (
    <span className="flex items-center gap-[2px]" aria-hidden>
      {bars.map((h, i) => <span key={i} className="w-[2.5px] rounded-full bg-[#128c7e]/70" style={{ height: h }} />)}
    </span>
  );
}

function Delivery({ m }: { m: Message }) {
  const d = m.delivery;
  if (!d) return <Check size={11} className="text-[#53bdeb]" />;
  if (d.status === "imported") return null;
  if (d.status === "queued") return <span title="Sending"><Clock3 size={11} className="text-ink-3" /></span>;
  if (d.status === "sent") return <span title="Sent"><Check size={11} className="text-ink-3" /></span>;
  if (d.status === "delivered") return <span title="Delivered"><CheckCheck size={12} className="text-ink-3" /></span>;
  if (d.status === "read") return <span title="Read"><CheckCheck size={12} className="text-[#53bdeb]" /></span>;
  return <span title={d.error}><AlertCircle size={12} className={d.status === "failed" ? "text-bad" : "text-warn"} /></span>;
}

function Bubble({ m, lang }: { m: Message; lang: Lang }) {
  const mine = m.from !== "customer";
  const real = !!m.externalId;
  return (
    <div className={cx("flex", mine ? "justify-end" : "justify-start")}>
      <div className={cx("max-w-[80%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed shadow-sm", mine ? "rounded-tr-sm bg-[#d9fdd3]" : "rounded-tl-sm bg-white")}>
        {m.kind === "voice" && !real && (
          <div className="mb-1.5 flex items-center gap-2 rounded-lg bg-black/[0.04] px-2 py-1.5">
            <PlayCircle size={20} className="shrink-0 text-[#128c7e]" />
            <Waveform />
            <span className="text-[10.5px] text-ink-3">0:{String(12 + (m.text.length % 40)).padStart(2, "0")}</span>
          </div>
        )}
        {(m.kind === "image" || m.kind === "pdf") && (
          <div className="mb-1 flex items-center gap-2 rounded-lg bg-black/[0.04] px-2 py-1.5 text-[12px]">
            {m.kind === "pdf" ? <FileText size={16} className="text-bad" /> : <ImageIcon size={16} className="text-accent" />}
            <span className="truncate font-medium">{m.attachmentName ?? m.text}</span>
            {!real && <Tag tone="ok">{m.kind === "pdf" ? "PDF brief · extracted" : "Image · read"}</Tag>}
          </div>
        )}
        {m.kind === "voice" && !real && <p className="mb-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-3">Transcript ({LANG_LABEL[lang]})</p>}
        {!(m.kind !== "text" && m.kind !== "voice" && m.text === m.attachmentName) && <p className="whitespace-pre-wrap">{m.text}</p>}
        <div className="mt-1 flex flex-wrap items-center justify-end gap-1">
          {!mine && (m.intents ?? []).map((i) => <Tag key={i} tone={INTENT_LABEL[i].tone} className="!text-[9.5px]">{INTENT_LABEL[i].label}</Tag>)}
          {mine && <span className="text-[10px] font-semibold text-ink-3">{m.from === "ai" ? "AI" : "You"} ·</span>}
          <span className="text-[10px] text-ink-3">{fmtTime(m.at)}</span>
          {mine && <Delivery m={m} />}
        </div>
        {mine && m.delivery && (m.delivery.status === "failed" || m.delivery.status === "not_connected") && (
          <p className={cx("mt-1 text-right text-[10.5px] font-medium", m.delivery.status === "failed" ? "text-bad" : "text-warn")}>Not delivered: {m.delivery.error}</p>
        )}
      </div>
    </div>
  );
}

function DraftCard({ m }: { m: Message }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="flex justify-end">
      <div className="w-full max-w-[86%] rounded-2xl border-2 border-dashed border-accent/50 bg-accent-soft/50 p-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-accent-ink">
          <Sparkles size={13} /> AI draft, waiting for you
        </div>
        {m.needsApproval && <p className="mb-2 text-[11.5px] text-ink-2">Why it&apos;s waiting: {m.needsApproval}</p>}
        {editing === null ? (
          <p className="whitespace-pre-wrap rounded-xl bg-white px-3 py-2 text-[13px] leading-relaxed">{m.text}</p>
        ) : (
          <Textarea value={editing} onChange={(e) => setEditing(e.target.value)} rows={4} aria-label="Edit draft" />
        )}
        <div className="mt-2 flex flex-wrap justify-end gap-1.5">
          <Button size="sm" variant="danger" onClick={() => { rejectDraft(m.id); toast("Draft discarded"); }}><Trash2 size={12} /> Discard</Button>
          <Button size="sm" onClick={() => setEditing(editing === null ? m.text : null)}><Pencil size={12} /> {editing === null ? "Edit" : "Cancel edit"}</Button>
          <Button size="sm" variant="accent" onClick={() => { approveDraft(m.id, editing ?? undefined); toast("Sent to customer", "ok"); }}><Send size={12} /> {editing === null ? "Approve & send" : "Send edited"}</Button>
        </div>
      </div>
    </div>
  );
}

function Thread({ convId, onBack }: { convId: string; onBack: () => void }) {
  const s = useStore();
  const conv = s.conversations.find((c) => c.id === convId)!;
  const cust = s.customers.find((c) => c.id === conv.customerId)!;
  const e = enquiryFor(s, convId);
  const lang: Lang = e?.req.language ?? cust.language;
  const msgs = s.messages.filter((m) => m.convId === convId && m.status !== "rejected").sort((a, b) => a.at.localeCompare(b.at));
  const [reply, setReply] = useState("");
  const [simOpen, setSimOpen] = useState(false);
  const demo = useStoreStatus().mode === "demo";
  const [sim, setSim] = useState("");
  const [kind, setKind] = useState<Message["kind"]>("text");

  const simulate = (text: string) => {
    if (!text.trim()) return;
    const x = extract(text);
    const intents = x.intents.map((i) => INTENT_LABEL[i].label).join(", ");
    const fields = x.summary.length ? x.summary.join(" · ") : "";
    receiveCustomerMessage(convId, text.trim(), kind);
    setSim("");
    toast(`AI understood: ${intents || "general"}${fields ? ` · ${fields}` : ""}`, "accent");
  };

  return (
    <>
      <div className="flex items-center gap-2.5 border-b border-line px-3 py-2.5">
        <button onClick={onBack} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-bg-2 md:hidden" aria-label="Back to conversations"><ArrowLeft size={16} /></button>
        <Avatar name={cust.name} size={34} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[13.5px] font-semibold">{cust.name} <ChannelBadge ch={conv.channel} size={14} /></p>
          <p className="truncate text-[11px] text-ink-3">{cust.phone ?? cust.handle ?? cust.email} · {cust.city} · writes in {LANG_LABEL[lang]}</p>
        </div>
        <label className="hidden items-center gap-1.5 text-[11.5px] font-medium text-ink-2 sm:flex" title="When paused, the AI only drafts and never sends">
          {conv.aiPaused ? <PauseCircle size={14} className="text-warn" /> : <Bot size={14} className="text-ok" />}
          AI {conv.aiPaused ? "paused" : "on"}
          <Toggle checked={!conv.aiPaused} onChange={(v) => setConversation(convId, { aiPaused: !v })} label="AI replies" />
        </label>
        <Button size="sm" variant={conv.takenOver ? "primary" : "ghost"} onClick={() => { setConversation(convId, { takenOver: !conv.takenOver, aiPaused: !conv.takenOver }); toast(conv.takenOver ? "Handed back to AI" : "You're handling this chat. AI paused."); }}>
          {conv.takenOver ? <><Bot size={12} /> Hand back to AI</> : <><Hand size={12} /> Take over</>}
        </Button>
      </div>

      {conv.takenOver && <div className="bg-ink px-3 py-1.5 text-center text-[11.5px] text-white">You&apos;ve taken over. The AI won&apos;t reply in this chat until you hand it back.</div>}

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-wa px-3 py-4 sm:px-5">
        {msgs.map((m, i) => {
          const day = m.at.slice(0, 10);
          const sep = i === 0 || msgs[i - 1].at.slice(0, 10) !== day;
          return (
            <div key={m.id} className="space-y-2">
              {sep && <div className="flex justify-center"><span className="rounded-md bg-white/80 px-2 py-0.5 text-[10.5px] font-medium text-ink-3 shadow-sm">{fmtDate(day, { dow: true })}</span></div>}
              {m.status === "draft" ? <DraftCard m={m} /> : <Bubble m={m} lang={lang} />}
            </div>
          );
        })}
      </div>

      {/* simulate (demo only: in the live workspace a fake message would trigger real replies) */}
      {demo && <div className="border-t border-line bg-bg/70">
        <button onClick={() => setSimOpen(!simOpen)} className="flex w-full items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-semibold text-ink-3 hover:text-ink">
          <FlaskConical size={12} /> Demo: simulate a message from {cust.name.split(" ")[0]} {simOpen ? "▾" : "▸"}
        </button>
        {simOpen && (
          <div className="space-y-2 px-3 pb-3">
            <div className="flex flex-wrap gap-1">
              {SAMPLES[lang].map((t) => (
                <button key={t} onClick={() => setSim(t)} className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] hover:border-ink/30">{t}</button>
              ))}
            </div>
            <form className="flex gap-1.5" onSubmit={(ev) => { ev.preventDefault(); simulate(sim); }}>
              <Select value={kind} onChange={(ev) => setKind(ev.target.value as Message["kind"])} className="!w-[118px] shrink-0" aria-label="Message type">
                <option value="text">Text</option>
                <option value="voice">Voice note</option>
                <option value="image">Image</option>
              </Select>
              <Input value={sim} onChange={(ev) => setSim(ev.target.value)} placeholder={kind === "voice" ? "Voice note transcript…" : "Type as the customer…"} />
              <Button type="submit" variant="subtle" disabled={!sim.trim()}>Receive</Button>
            </form>
          </div>
        )}
      </div>}

      <form
        className="flex items-end gap-2 border-t border-line bg-surface p-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (!reply.trim()) return;
          sendOwnerReply(convId, reply.trim());
          setReply("");
        }}
      >
        <Textarea
          value={reply}
          onChange={(ev) => setReply(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" && !ev.shiftKey) {
              ev.preventDefault();
              (ev.currentTarget.form as HTMLFormElement).requestSubmit();
            }
          }}
          rows={1}
          placeholder={`Reply as ${s.business.name}…`}
          className="max-h-32 min-h-9 resize-none"
          aria-label="Your reply"
        />
        <Button type="submit" variant="primary" disabled={!reply.trim()} aria-label="Send"><Send size={14} /></Button>
      </form>
    </>
  );
}

/* ---------------- live order panel ---------------- */

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1 text-[12.5px]">
      <span className="shrink-0 text-ink-3">{k}</span>
      <span className="min-w-0 text-right font-medium">{v ?? <span className="text-ink-3">-</span>}</span>
    </div>
  );
}

function LiveOrder({ convId }: { convId: string }) {
  const s = useStore();
  const conv = s.conversations.find((c) => c.id === convId)!;
  const cust = s.customers.find((c) => c.id === conv.customerId)!;
  const e = enquiryFor(s, convId);
  if (!e) return <div className="p-4"><Empty title="No order yet" sub="When this customer asks for something, the AI builds the order here." /></div>;
  const r = e.req;
  const q = latestQuote(s, e);
  const calc = q ? calcQuote(q, s.products, s.rules) : undefined;
  const missing = missingInfo(r, q?.items ?? [], s.products);
  const open = e.conflicts.filter((c) => !c.resolved);
  const pname = (id: string) => s.products.find((p) => p.id === id)?.name ?? id;
  const lang = r.language ?? cust.language;

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ok" /> Live order</p>
        <Tag tone="neutral">{e.stage}</Tag>
      </div>
      <Panel className="p-3">
        <p className="text-[14px] font-semibold">{e.title}</p>
        <p className="mt-0.5 text-[11px] text-ink-3">Updated {fmtTime(e.updatedAt)} · {e.revisions.length} changes tracked · {LANG_LABEL[lang]}</p>
        <div className="mt-2 divide-y divide-line-2">
          <Row k="Occasion" v={r.occasion} />
          <Row k="For" v={r.recipient} />
          <Row k="Gifts" v={r.quantity} />
          <Row k="Budget" v={r.budget ? inr(r.budget) : undefined} />
          <Row k="Packaging" v={r.packaging ? `${r.packaging}${r.individuallyWrapped ? " · each wrapped" : ""}` : r.individuallyWrapped ? "Each wrapped" : undefined} />
          <Row k="Location" v={[r.location, r.pin].filter(Boolean).join(" · ") || undefined} />
          <Row k="Address" v={r.address} />
          <Row k="Deliver by" v={r.deliverBy ? fmtDate(r.deliverBy, { dow: true }) : r.deliverByText} />
        </div>
        {(r.likes.length > 0 || r.include.length > 0 || r.exclude.length > 0) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {r.likes.map((l) => <Tag key={l}>♥ {l}</Tag>)}
            {r.include.map((id) => <Tag key={id} tone="ok">+ {pname(id)}</Tag>)}
            {r.exclude.map((id) => <Tag key={id} tone="bad" className="line-through">{pname(id)}</Tag>)}
          </div>
        )}
      </Panel>

      {open.map((c) => (
        <Panel key={c.id} className="border-warn/40 bg-warn-soft/50 p-3">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-warn"><Split size={13} /> Conflict: {c.field}</p>
          <p className="mt-1 text-[12px] text-ink-2">{c.message}</p>
          <div className="mt-2 flex flex-col gap-1">
            {c.options.map((o) => <Button key={o} size="sm" className="justify-start" onClick={() => { resolveConflict(e.id, c.id, o); toast("Conflict resolved"); }}>{o}</Button>)}
          </div>
        </Panel>
      ))}

      {q && calc && (
        <Panel className="p-3">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-semibold">Quote v{q.version} · {q.label}</p>
            <Tag tone={q.status === "accepted" ? "ok" : q.status === "awaiting_approval" ? "accent" : "neutral"}>{q.status.replace("_", " ")}</Tag>
          </div>
          <p className="mt-1 font-display text-[22px] font-semibold tracking-[-0.02em]">{inr(calc.finalPrice)}</p>
          <p className="mb-2 text-[11px] text-ink-3">{calc.itemCount} gifts · profit {inr(calc.profit)} · cost {inr(calc.totalCost)}</p>
          <MarginBar margin={calc.margin} floor={s.rules.minMargin} />
          <Link href={`${base()}/quotes?q=${q.id}`} className="mt-2 inline-block text-[12px] font-semibold text-accent-ink hover:underline">Open quote →</Link>
        </Panel>
      )}

      <Panel className="p-3">
        <p className="text-[12.5px] font-semibold">Missing details</p>
        {missing.length ? (
          <>
            <ul className="mt-1.5 space-y-1">
              {missing.map((m) => (
                <li key={m.key} className="flex justify-between gap-2 text-[12px]"><span className="font-medium">{m.label}</span><span className="text-right text-ink-3">{m.why}</span></li>
              ))}
            </ul>
            <Button size="sm" variant="subtle" className="mt-2 w-full" onClick={() => { sendOwnerReply(convId, askMissing(missing, lang, cust.name.split(" ")[0])); toast(`Asked for ${missing.length} details in ${LANG_LABEL[lang]}`); }}>
              <Sparkles size={12} /> Ask for missing details
            </Button>
          </>
        ) : (
          <p className="mt-1 text-[12px] text-ok">Everything needed is collected ✓</p>
        )}
      </Panel>

      <div className="flex gap-2">
        <Link href={`${base()}/enquiries?e=${e.id}`} className="flex-1"><Button size="sm" className="w-full">Open enquiry</Button></Link>
        {e.orderId && <Link href={`${base()}/orders?o=${encodeURIComponent(e.orderId)}`} className="flex-1"><Button size="sm" className="w-full">Order {e.orderId}</Button></Link>}
      </div>
      {calc && <p className="text-center text-[10.5px] text-ink-3">Margin floor {pct(s.rules.minMargin, 0)} is enforced by code, not the AI.</p>}
    </div>
  );
}

/* ---------------- add enquiry ---------------- */

type Src = "paste" | "voice" | "pdf" | "manual";

function AddEnquiry({ open, onClose, onOpenChat }: { open: boolean; onClose: () => void; onOpenChat: (convId: string) => void }) {
  const s = useStore();
  const router = useRouter();
  const [src, setSrc] = useState<Src>("paste");
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const e = created ? s.enquiries.find((x) => x.id === created) : undefined;

  const reset = () => { setCreated(null); setText(""); setName(""); setFileName(""); };
  const close = () => { reset(); onClose(); };

  const srcs: { v: Src; label: string; icon: typeof Mic }[] = [
    { v: "paste", label: "Paste chat", icon: ClipboardPaste },
    { v: "voice", label: "Voice note", icon: Mic },
    { v: "pdf", label: "PDF / email", icon: FileText },
    { v: "manual", label: "Manual note", icon: UserRound },
  ];

  return (
    <Modal
      open={open}
      onClose={close}
      title={e ? "Enquiry created" : "Add an enquiry"}
      width={620}
      footer={
        e ? (
          <>
            <Button onClick={reset}>Add another</Button>
            <Button onClick={() => { const id = e.convId!; reset(); onOpenChat(id); }}>Open chat</Button>
            <Button variant="primary" onClick={() => router.push(`${base()}/enquiries?e=${e.id}`)}>Open enquiry</Button>
          </>
        ) : (
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!text.trim()}
              onClick={() => {
                const raw = src === "paste" ? text : `${name || "Customer"}: ${text.replace(/\n+/g, " ")}`;
                const id = createEnquiryFromPaste(raw, name, src === "manual" ? "manual" : src === "pdf" ? "email" : channel);
                setCreated(id);
                toast("Order details extracted", "ok");
              }}
            >
              <Sparkles size={14} /> Extract order
            </Button>
          </>
        )
      }
    >
      {e ? (
        <div className="space-y-3">
          <p className="text-[13px] text-ink-2">The AI read the {src === "paste" ? "chat" : src === "voice" ? "voice note" : src === "pdf" ? "document" : "note"} and built this order. Anything missing is listed so you can ask for it in one tap.</p>
          <Panel className="p-3">
            <p className="font-semibold">{e.title}</p>
            <div className="mt-2 grid grid-cols-2 gap-x-4 divide-line-2">
              <Row k="Gifts" v={e.req.quantity} />
              <Row k="Budget" v={e.req.budget ? inr(e.req.budget) : undefined} />
              <Row k="Occasion" v={e.req.occasion} />
              <Row k="For" v={e.req.recipient} />
              <Row k="Deliver by" v={e.req.deliverBy ? fmtDate(e.req.deliverBy) : e.req.deliverByText} />
              <Row k="PIN" v={e.req.pin} />
              <Row k="Language" v={LANG_LABEL[e.req.language ?? "en"]} />
              <Row k="Wrapped" v={e.req.individuallyWrapped ? "Each one" : undefined} />
            </div>
            {(e.req.likes.length > 0 || e.req.include.length > 0) && (
              <div className="mt-2 flex flex-wrap gap-1">
                {e.req.likes.map((l) => <Tag key={l}>♥ {l}</Tag>)}
                {e.req.include.map((id) => <Tag key={id} tone="ok">+ {s.products.find((p) => p.id === id)?.name}</Tag>)}
              </div>
            )}
          </Panel>
          {missingInfo(e.req).length > 0 && (
            <p className="text-[12px] text-warn">Still missing: {missingInfo(e.req).map((m) => m.label).join(", ")}</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {srcs.map((x) => (
              <button key={x.v} onClick={() => { setSrc(x.v); setText(""); setFileName(""); }} className={cx("flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[12px] font-semibold transition", src === x.v ? "border-ink bg-surface shadow-sm" : "border-line text-ink-2 hover:bg-surface")}>
                <x.icon size={17} /> {x.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer name"><Input value={name} onChange={(ev) => setName(ev.target.value)} placeholder="e.g. Sneha Joshi" /></Field>
            <Field label="Channel">
              <Select value={src === "manual" ? "manual" : src === "pdf" ? "email" : channel} disabled={src === "manual" || src === "pdf"} onChange={(ev) => setChannel(ev.target.value as Channel)}>
                {(["whatsapp", "instagram", "email", "website", "manual"] as Channel[]).map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}
              </Select>
            </Field>
          </div>
          {(src === "voice" || src === "pdf") && (
            <button
              type="button"
              onClick={() => { setFileName(src === "voice" ? "voice-note-0:38.ogg" : "dealer_hampers_brief.pdf"); setText(src === "voice" ? SAMPLE_VOICE : SAMPLE_PDF); if (!name) setName(src === "voice" ? "Hiral Shah" : "Mehul (Sunrise Tiles)"); }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface px-4 py-5 text-[12.5px] text-ink-2 hover:border-ink/30"
            >
              <Upload size={16} /> {fileName ? <span className="font-semibold">{fileName} · {src === "voice" ? "transcribed" : "text extracted"} ✓</span> : <>Choose a sample {src === "voice" ? "voice note" : "PDF"} (simulated upload)</>}
            </button>
          )}
          <Field label={src === "paste" ? "Paste the WhatsApp / Instagram chat" : src === "voice" ? "Transcript" : src === "pdf" ? "Extracted text" : "What did the customer ask for?"} hint={src === "paste" ? "Export chat → paste. Lines from “Me:” are treated as your replies." : undefined}>
            <Textarea value={text} onChange={(ev) => setText(ev.target.value)} rows={7} placeholder={src === "manual" ? "e.g. Walk-in, 12 gifts for her sister, ₹2500, needs by 24 Dec, Surat 395007" : ""} className="font-mono text-[12px]" />
          </Field>
          {src === "paste" && (
            <button type="button" onClick={() => { setText(SAMPLE_CHAT); if (!name) setName("Sneha Joshi"); }} className="text-[12px] font-semibold text-accent-ink hover:underline">Fill a sample Hinglish chat</button>
          )}
        </div>
      )}
    </Modal>
  );
}
