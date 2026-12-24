import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Pricing } from "@/components/landing/Sections";

export const metadata: Metadata = { title: "Pricing · Docket", description: "Docket plans for custom-order businesses. Free during the pilot." };

export default function Page() {
  return (
    <SectionPage>
      <Pricing page />
    </SectionPage>
  );
}
