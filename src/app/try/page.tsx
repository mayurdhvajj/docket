import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

export const metadata: Metadata = { title: "Try it · Docket", description: "Change the budget and items, and see the price and your profit." };

export default function Page() {
  return <OnePage at="try" />;
}
