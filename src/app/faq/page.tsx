import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

export const metadata: Metadata = { title: "FAQ · Docket", description: "Answers about WhatsApp numbers, languages, prices and keeping your data safe." };

export default function Page() {
  return <OnePage at="faq" />;
}
