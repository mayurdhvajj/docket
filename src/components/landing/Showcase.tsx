"use client";

import { useState } from "react";
import { Dashboard } from "@/components/dashboard/Dashboard";
import type { View } from "@/components/dashboard/data";
import { ScaledFrame } from "@/components/ScaledFrame";
import { SectionHead, cx } from "./ui";

const tabs: { id: View; label: string; blurb: string }[] = [
  { id: "overview", label: "Home", blurb: "A daily AI briefing, live KPIs and the few things that actually need you." },
  { id: "inbox", label: "Inbox", blurb: "Every channel in one thread, with the order building itself on the right." },
  { id: "orders", label: "Orders", blurb: "Enquiries move through the pipeline on their own as chats progress." },
  { id: "quote", label: "Quotes", blurb: "Three priced options from your catalogue, checked against your rules." },
];

export function Showcase() {
  const [view, setView] = useState<View>("overview");
  const active = tabs.find((t) => t.id === view)!;
  return (
    <section id="product" className="scroll-mt-20 py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
        <SectionHead
          center
          title="Your whole business, finally in one place."
          lede="Customers keep chatting on WhatsApp. You get a calm dashboard where enquiries, quotes, payments and production stay in sync, without you copying anything."
        />
        <div>
          <div className="mx-auto mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 no-scrollbar" role="tablist" aria-label="Dashboard views">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={view === t.id}
                onClick={() => setView(t.id)}
                className={cx("min-h-11 shrink-0 rounded-full px-5 text-[14px] font-semibold transition-colors", view === t.id ? "bg-ink text-white" : "text-ink-2 hover:bg-bg-2")}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="mx-auto mb-8 min-h-[24px] max-w-xl text-center text-[15px] text-ink-3">{active.blurb}</p>

          <div className="overflow-hidden rounded-[22px] border border-ink/15 bg-surface shadow-card">
              <ScaledFrame width={1280} height={780}>
                <Dashboard view={view} onViewChange={setView} className="h-[780px] w-[1280px]" />
              </ScaledFrame>
          </div>
          <p className="mt-6 text-center text-[13px] text-ink-3">
            <span className="sm:hidden">Best on a bigger screen. </span>Sample data. Try the tabs above, or click around inside.
          </p>
        </div>
      </div>
    </section>
  );
}
