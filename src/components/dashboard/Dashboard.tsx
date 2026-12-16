"use client";

import { useState } from "react";
import {
  AlertTriangle, ArrowUpRight, Bell, BookOpen, Check, ChevronDown, Clock, FileText, Hand, Inbox,
  LayoutDashboard, ListChecks, Mail, Mic, Package, Paperclip, Pencil, Plus, Send, Settings,
  Sparkles, Truck, Wallet,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import {
  attention, conversations, dispatch, extracted, inr, kpis, pipeline, quoteItems, quoteOverheads, revenue, thread,
  type Channel, type View,
} from "./data";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- small pieces ---------- */

export function ChannelBadge({ ch, size = 16 }: { ch: Channel; size?: number }) {
  const s = { width: size, height: size };
  if (ch === "whatsapp")
    return (
      <span style={s} className="grid place-items-center rounded-full bg-[#25d366] text-white" title="WhatsApp">
        <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="currentColor" aria-hidden><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm4.6 12.6c-.2.6-1.1 1.1-1.6 1.2-.4 0-.9.1-2.9-.7-2.4-1-4-3.4-4.1-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.6-.3h.5c.2 0 .4 0 .6.4l.8 2c.1.2.1.3 0 .5l-.4.5c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.2.5.3 0 .1 0 .6-.1 1.1Z" /></svg>
      </span>
    );
  if (ch === "instagram")
    return (
      <span style={s} className="grid place-items-center rounded-[5px] bg-[linear-gradient(45deg,#f9a03f,#e1306c,#833ab4)] text-white" title="Instagram">
        <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /></svg>
      </span>
    );
  return (
    <span style={s} className="grid place-items-center rounded-full bg-[#3b6fe0] text-white" title="Email">
      <Mail size={size * 0.58} strokeWidth={2.5} />
    </span>
  );
}

const toneCls = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-bg-2 text-ink-2",
};
function Tag({ tone, children }: { tone: keyof typeof toneCls; children: React.ReactNode }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium", toneCls[tone])}>{children}</span>;
}

