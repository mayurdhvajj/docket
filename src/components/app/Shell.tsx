"use client";

import { Inbox as InboxIcon, LayoutDashboard, LogOut, MessageCircleQuestion, Package, Smartphone, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { LogoMark } from "@/components/Logo";
import { api } from "@/lib/client";
import { leaveTo } from "@/lib/leave";
import { useDemo } from "./DemoMode";

const NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: InboxIcon },
  { href: "/orders", label: "Orders", icon: Package },
  { href: "/ask", label: "Ask", icon: MessageCircleQuestion },
  { href: "/shop", label: "Shop", icon: Store },
];
const PHONE = { href: "/demo/play", label: "Customer", icon: Smartphone };

/** The frame around every app screen: a sidebar on computers, a top bar and tabs on phones. */
export function Shell({ business, notice, focus, children }: { business: string; notice?: string; /** Hides the phone bars while a chat is open. */ focus?: boolean; children: ReactNode }) {
  const path = usePathname();
  const demo = useDemo();
  const nav = demo ? [PHONE, ...NAV] : NAV, leave = demo ? "End demo" : "Log out";
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const logout = () => { setLeaving(true); api("/api/auth/logout", "POST").then(() => leaveTo(demo ? "/demo" : "/login"), (e: Error) => { setError(e.message); setLeaving(false); }); };
  const problem = notice || error;

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="hidden w-[220px] shrink-0 flex-col border-r border-line px-3 py-5 md:flex">
        <div className="flex items-center gap-2 px-2">
          <LogoMark size={26} />
          <span className="font-display text-[20px] font-bold tracking-[-0.04em]">docket</span>
        </div>
        <p className="mt-5 truncate rounded-lg border border-line bg-surface px-3 py-2.5 text-[14px] font-medium" title={business}>{business}</p>
        <nav aria-label="Main" className="mt-5 flex flex-col gap-1">
          {nav.map((n) => {
            const on = path === n.href;
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cx("flex h-10 items-center gap-3 rounded-lg px-3 text-[15px]", on ? "bg-surface font-medium ring-1 ring-line" : "text-ink-2 hover:bg-bg-2")}>
                <n.icon size={17} aria-hidden className={on ? "text-accent-ink" : ""} />{n.label}
              </Link>
            );
          })}
        </nav>
        <button onClick={logout} disabled={leaving} className="mt-auto flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] text-ink-2 hover:bg-bg-2">{leaving ? <Working>{leave}</Working> : <><LogOut size={17} aria-hidden />{leave}</>}</button>
      </aside>

      <header className={cx("flex h-14 shrink-0 items-center justify-between border-b border-line px-4 md:hidden", focus && "hidden")}>
        <span className="flex min-w-0 items-center gap-2.5"><LogoMark size={24} /><span className="truncate font-display text-[18px] font-medium tracking-[-0.02em]">{business}</span></span>
        <button onClick={logout} disabled={leaving} className="min-h-11 px-2 text-[15px] text-ink-2">{leaving ? <Working>{leave}</Working> : leave}</button>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {problem && <p role="status" className="shrink-0 bg-warn-soft px-4 py-2 text-[14px] text-warn md:px-6">{problem}</p>}
        {children}
      </div>

      <nav aria-label="Main" className={cx("grid shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden", demo ? "grid-cols-6" : "grid-cols-5", focus && "hidden")}>
        {nav.map((n) => {
          const on = path === n.href;
          return <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cx("flex h-14 flex-col items-center justify-center gap-0.5 text-[12.5px]", on ? "font-medium text-accent-ink" : "text-ink-2")}><n.icon size={20} aria-hidden />{n.label}</Link>;
        })}
      </nav>
    </div>
  );
}

export const panel = "rounded-2xl border border-line bg-surface";
