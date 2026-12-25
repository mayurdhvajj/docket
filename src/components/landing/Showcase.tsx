"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { View } from "@/components/dashboard/data";
import { useNear } from "@/lib/useNear";
import { SectionHead } from "./ui";
import { cx, section, wrap } from "./styles";

// The demo dashboard is the heaviest thing on the page, so it loads only as you scroll towards it.
const Preview = dynamic(() => import("./DashboardPreview"));

const tabs: { id: View; label: string; blurb: string }[] = [
  { id: "overview", label: "Home", blurb: "How your shop is doing today, and what needs your attention." },
  { id: "inbox", label: "Inbox", blurb: "Your chats, with the order filled in next to each one." },
  { id: "orders", label: "Orders", blurb: "Every order, from the first message to delivery." },
  { id: "quote", label: "Quotes", blurb: "Prices from your own list, checked against your rules." },
];

export function Showcase({ page }: { page?: boolean }) {
  const [view, setView] = useState<View>("overview");
  const [ref, near] = useNear<HTMLDivElement>();
  return (
    <section id="product" className={section}>
      <div className={wrap}>
        <SectionHead
          center
          page={page}
          title="All your orders in one place."
          lede="Your customers keep chatting on WhatsApp. You see every chat, price, payment and order here, with nothing to copy by hand."
        />
        <div ref={ref} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="grid grid-cols-4 border-b border-line bg-bg-2" role="tablist" aria-label="Dashboard views">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={view === t.id}
                onClick={() => setView(t.id)}
                className={cx("h-12 border-r border-line text-[15px] font-medium transition-colors last:border-r-0 focus-visible:-outline-offset-4", view === t.id ? "bg-surface text-ink" : "text-ink-3 hover:text-ink")}
              >
                {t.label}
              </button>
            ))}
          </div>
          {/* Height matches the scaled demo, so nothing moves when it arrives. */}
          <div className="h-[429px] bg-bg sm:aspect-[1280/780] sm:h-auto">{near && <Preview view={view} onViewChange={setView} />}</div>
        </div>
        <p className="mt-5 text-center text-[15px] text-ink-2">{tabs.find((t) => t.id === view)!.blurb}</p>
        <p className="mt-1 text-center text-[13.5px] text-ink-3">A preview with sample data, including parts that are coming soon. <Link href="/demo" className="font-medium text-ink underline decoration-accent underline-offset-4">The live demo</Link> shows what works today.<span className="sm:hidden"> Swipe to look around.</span></p>
      </div>
    </section>
  );
}
