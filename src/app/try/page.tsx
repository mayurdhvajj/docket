import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { QuoteEngine } from "@/components/landing/QuoteEngine";

export const metadata: Metadata = { title: "Try it · Docket", description: "Change the budget and items, and see the price and your profit." };

export default function Page() {
  return (
    <SectionPage>
      <QuoteEngine page />
    </SectionPage>
  );
}
