import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Features } from "@/components/landing/Sections";
import { Languages } from "@/components/landing/Languages";

export const metadata: Metadata = { title: "Features · Docket", description: "See how Docket reads chats, gives prices, tracks orders and replies in your customer's language." };

export default function Page() {
  return (
    <SectionPage>
      <Features page />
      <Languages />
    </SectionPage>
  );
}
