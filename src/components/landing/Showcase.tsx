"use client";

import dynamic from "next/dynamic";
import { SiteLink } from "./SiteLink";
import { useState } from "react";
import type { View } from "@/components/dashboard/data";
import { useNear } from "@/lib/useNear";
import { SectionHead } from "./ui";
import { cx, section, wrap } from "./styles";
import { rich } from "@/lib/rich";
import { useTr } from "@/components/app/Frame";

// The demo dashboard is the heaviest thing on the page, so it loads only as you scroll towards it.
const Preview = dynamic(() => import("./DashboardPreview"));

const tabs: { id: View; label: string; blurb: string }[] = [
  { id: "overview", label: "Home", blurb: "How your shop is doing today, and what needs your attention." },
  { id: "inbox", label: "Inbox", blurb: "Your chats, with the order filled in next to each one." },
  { id: "orders", label: "Orders", blurb: "Every order, from the first message to delivery." },
  { id: "quote", label: "Quotes", blurb: "Prices from your own list, checked against your rules." },
];

export function Showcase({ page }: { page?: boolean }) {
  const tr = useTr();
  const [view, setView] = useState<View>("overview");
  const [ref, near] = useNear<HTMLDivElement>();
  return (
    <section id="product" className={section}>
      <div className={wrap}>
        <SectionHead
          center
          page={page}
          title={tr("All your orders in one place.")}
          lede={tr("Your customers keep chatting on WhatsApp. You see every chat, price, payment and order here, with nothing to copy by hand.")}
        />
        <div ref={ref} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex border-b border-line bg-bg-2" role="tablist" aria-label={tr("Dashboard views")}>
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={view === t.id}
                onClick={() => setView(t.id)}
                className={cx("h-12 flex-auto border-r border-line px-1 text-[13px] font-medium sm:flex-1 sm:text-[15px] transition-colors last:border-r-0 focus-visible:-outline-offset-4", view === t.id ? "bg-surface text-ink" : "text-ink-3 hover:text-ink")}
              >
                {tr(t.label)}
              </button>
            ))}
          </div>
          {/* Height matches the scaled demo, so nothing moves when it arrives. */}
          <div className="h-[429px] bg-bg sm:aspect-[1280/780] sm:h-auto">{near && <Preview view={view} onViewChange={setView} />}</div>
        </div>
        <p className="mt-5 text-center text-[15px] text-ink-2">{tr(tabs.find((t) => t.id === view)!.blurb)}</p>
        <p className="mt-1 text-center text-[13.5px] text-ink-3">{tr("A preview with sample data, including parts that are coming soon.")}{" "}{rich(tr("<a>The live demo</a> shows what works today."), { a: (t) => <SiteLink href="/demo" className="font-medium text-ink underline decoration-accent underline-offset-4">{t}</SiteLink> })}<span className="sm:hidden">{" "}{tr("Swipe to look around.")}</span></p>
      </div>
    </section>
  );
}
