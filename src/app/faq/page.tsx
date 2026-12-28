import type { Metadata } from "next";
import { Lively } from "@/components/landing/Lively";

export const metadata: Metadata = { title: "FAQ · Docket", description: "Answers about WhatsApp numbers, languages, prices and keeping your data safe." };

export default function Page() {
  return <Lively at="faq" />;
}
