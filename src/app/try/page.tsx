import type { Metadata } from "next";
import { Lively } from "@/components/landing/Lively";

export const metadata: Metadata = { title: "Try it · Docket", description: "Change the budget and items, and see the price and your profit." };

export default function Page() {
  return <Lively at="try" />;
}
