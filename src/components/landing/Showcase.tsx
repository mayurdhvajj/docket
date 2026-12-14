"use client";

import { useState } from "react";
import { FileText, Inbox, LayoutDashboard, Package } from "lucide-react";
import { Dashboard } from "@/components/dashboard/Dashboard";
import type { View } from "@/components/dashboard/data";
import { ScaledFrame } from "@/components/ScaledFrame";
import { Em, Reveal, SectionHead, cx } from "./ui";

const tabs: { id: View; label: string; icon: React.ElementType; blurb: string }[] = [
  { id: "overview", label: "Home", icon: LayoutDashboard, blurb: "A daily AI briefing, live KPIs and the few things that actually need you." },
  { id: "inbox", label: "Inbox", icon: Inbox, blurb: "Every channel in one thread, with the order building itself on the right." },
  { id: "orders", label: "Orders", icon: Package, blurb: "Enquiries move through the pipeline on their own as chats progress." },
  { id: "quote", label: "Quotes", icon: FileText, blurb: "Three priced options from your catalogue, checked against your rules." },
];

export function Showcase() {
  const [view, setView] = useState<View>("overview");
  const active = tabs.find((t) => t.id === view)!;
  return (
    <section id="product" className="scroll-mt-20 py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
        <SectionHead
          center
          eyebrow="The product"
          title={<>Your whole business, <Em>finally in one place.</Em></>}
          lede="Customers keep chatting on WhatsApp. You get a calm dashboard where enquiries, quotes, payments and production stay in sync, without you copying anything."
        />
        <Reveal>
          <div className="mx-auto mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-card no-scrollbar" role="tablist" aria-label="Dashboard views">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={view === t.id}
                onClick={() => setView(t.id)}
                className={cx("flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[14px] font-semibold transition-all", view === t.id ? "bg-ink text-white shadow" : "text-ink-2 hover:bg-bg-2")}
              >
                <t.icon size={15} />
                {t.label}
              </button>
            ))}
          </div>
          <p className="mx-auto mb-8 min-h-[24px] max-w-xl text-center text-[15px] text-ink-3">{active.blurb}</p>

          <div className="relative">
            <div aria-hidden className="absolute inset-x-[8%] -bottom-6 top-10 -z-10 rounded-[40px] bg-[radial-gradient(closest-side,rgb(255_138_92/0.35),transparent)] blur-2xl" />
            <div className="overflow-hidden rounded-[22px] border border-ink/10 bg-surface shadow-float ring-8 ring-white/60">
              <div className="flex items-center gap-2 border-b border-line bg-bg-2/70 px-4 py-2.5">
                <span className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" /><i className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c941]" /></span>
                <span className="mx-auto rounded-md bg-surface px-3 py-0.5 font-mono text-[11px] text-ink-3">app.docket.in/{view === "overview" ? "home" : view}</span>
              </div>
              <ScaledFrame width={1280} height={780}>
                <Dashboard view={view} onViewChange={setView} className="h-[780px] w-[1280px]" />
              </ScaledFrame>
            </div>
          </div>
          <p className="mt-6 text-center text-[13px] text-ink-3">
            <span className="sm:hidden">Best on a bigger screen. </span>Sample data. Try the tabs above.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