function Sparkline({ data }: { data: number[] }) {
  const w = 84, h = 28, max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return (
    <svg width={w} height={h} aria-hidden className="overflow-visible">
      <path d={d + ` L${w} ${h} L0 ${h} Z`} fill="var(--color-accent)" opacity="0.08" />
      <path d={d} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r="3" fill="var(--color-accent)" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

function RevenueChart() {
  const [hover, setHover] = useState<number | null>(null);
  const W = 520, H = 170, padL = 30, padB = 22, max = 30;
  const bw = (W - padL) / revenue.length;
  const y = (v: number) => (H - padB) - (v / max) * (H - padB - 8);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Confirmed revenue per day, last 14 days, in thousands of rupees">
        {[0, 10, 20, 30].map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="var(--color-line-2)" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="var(--color-ink-3)">{t ? `${t}k` : "0"}</text>
          </g>
        ))}
        {revenue.map((r, i) => {
          const x = padL + i * bw + 2, w = bw - 4, top = y(r.v);
          return (
            <g key={r.d} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={padL + i * bw} y={0} width={bw} height={H - padB} fill="transparent" />
              <path
                d={`M${x} ${H - padB} V${top + 4} q0 -4 4 -4 h${w - 8} q4 0 4 4 V${H - padB} Z`}
                fill={hover === null || hover === i ? "var(--color-accent)" : "#ffc7b0"}
                style={{ transition: "fill .15s" }}
              />
              {(i % 3 === 0 || i === revenue.length - 1) && (
                <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize="9" fill="var(--color-ink-3)">{r.d}</text>
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-[11px] text-white shadow-lg"
          style={{ left: `${((padL + hover * bw + bw / 2) / W) * 100}%`, top: `${(y(revenue[hover].v) / H) * 100}%`, marginTop: -6 }}
        >
          <div className="text-white/60">{revenue[hover].d}</div>
          <div className="font-semibold">{inr(revenue[hover].v * 1000)}</div>
        </div>
      )}
    </div>
  );
}

/* ---------- shell ---------- */

const nav: { id: View | string; label: string; icon: React.ElementType; count?: number }[] = [
  { id: "overview", label: "Home", icon: LayoutDashboard },
  { id: "inbox", label: "Inbox", icon: Inbox, count: 3 },
  { id: "orders", label: "Orders", icon: Package },
  { id: "quote", label: "Quotations", icon: FileText, count: 2 },
  { id: "production", label: "Production", icon: ListChecks },
  { id: "catalogue", label: "Catalogue", icon: BookOpen },
  { id: "payments", label: "Payments", icon: Wallet },
];

function Sidebar({ view, onView }: { view: View; onView: (v: View) => void }) {
  return (
    <aside className="flex w-[212px] shrink-0 flex-col border-r border-line bg-bg px-3 py-4">
      <div className="flex items-center gap-2 px-2">
        <LogoMark size={24} />
        <span className="font-display text-[18px] font-bold tracking-[-0.04em]">docket</span>
      </div>
      <button className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-2 text-left text-[12.5px] shadow-[0_1px_0_rgb(0_0_0/0.03)]">
        <span className="grid h-6 w-6 place-items-center rounded-md bg-accent text-[11px] font-bold text-white">T</span>
        <span className="flex-1 leading-tight"><b className="block font-semibold">Tadaa Gifts</b><span className="text-[10.5px] text-ink-3">Growth plan</span></span>
        <ChevronDown size={14} className="text-ink-3" />
      </button>
      <nav className="mt-5 flex flex-col gap-0.5">
        {nav.map((n) => {
          const active = n.id === view;
          const clickable = ["overview", "inbox", "orders", "quote"].includes(n.id);
          return (
            <button
              key={n.id}
              onClick={() => clickable && onView(n.id as View)}
              className={cx(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition-colors",
                active ? "bg-surface font-semibold text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-line" : "text-ink-2 hover:bg-bg-2",
                !clickable && "cursor-default opacity-70",
              )}
            >
              <n.icon size={15} strokeWidth={active ? 2.3 : 1.9} className={active ? "text-accent" : ""} />
              <span className="flex-1 text-left">{n.label}</span>
              {n.count ? <span className="rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white">{n.count}</span> : null}
            </button>
          );
        })}
      </nav>
      <div className="mt-5 px-2.5 text-[10.5px] font-medium uppercase tracking-wider text-ink-3">AI</div>
      <div className="mt-1.5 flex flex-col gap-0.5">
        <span className="flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] text-ink-2"><Sparkles size={15} />Ask Docket</span>
        <span className="flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] text-ink-2"><Settings size={15} />Rules & automation</span>
      </div>
      <div className="mt-auto rounded-xl border border-line bg-surface p-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold">AI mode</span>
          <Tag tone="ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" />Semi-auto</Tag>
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-ink-3">Replies automatically. Quotes &amp; discounts wait for you.</p>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-bg-2"><div className="h-full w-[62%] rounded-full bg-ink" /></div>
        <p className="mt-1 text-[10.5px] text-ink-3">310 / 500 AI enquiries this month</p>
      </div>
    </aside>
  );
}

function Topbar({ title, sub }: { title: string; sub: string }) {
  return (
    <header className="flex items-center gap-3 border-b border-line bg-surface/70 px-6 py-3 backdrop-blur">
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-[19px] font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="text-[11.5px] text-ink-3">{sub}</p>
      </div>
      <div className="flex w-[300px] items-center gap-2 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[12px] text-ink-3">
        <Sparkles size={14} className="text-accent" />
        <span className="flex-1 truncate whitespace-nowrap">Ask Docket: “which payments are pending?”</span>
        <kbd className="rounded border border-line bg-surface px-1 font-mono text-[10px]">⌘K</kbd>
      </div>
      <button className="relative grid h-8 w-8 place-items-center rounded-lg border border-line bg-surface text-ink-2" aria-label="Notifications">
        <Bell size={15} />
        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
      </button>
      <button className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-[7px] text-[12px] font-semibold text-white"><Plus size={14} />New order</button>
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#f3c4a2] text-[11px] font-bold text-[#7a3a10]">MJ</span>
    </header>
  );
}

const panel = "rounded-2xl border border-line bg-surface";

/* ---------- views ---------- */

function OverviewView() {
  return (
    <div className="grid grid-cols-12 gap-4 p-6">
      <div className={cx(panel, "col-span-12 flex items-start gap-3 border-accent/25 bg-[linear-gradient(100deg,#fff4ee,#fff_60%)] p-4")}>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-white"><Sparkles size={16} /></span>
        <div className="flex-1 text-[13px] leading-relaxed text-ink-2">
          <b className="text-ink">Daily briefing.</b> 3 orders are at risk of missing dispatch: Riya&apos;s box is waiting on the Spotify plaque print, and two customers
          haven&apos;t sent photos. 5 quotes worth <b className="text-ink">₹16,500</b> are awaiting replies. I&apos;ve drafted follow-ups for all of them.
        </div>
        <button className="shrink-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] font-semibold">Review 5 drafts</button>
      </div>

      {kpis.map((k) => (
        <div key={k.label} className={cx(panel, "col-span-3 p-4")}>
          <p className="text-[11.5px] font-medium text-ink-3">{k.label}</p>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <p className="font-display text-[24px] font-semibold tracking-[-0.03em]">{k.value}</p>
            <Sparkline data={k.trend} />
          </div>
          <p className="mt-1 text-[11px] text-ink-3">{k.delta}</p>
        </div>
      ))}

      <div className={cx(panel, "col-span-7 p-4")}>
        <div className="flex items-baseline justify-between">
          <div>
            <h3 className="text-[13.5px] font-semibold">Confirmed revenue</h3>
            <p className="text-[11px] text-ink-3">Last 14 days · hover a bar</p>
          </div>
          <p className="font-display text-[20px] font-semibold tracking-tight">₹2,18,000</p>
        </div>
        <div className="mt-2"><RevenueChart /></div>
      </div>

      <div className={cx(panel, "col-span-5 p-4")}>
        <div className="flex items-center justify-between">
          <h3 className="text-[13.5px] font-semibold">Needs your attention</h3>
          <Tag tone="bad">{attention.length} open</Tag>
        </div>
        <ul className="mt-2 divide-y divide-line-2">
          {attention.map((a) => (
            <li key={a.who} className="flex items-center gap-3 py-2.5">
              <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full", a.tone === "bad" ? "bg-bad-soft text-bad" : a.tone === "warn" ? "bg-warn-soft text-warn" : "bg-bg-2 text-ink-2")}>
                {a.tone === "neutral" ? <Hand size={13} /> : <AlertTriangle size={13} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold">{a.who}</p>
                <p className="truncate text-[11.5px] text-ink-3">{a.what}</p>
              </div>
              <button className="rounded-md border border-line px-2 py-1 text-[11px] font-semibold hover:bg-bg">{a.action}</button>
            </li>
          ))}
        </ul>
      </div>

      <div className={cx(panel, "col-span-12 p-4")}>
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-[13.5px] font-semibold"><Truck size={15} className="text-ink-3" />Dispatching in the next 48 hours</h3>
          <span className="text-[11.5px] text-ink-3">3 orders</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {dispatch.map((d) => (
            <div key={d.id} className="rounded-xl border border-line-2 bg-bg/60 p-3">
              <div className="flex items-center justify-between text-[11px]"><span className="font-mono text-ink-3">{d.id}</span><Tag tone={d.pct < 50 ? "warn" : "neutral"}>{d.status}</Tag></div>
              <p className="mt-1.5 text-[12.5px] font-semibold">{d.who}</p>
              <p className="text-[11.5px] text-ink-3">{d.item}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line-2"><div className={cx("h-full rounded-full", d.pct < 50 ? "bg-warn" : "bg-ok")} style={{ width: d.pct + "%" }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InboxView() {
  return (
    <div className="grid h-full grid-cols-[270px_1fr_290px]">
      <div className="flex flex-col border-r border-line bg-surface">
        <div className="flex gap-1 border-b border-line p-2 text-[11.5px]">
          {["All", "Needs you", "AI handling"].map((t, i) => (
            <span key={t} className={cx("rounded-md px-2 py-1", i === 0 ? "bg-bg-2 font-semibold" : "text-ink-3")}>{t}</span>
          ))}
        </div>
        <ul className="flex-1 overflow-hidden">
          {conversations.map((c, i) => (
            <li key={c.id} className={cx("flex gap-2.5 border-b border-line-2 px-3 py-2.5", i === 0 && "bg-accent-soft/50")}>
              <div className="relative">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-bg-2 text-[11px] font-bold text-ink-2">{c.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}</span>
                <span className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-surface"><ChannelBadge ch={c.channel} size={13} /></span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between"><b className="truncate text-[12.5px]">{c.name}</b><span className="text-[10px] text-ink-3">{c.time}</span></div>
                <p className="truncate text-[11.5px] text-ink-3">{c.last}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="rounded bg-bg-2 px-1 font-mono text-[9.5px] text-ink-2">{c.lang}</span>
                  <span className="text-[10.5px] text-ink-3">{c.status}</span>
                  {c.unread ? <span className="ml-auto rounded-full bg-accent px-1.5 text-[9.5px] font-bold text-white">{c.unread}</span> : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col bg-[#f4efe6]">
        <div className="flex items-center gap-2.5 border-b border-line bg-surface px-4 py-2.5">
          <ChannelBadge ch="whatsapp" size={18} />
          <div className="flex-1"><b className="text-[13px]">Priya S.</b><p className="text-[10.5px] text-ink-3">WhatsApp · 98••• ••210</p></div>
          <button className="rounded-md border border-line px-2 py-1 text-[11px] font-semibold">Pause AI</button>
          <button className="rounded-md bg-ink px-2 py-1 text-[11px] font-semibold text-white">Take over</button>
        </div>
        <div className="flex flex-1 flex-col gap-2 overflow-hidden px-5 py-4">
          {thread.map((m, i) => (
            <div key={i} className={cx("max-w-[76%] rounded-xl px-3 py-2 text-[12px] leading-relaxed shadow-[0_1px_0_rgb(0_0_0/0.05)]", m.from === "ai" ? "self-end rounded-tr-sm bg-wa" : "self-start rounded-tl-sm bg-white")}>
              {m.from === "ai" && <span className="mb-0.5 flex items-center gap-1 font-mono text-[9.5px] text-ok"><Sparkles size={10} />sent by Docket</span>}
              {m.from === "voice" ? (
                <>
                  <span className="flex items-center gap-2 text-[11px] text-ink-3"><span className="grid h-5 w-5 place-items-center rounded-full bg-wa-head text-white"><Mic size={11} /></span>Voice note · 0:14 · transcribed</span>
                  <p className="mt-1 border-t border-dashed border-line pt-1 italic text-ink-2">“{m.text}”</p>
                </>
              ) : (
                <p>{m.text}</p>
              )}
              <span className="block text-right text-[9.5px] text-ink-3">{m.time}</span>
            </div>
          ))}
          <div className="mt-auto self-end w-[80%] rounded-xl border-2 border-dashed border-accent/50 bg-white p-3 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 font-mono text-[10px] text-accent"><Sparkles size={11} />Draft · needs approval (price change)</span>
              <span className="text-[10px] text-ink-3">margin 34.6% ✓</span>
            </div>
            <p className="mt-1.5 leading-relaxed">Done! Swapped the perfume for an analog watch ⌚ Total stays <b>₹4,999</b>, same delivery before 25 Dec.</p>
            <div className="mt-2 flex gap-1.5">
              <button className="flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-[11px] font-semibold text-white"><Check size={12} />Approve & send</button>
              <button className="flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-[11px] font-semibold"><Pencil size={11} />Edit</button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-line bg-surface px-4 py-2.5 text-[12px] text-ink-3">
          <Paperclip size={14} /><span className="flex-1">Type a reply, or let Docket handle it…</span><Send size={14} />
        </div>
      </div>

      <div className="flex flex-col gap-3 overflow-hidden border-l border-line bg-surface p-4">
        <div className="flex items-center justify-between"><h3 className="text-[13px] font-semibold">Order details</h3><Tag tone="warn">Quote revised</Tag></div>
        <dl className="divide-y divide-line-2 text-[12px]">
          {extracted.map((e) => (
            <div key={e.k} className={cx("flex justify-between gap-2 py-1.5", e.changed && "-mx-2 rounded-md bg-accent-soft px-2")}>
              <dt className="text-ink-3">{e.k}</dt>
              <dd className="text-right font-medium">{e.v}</dd>
            </div>
          ))}
        </dl>
        <div className="rounded-xl bg-bg p-3 text-[11.5px]">
          <p className="font-semibold">Still missing</p>
          <div className="mt-1.5 flex flex-wrap gap-1"><Tag tone="bad">T-shirt size</Tag><Tag tone="bad">2 photos</Tag><Tag tone="neutral">Card message</Tag></div>
        </div>
        <div className="rounded-xl bg-ink p-3 text-[11.5px] text-white">
          <div className="flex justify-between text-white/60"><span>Est. cost</span><span>₹3,267</span></div>
          <div className="flex justify-between text-white/60"><span>Price</span><span>₹4,999</span></div>
          <div className="mt-1.5 flex justify-between border-t border-white/15 pt-1.5 text-[13px] font-semibold"><span>Margin</span><span className="text-[#7fe0ad]">34.6% ✓</span></div>
          <p className="mt-1 text-[10px] text-white/50">Watch +₹220 absorbed. Still above your 25% floor.</p>
        </div>
      </div>
    </div>
  );
}

function OrdersView() {
  return (
    <div className="flex h-full flex-col p-6">
      <div className="mb-4 flex items-center gap-2 text-[12px]">
        {["All channels", "This month", "Assigned to me"].map((f) => (
          <span key={f} className="flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-medium">{f}<ChevronDown size={12} className="text-ink-3" /></span>
        ))}
        <span className="ml-auto text-ink-3">Pipeline value <b className="text-ink">₹1,98,997</b></span>
      </div>
      <div className="grid flex-1 grid-cols-5 gap-3">
        {pipeline.map((p) => (
          <div key={p.col} className="flex flex-col rounded-2xl bg-bg-2/70 p-2.5">
            <div className="mb-2 flex items-center justify-between px-1 text-[11.5px] font-semibold text-ink-2">
              {p.col}<span className="rounded-full bg-surface px-1.5 text-[10px] text-ink-3">{p.cards.length}</span>
            </div>
            <div className="flex flex-col gap-2">
              {p.cards.map((c) => (
                <div key={c.id} className={cx("rounded-xl border bg-surface p-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", c.tag?.tone === "bad" ? "border-bad/30" : "border-line")}>
                  <div className="flex items-center justify-between"><span className="font-mono text-[10px] text-ink-3">{c.id}</span><ChannelBadge ch={c.ch} size={14} /></div>
                  <p className="mt-1 text-[12.5px] font-semibold leading-snug">{c.title}</p>
                  <p className="text-[11px] text-ink-3">{c.who}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <b>{inr(c.value)}</b>
                    <span className="flex items-center gap-1 text-ink-3"><Clock size={11} />{c.due}</span>
                  </div>
                  {c.pct !== undefined && <div className="mt-2 h-1 overflow-hidden rounded-full bg-line-2"><div className="h-full rounded-full bg-ink" style={{ width: c.pct + "%" }} /></div>}
                  {c.tag && <div className="mt-2"><Tag tone={c.tag.tone}>{c.tag.label}</Tag></div>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuoteView() {
  const [opt, setOpt] = useState(1);
  const options = [
    { name: "Budget", price: 3999 },
    { name: "Recommended", price: 4999 },
    { name: "Premium", price: 5999 },
  ];
  const itemsCost = quoteItems.reduce((s, i) => s + i.cost, 0);
  const over = quoteOverheads.reduce((s, i) => s + i.cost, 0);
  const scale = [0.78, 1, 1.22][opt];
  const cost = Math.round(itemsCost * scale + over);
  const price = options[opt].price;
  const margin = ((price - cost) / price) * 100;
  return (
    <div className="grid h-full grid-cols-[1fr_320px] gap-4 p-6">
      <div className={cx(panel, "flex flex-col p-4")}>
        <div className="flex items-center justify-between">
          <div><h3 className="text-[14px] font-semibold">Q-118 · 28th birthday box</h3><p className="text-[11.5px] text-ink-3">Priya S. · built from your catalogue · revision 3</p></div>
          <div className="flex rounded-lg bg-bg-2 p-0.5 text-[11.5px]">
            {options.map((o, i) => (
              <button key={o.name} onClick={() => setOpt(i)} className={cx("rounded-md px-2.5 py-1 font-semibold transition", opt === i ? "bg-surface shadow-sm" : "text-ink-3")}>{o.name}</button>
            ))}
          </div>
        </div>
        <table className="mt-3 w-full text-[12px]">
          <thead><tr className="text-left text-[10.5px] uppercase tracking-wider text-ink-3"><th className="py-1.5 font-medium">Item</th><th className="font-medium">Why</th><th className="text-right font-medium">Cost</th></tr></thead>
          <tbody className="divide-y divide-line-2">
            {quoteItems.map((i) => (
              <tr key={i.name} className={i.swapped ? "bg-accent-soft/60" : ""}>
                <td className="py-[7px] font-medium">{i.name}</td>
                <td><span className={cx("text-[11px]", i.swapped ? "text-accent-ink font-medium" : "text-ink-3")}>{i.tag}</span></td>
                <td className="text-right font-mono text-[11.5px]">{inr(Math.round(i.cost * scale))}</td>
              </tr>
            ))}
            {quoteOverheads.map((o) => (
              <tr key={o.name} className="text-ink-3"><td className="py-[7px]">{o.name}</td><td /><td className="text-right font-mono text-[11.5px]">{inr(o.cost)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="mt-auto flex items-center gap-2 rounded-xl border border-line bg-bg p-2.5 text-[12px]">
          <Sparkles size={14} className="text-accent" />
          <span className="flex-1 text-ink-3">“Make it 35% margin without removing personalised gifts”</span>
          <ArrowUpRight size={14} className="text-ink-3" />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className={cx(panel, "p-4")}>
          <p className="text-[11.5px] text-ink-3">Customer pays</p>
          <p className="font-display text-[32px] font-semibold tracking-[-0.03em]">{inr(price)}</p>
          <div className="mt-3 space-y-1 text-[12px]">
            <div className="flex justify-between"><span className="text-ink-3">Total cost</span><span className="font-mono">{inr(cost)}</span></div>
            <div className="flex justify-between"><span className="text-ink-3">Gross profit</span><span className="font-mono font-semibold">{inr(price - cost)}</span></div>
          </div>
          <div className="relative mt-4 h-2.5 rounded-full bg-bg-2">
            <div className={cx("h-full rounded-full transition-all", margin >= 25 ? "bg-ok" : "bg-bad")} style={{ width: Math.min(100, margin * 2) + "%" }} />
            <div className="absolute -top-1 bottom-[-4px] w-0.5 bg-ink" style={{ left: "50%" }} />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px]"><span className="font-semibold">{margin.toFixed(1)}% margin {margin >= 25 ? "✓" : "✕"}</span><span className="text-ink-3">floor 25%</span></div>
        </div>
        <div className={cx(panel, "p-4 text-[12px]")}>
          <h4 className="font-semibold">Rules check</h4>
          <ul className="mt-2 space-y-1.5">
            {[
              ["Margin above 25%", margin >= 25],
              ["Discount within 5%", true],
              ["Prep time fits 25 Dec", true],
              ["All items in stock", opt !== 2],
            ].map(([l, ok]) => (
              <li key={l as string} className="flex items-center gap-2">
                <span className={cx("grid h-4 w-4 place-items-center rounded-full", ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>{ok ? <Check size={10} strokeWidth={3} /> : "!"}</span>
                <span className={ok ? "" : "text-bad"}>{l as string}{!ok && " (premium watch: 2 left)"}</span>
              </li>
            ))}
          </ul>
        </div>
        <button className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-[12.5px] font-semibold text-white"><Send size={13} />Approve & send on WhatsApp</button>
      </div>
    </div>
  );
}

const titles: Record<View, [string, string]> = {
  overview: ["Good morning, Tadaa 👋", "Monday, 14 December · 18 new enquiries overnight"],
  inbox: ["Inbox", "WhatsApp, Instagram & email in one place"],
  orders: ["Orders", "Every enquiry from first message to dispatch"],
  quote: ["Quotation builder", "Priced from your real costs, checked against your rules"],
};

export function Dashboard({ view: controlled, onViewChange, className = "" }: { view?: View; onViewChange?: (v: View) => void; className?: string }) {
  const [internal, setInternal] = useState<View>("overview");
  const view = controlled ?? internal;
  const setView = (v: View) => (onViewChange ? onViewChange(v) : setInternal(v));
  return (
    <div className={cx("flex bg-bg text-ink", className)}>
      <Sidebar view={view} onView={setView} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={titles[view][0]} sub={titles[view][1]} />
        <main key={view} className="min-h-0 flex-1 animate-rise overflow-hidden">
          {view === "overview" && <OverviewView />}
          {view === "inbox" && <InboxView />}
          {view === "orders" && <OrdersView />}
          {view === "quote" && <QuoteView />}
        </main>
      </div>
    </div>
  );
}
