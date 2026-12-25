import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Pricing } from "@/components/landing/Sections";

export const metadata: Metadata = { title: "Pricing · Docket", description: "Simple monthly prices for shops that take custom orders. Free during the pilot." };

export default function Page() {
  return (
    <SectionPage>
      <Pricing page />
    </SectionPage>
  );
}
