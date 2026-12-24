import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { QuoteEngine } from "@/components/landing/QuoteEngine";

export const metadata: Metadata = { title: "Try it · Docket", description: "Try Docket's quote engine: see how a custom order is priced from real costs." };

export default function Page() {
  return (
    <SectionPage>
      <QuoteEngine page />
    </SectionPage>
  );
}
