import { Suspense } from "react";
import type { Metadata } from "next";
import { QuotePortal } from "@/components/portal/QuotePortal";

export const metadata: Metadata = { title: "Your quote", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-ink-3">Loading your quote…</div>}>
      <QuotePortal live />
    </Suspense>
  );
}
