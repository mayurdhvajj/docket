import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

export const metadata: Metadata = { title: "How it works · Docket", description: "How Docket handles an order, from the first message to delivery." };

export default function Page() {
  return <OnePage at="how-it-works" />;
}
