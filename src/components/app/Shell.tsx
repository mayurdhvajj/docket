"use client";

import { Bell, BookOpen, FileText, Inbox as InboxIcon, Languages, LayoutDashboard, LogOut, Mic, Package, Plus, Search, Settings, Smartphone, Store } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { LogoMark } from "@/components/Logo";
import { Select } from "@/components/Pick";
import { api, usePoll } from "@/lib/client";
import { MODES, type Mode } from "@/lib/desk";
import { initials } from "@/lib/format";
import { leaveTo } from "@/lib/leave";
import type { FrameInfo } from "@/lib/orders";
import { LANGS, type Lang, sitePath } from "@/lib/tr";
import { act, Bar, Tag } from "./bits";
import { useChooseLang, useFrame, useTr } from "./Frame";
import { NewOrder } from "./NewOrder";
import { Palette } from "./Palette";

const Voice = dynamic(() => import("./Voice"), { ssr: false });
/** Opens the voice assistant from anywhere inside the app. */
export const openTalk = () => window.dispatchEvent(new Event("docket-talk"));

const MAIN = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: InboxIcon, count: "needs" },
  { href: "/orders", label: "Orders", icon: Package },
  { href: "/quotes", label: "Quotations", icon: FileText, count: "quotes" },
  { href: "/shop", label: "Catalogue", icon: BookOpen },
] as const;
const AI = [{ href: "/ask", label: "Ask Docket", icon: Search }, { href: "/rules", label: "Rules & automation", icon: Settings }] as const;
const PHONE = { href: "/demo/play", label: "Customer", icon: Smartphone } as const;
const MODE_LINE: Record<Mode, string> = {
  copilot: "Drafts every reply. Nothing is sent until you tap.", semi: "Replies automatically. Quotes and orders wait for you.",
  auto: "Replies, quotes and confirms inside your rules.", off: "Docket isn't reading or answering chats.",
};
type NavItem = { href: string; label: string; icon: typeof Bell; count?: "needs" | "quotes" };

const Count = ({ n, what }: { n: number; what: string }) => (n ? <span className="min-w-5 rounded-full bg-accent px-1.5 text-center text-[12px] font-semibold leading-5 text-white">{n}<span className="sr-only"> {what}</span></span> : null);

