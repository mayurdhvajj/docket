import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Faq } from "@/components/landing/Sections";

export const metadata: Metadata = { title: "FAQ · Docket", description: "Answers about Docket: WhatsApp numbers, languages, pricing logic and data safety." };

export default function Page() {
  return (
    <SectionPage>
      <Faq page />
    </SectionPage>
  );
}
