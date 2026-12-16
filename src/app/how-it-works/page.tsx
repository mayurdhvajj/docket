import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { HowItWorks } from "@/components/landing/Sections";
import { Modes } from "@/components/landing/Interactive";

export const metadata: Metadata = { title: "How it works · Docket", description: "From a customer's first message to delivery: how Docket handles custom orders, with you in control." };

export default function Page() {
  return (
    <SectionPage>
      <HowItWorks />
      <Modes />
    </SectionPage>
  );
}
