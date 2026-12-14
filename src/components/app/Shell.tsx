"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Home, Inbox, ClipboardList, FileText, Package, Factory, Boxes, Truck, Wallet, BellRing, Sparkles, BarChart3, SlidersHorizontal, Plug, Menu, X, RotateCcw, Search, ExternalLink, LogOut, Loader2, CloudOff, UserPlus,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { useStore, useStoreStatus, switchMode, resetDemo, base } from "@/lib/store";
import { askAssistant, updateRules } from "@/lib/actions";
import { computeFollowUps } from "@/lib/engine/followups";
import { cx } from "@/lib/format";
import { fmtDate, TODAY } from "@/lib/dates";
import type { Mode } from "@/lib/types";
import { Toaster, toast } from "./ui";

type NavItem = { href: string; label: string; icon: typeof Home; badge?: number; tone?: "accent" | "bad" };

export const MODE_LABEL: Record<Mode, string> = { copilot: "Copilot", semi: "Semi-auto", autopilot: "Autopilot" };

/** The dashboard frame. `live` = the real workspace from the server (/app); otherwise the demo (/dashboard). */
export function AppShell({ children, live = false }: { children: React.ReactNode; live?: boolean }) {
  const s = useStore();
  const st = useStoreStatus();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    switchMode(live ? "live" : "demo");
  }, [live]);
  useEffect(() => {
    if (live && st.unauthorized) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [live, st.unauthorized, path, router]);
  const showContent = live ? st.mode === "live" && st.ready : st.mode === "demo";

  const counts = useMemo(() => {
    const drafts = s.messages.filter((m) => m.status === "draft").length;
    const unread = s.conversations.reduce((a, c) => a + c.unread, 0);
    const fu = computeFollowUps(s).length;
    const newEnq = s.enquiries.filter((e) => e.stage === "new" || e.conflicts.some((c) => !c.resolved)).length;
    const approval = s.quotes.filter((x) => x.status === "awaiting_approval").length;
    const claims = s.payments.filter((p) => p.status === "claimed").length;
    return { drafts, unread, fu, newEnq, approval, claims };
  }, [s]);

  const groups: { title?: string; items: NavItem[] }[] = [
    { items: [{ href: `${base()}`, label: "Home", icon: Home }] },
    {
      title: "Sell",
      items: [
        { href: `${base()}/inbox`, label: "Inbox", icon: Inbox, badge: counts.drafts + counts.unread, tone: "accent" },
        { href: `${base()}/enquiries`, label: "Enquiries", icon: ClipboardList, badge: counts.newEnq },
        { href: `${base()}/quotes`, label: "Quotations", icon: FileText, badge: counts.approval },
        { href: `${base()}/follow-ups`, label: "Follow-ups", icon: BellRing, badge: counts.fu },
      ],
    },
    {
      title: "Fulfil",
      items: [
        { href: `${base()}/orders`, label: "Orders", icon: Package },
        { href: `${base()}/production`, label: "Production", icon: Factory },
        { href: `${base()}/payments`, label: "Payments", icon: Wallet, badge: counts.claims, tone: "bad" },
        { href: `${base()}/catalogue`, label: "Catalogue", icon: Boxes },
        { href: `${base()}/suppliers`, label: "Suppliers", icon: Truck },
      ],
    },
    {
      title: "Grow",
      items: [
        { href: `${base()}/assistant`, label: "AI Assistant", icon: Sparkles },
        { href: `${base()}/analytics`, label: "Analytics", icon: BarChart3 },
        { href: `${base()}/automations`, label: "Automations", icon: SlidersHorizontal },
        { href: `${base()}/integrations`, label: "Integrations", icon: Plug },
        ...(live ? [{ href: "/app/leads", label: "Sign-ups", icon: UserPlus }] : []),
      ],
    },
  ];

  const isActive = (href: string) => (href === `${base()}` ? path === href : path.startsWith(href));

  const nav = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-4">
        <LogoMark size={30} />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13.5px] font-semibold">{s.business.name}</p>
          <p className="text-[11px] text-ink-3">{live ? "Live workspace" : `${s.business.city} · sample data`}</p>
        </div>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">
        {groups.map((g, gi) => (
          <div key={gi} className="mb-3">
            {g.title && <p className="px-2 pb-1 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it.href);
                return (
                  <li key={it.href}>
                    <Link href={it.href} onClick={() => setOpen(false)} className={cx("flex items-center gap-2.5 rounded-lg px-2 py-[7px] text-[13px] font-medium transition", active ? "bg-ink text-white" : "text-ink-2 hover:bg-bg-2 hover:text-ink")}>
                      <it.icon size={16} strokeWidth={active ? 2.3 : 2} className="shrink-0" />
                      <span className="flex-1 truncate">{it.label}</span>
                      {!!it.badge && (
                        <span className={cx("min-w-5 rounded-full px-1.5 text-center text-[10.5px] font-bold leading-5", active ? "bg-white/20 text-white" : it.tone === "bad" ? "bg-bad text-white" : it.tone === "accent" ? "bg-accent text-white" : "bg-bg-2 text-ink-2")}>{it.badge}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="space-y-2 border-t border-line p-3">
        <Link href="/" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-3 hover:bg-bg-2 hover:text-ink">
          <ExternalLink size={13} /> Back to docket.in
        </Link>
        {live ? (
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.replace("/login");
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-3 hover:bg-bg-2 hover:text-ink"
          >
            <LogOut size={13} /> Log out
          </button>
        ) : (
        <button
          onClick={() => {
            if (confirm("Reset the demo? Every change you made in this browser will be cleared.")) {
              resetDemo();
              toast("Demo data reset");
            }
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-3 hover:bg-bg-2 hover:text-ink"
        >
          <RotateCcw size={13} /> Reset demo data
        </button>
        )}
      </div>
    </nav>
  );

  return (
    <div className="flex h-dvh bg-bg text-ink">
      <aside className="hidden w-[232px] shrink-0 border-r border-line bg-surface lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-[260px] animate-rise bg-surface shadow-2xl">{nav}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur">
          <button className="grid h-9 w-9 place-items-center rounded-lg hover:bg-bg-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <form
            className="relative min-w-0 max-w-[460px] flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (!q.trim()) return;
              askAssistant(q.trim());
              setQ("");
              router.push(`${base()}/assistant`);
            }}
          >
            <Sparkles size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything: “ketlu payment pending che?”" className="h-9 w-full truncate rounded-lg border border-line bg-bg pl-8 pr-9 text-[13px] outline-none placeholder:text-ink-3 focus:border-ink/30 focus:bg-surface" />
            <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
          </form>
          <div className="ml-auto flex items-center gap-2">
            {live && (
              <span className={cx("hidden items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:flex", st.error ? "bg-bad-soft text-bad" : "bg-ok-soft text-ok")} title={st.error ?? "Saved to your workspace"}>
                {st.error ? <CloudOff size={12} /> : st.syncing ? <Loader2 size={12} className="animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-ok" />}
                {st.error ? "Not saved" : st.syncing ? "Saving" : "Live"}
              </span>
            )}
            <span className="hidden text-[12px] text-ink-3 md:inline">{fmtDate(TODAY, { dow: true })}</span>
            <label className="flex items-center gap-1.5 rounded-lg border border-line bg-bg px-2 py-1 text-[12px]" title="Automation mode">
              <span className={cx("h-2 w-2 rounded-full", s.rules.mode === "autopilot" ? "bg-ok" : s.rules.mode === "semi" ? "bg-accent" : "bg-ink-3")} />
              <select
                aria-label="Automation mode"
                value={s.rules.mode}
                onChange={(e) => {
                  updateRules({ mode: e.target.value as Mode });
                  toast(`Mode: ${MODE_LABEL[e.target.value as Mode]}`);
                }}
                className="cursor-pointer bg-transparent font-semibold outline-none"
              >
                {(Object.keys(MODE_LABEL) as Mode[]).map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}
              </select>
            </label>
          </div>
        </header>
        {live ? (
          st.error && (
            <div className="border-b border-bad/20 bg-bad-soft px-4 py-1.5 text-center text-[11.5px] text-bad">
              {st.error}. Your last change may not be saved; the page will re-sync automatically.
            </div>
          )
        ) : (
          <div className="border-b border-warn/20 bg-warn-soft px-4 py-1.5 text-center text-[11.5px] text-warn">
            Interactive demo with sample data for a gifting business. Changes stay in this browser. Messages, payments and couriers are simulated.{" "}
            <Link href="/app" className="font-semibold underline">Open your live workspace →</Link>
          </div>
        )}
        <main className="min-h-0 flex-1 overflow-y-auto">
          {showContent ? (
            children
          ) : (
            <div className="grid h-full place-items-center text-[13px] text-ink-3">
              <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> {st.unauthorized ? "Taking you to login…" : "Loading your workspace…"}</span>
            </div>
          )}
        </main>
      </div>
      <Toaster />
    </div>
  );
}

/** Standard page padding wrapper */
export function Page({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6", className)}>{children}</div>;
}