/** The frame around every app screen: a sidebar and top bar on computers, a title row and tabs on phones. */
export function Shell({ business, title, sub, notice, focus, mode, children }: { business: string; title: ReactNode; sub: ReactNode; notice?: string; /** Hides the phone bars while a chat is open. */ focus?: boolean; /** Set by screens where the mode can change. */ mode?: Mode; children: ReactNode }) {
  const tr = useTr();
  const choose = useChooseLang(), path = usePathname(), router = useRouter();
  const [info, setInfo] = useState<FrameInfo>(useFrame());
  const refresh = useCallback(async () => { try { setInfo(await api<FrameInfo>("/api/frame")); } catch { /* the screen itself says when we're offline */ } }, []);
  usePoll(refresh, 15_000);
  const { demo } = info, now = mode ?? info.mode, leave = tr(demo ? "End demo" : "Log out");
  const [error, setError] = useState(""), [leaving, setLeaving] = useState(false), [adding, setAdding] = useState(false), [talking, setTalking] = useState(false);
  useEffect(() => { const go = () => setTalking(true); window.addEventListener("docket-talk", go); return () => window.removeEventListener("docket-talk", go); }, []);
  const logout = () => { setLeaving(true); api("/api/auth/logout", "POST").then(() => leaveTo(sitePath(tr.lang, demo ? "/demo" : "/login")), (e: Error) => { setError(e.message); setLeaving(false); }); };
  const problem = notice || error;

  const [finding, setFinding] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!document.querySelector("dialog[open]")) setFinding(true); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const ask = useCallback((q: string) => {
    // Handed over in this tab, so questions don't end up in web addresses.
    sessionStorage.setItem("docket-ask", q);
    if (path === "/ask") window.dispatchEvent(new Event("docket-ask")); else router.push("/ask");
  }, [path, router]);
  const add = useCallback(() => setAdding(true), []), found = useCallback(() => setFinding(false), []), screens = useMemo(() => [...(demo ? [PHONE] : []), ...MAIN, ...AI], [demo]);

  const link = (n: NavItem) => {
    const on = path === n.href;
    return (
      <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cx("flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 py-1 text-[14.5px] leading-snug transition-colors", on ? "bg-surface font-semibold shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-line" : "text-ink-2 hover:bg-bg-2")}>
        <n.icon size={16} strokeWidth={on ? 2.3 : 1.9} aria-hidden className={on ? "text-accent" : ""} /><span className="flex-1">{tr(n.label)}</span>{n.count && <Count n={info[n.count]} what={tr("waiting for you")} />}
      </Link>
    );
  };
  const tabs: NavItem[] = [...(demo ? [PHONE] : []), ...MAIN.slice(0, 3), { ...MAIN[3], label: "Quotes" }, { ...MAIN[4], label: "Shop", icon: Store }];

  return (
    <div className="flex h-dvh flex-col bg-bg md:flex-row">
      <aside className="hidden w-[232px] shrink-0 flex-col overflow-y-auto border-r border-line px-3 py-4 md:flex">
        <Link href="/dashboard" className="flex items-center gap-2 self-start px-2"><LogoMark size={26} /><span className="font-display text-[20px] font-bold tracking-[-0.04em]">docket</span></Link>
        <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 shadow-[0_1px_0_rgb(0_0_0/0.03)]">
          <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent text-[13px] font-bold text-white">{initials(business).slice(0, 1)}</span>
          <span className="min-w-0 leading-tight"><b className="block truncate text-[14px] font-semibold" title={business}>{business}</b><span className="text-[12px] text-ink-3">{demo ? tr("Demo shop") : tr("WhatsApp connected")}</span></span>
        </div>
        <nav aria-label={tr("Main")} className="mt-5 flex flex-col gap-0.5">
          {demo && link(PHONE)}
          {MAIN.map(link)}
          <p className="mb-1 mt-4 px-2.5 text-[12px] font-medium text-ink-3">{tr("AI")}</p>
          {AI.map(link)}
        </nav>
        <div className="mt-auto pt-5">
          <Link href="/rules" className="block rounded-xl border border-line bg-surface p-3 transition-colors hover:border-ink/25">
            <span className="flex items-center justify-between text-[13px] font-semibold">{tr("AI mode")}<Tag tone={now === "off" ? "neutral" : "ok"}><span className={cx("h-1.5 w-1.5 rounded-full", now === "off" ? "bg-ink-3" : "bg-ok")} />{now === "off" ? tr("Off") : tr(MODES[now].name)}</Tag></span>
            <span className="mt-1.5 block text-[12.5px] leading-snug text-ink-3">{tr(MODE_LINE[now])}</span>
            {info.replies > 0 && <><span className="mt-2.5 block"><Bar pct={(info.byDocket / info.replies) * 100} /></span><span className="mt-1.5 block text-[12px] text-ink-3">{tr(`Sent ${info.byDocket} of ${info.replies} replies this month`)}</span></>}
          </Link>
          <button onClick={logout} disabled={leaving} className="mt-2 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[14px] text-ink-2 hover:bg-bg-2">{leaving ? <Working>{leave}</Working> : <><LogOut size={16} aria-hidden />{leave}</>}</button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className={cx("flex shrink-0 items-center gap-2 border-b border-line bg-surface px-4 py-2.5 md:gap-3 md:px-6 md:py-3", focus && "max-lg:hidden")}>
          <Link href="/dashboard" aria-label={tr("Home")} className="hidden sm:block md:hidden"><LogoMark size={26} /></Link>
          <div className="min-w-0 flex-1"><h1 suppressHydrationWarning className="truncate font-display text-[18px] font-semibold leading-tight sm:text-[20px] tracking-[-0.02em]">{title}</h1><p className="truncate text-[13px] text-ink-3 max-md:hidden">{sub}</p></div>
          <button type="button" onClick={() => setFinding(true)} aria-haspopup="dialog" className="hidden h-10 w-[300px] items-center gap-2 rounded-lg border border-line bg-bg px-2.5 text-left text-[13.5px] text-ink-3 hover:border-ink/30 lg:flex">
            <Search size={15} aria-hidden className="shrink-0" /><span className="min-w-0 flex-1 truncate">{tr("Search orders and customers, or ask a question")}</span><kbd className="rounded border border-line bg-surface px-1.5 font-sans text-[11px]">Ctrl K</kbd>
          </button>
          {info.talk && now !== "off" && <button type="button" onClick={openTalk} aria-label={tr("Talk to Docket")} className={cx(act.base, act.accent, "max-md:w-10 max-md:!px-0")}><Mic size={16} aria-hidden /><span className="max-md:hidden">{tr("Talk")}</span></button>}
          <button type="button" onClick={() => setFinding(true)} aria-label={tr("Search")} aria-haspopup="dialog" className={cx(act.base, act.line, "w-10 !px-0 lg:hidden", info.talk && now !== "off" && "max-[420px]:hidden")}><Search size={16} aria-hidden /></button>
          <Link href="/inbox?show=you" aria-label={info.needs ? tr(`${info.needs} waiting for you`) : tr("Nothing is waiting for you")} className={cx(act.base, act.line, "relative w-10 !px-0 max-md:hidden")}><Bell size={16} aria-hidden />{info.needs > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-surface" />}</Link>
          <Select right label="Language, भाषा, ભાષા" value={tr.lang} onChange={choose} options={(Object.entries(LANGS) as [Lang, string][]).map(([value, label]) => ({ value, label, lang: value }))} className={cx(act.base, act.line, "!px-0 max-md:w-10 md:!px-3")}><Languages size={16} aria-hidden /><span className="max-xl:hidden">{LANGS[tr.lang]}</span></Select>
          <button onClick={() => setAdding(true)} aria-label={tr("New order")} className={cx(act.base, act.dark, "max-md:w-10 max-md:!px-0")}><Plus size={16} aria-hidden /><span className="max-md:hidden">{tr("New order")}</span></button>
          <button onClick={logout} disabled={leaving} aria-label={leave} className="grid h-10 w-8 place-items-center text-ink-2 md:hidden">{leaving ? <Working><span className="sr-only">{leave}</span></Working> : <LogOut size={17} aria-hidden />}</button>
        </header>
        {problem && <p role="status" className="shrink-0 bg-warn-soft px-4 py-2 text-[14px] text-warn md:px-6">{tr(problem)}</p>}
        {children}
      </div>

      <nav aria-label={tr("Main")} className={cx("grid shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden", demo ? "grid-cols-6" : "grid-cols-5", focus && "hidden")}>
        {tabs.map((n) => {
          const on = path === n.href || (n.href === "/shop" && path === "/rules");
          return <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cx("relative flex h-14 flex-col items-center justify-center gap-0.5 text-[12px]", on ? "font-medium text-accent-ink" : "text-ink-2")}><n.icon size={20} aria-hidden /><span className="max-w-full truncate px-0.5">{tr(n.label)}</span>{n.count && info[n.count] > 0 && <span aria-hidden className="absolute left-1/2 top-2 ml-1.5 h-2 w-2 rounded-full bg-accent" />}</Link>;
        })}
      </nav>
      {talking && <Voice onClose={() => setTalking(false)} />}
      {finding && <Palette screens={screens} talk={info.talk && now !== "off"} onAsk={ask} onNew={add} onTalk={openTalk} onClose={found} />}
      {adding && <NewOrder onClose={() => setAdding(false)} />}
    </div>
  );
}
