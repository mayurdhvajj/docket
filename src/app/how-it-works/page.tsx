import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { HowItWorks, Modes } from "@/components/landing/Sections";

export const metadata: Metadata = { title: "How it works · Docket", description: "How Docket handles an order, from the first message to delivery." };

export default function Page() {
  return (
    <SectionPage>
      <HowItWorks page />
      <Modes />
    </SectionPage>
  );
}
