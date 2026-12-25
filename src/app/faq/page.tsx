import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Faq } from "@/components/landing/Sections";

export const metadata: Metadata = { title: "FAQ · Docket", description: "Answers about WhatsApp numbers, languages, prices and keeping your data safe." };

export default function Page() {
  return (
    <SectionPage>
      <Faq page />
    </SectionPage>
  );
}
