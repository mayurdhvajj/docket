import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Features } from "@/components/landing/Sections";
import { Languages } from "@/components/landing/Interactive";

export const metadata: Metadata = { title: "Features · Docket", description: "Quotes from your real costs, order tracking, payments and replies in your customers' own language." };

export default function Page() {
  return (
    <SectionPage>
      <Features />
      <Languages />
    </SectionPage>
  );
}
