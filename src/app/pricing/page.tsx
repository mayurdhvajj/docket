import type { Metadata } from "next";
import { Lively } from "@/components/landing/Lively";

export const metadata: Metadata = { title: "Pricing · Docket", description: "Simple monthly prices for shops that take custom orders. Free during the pilot." };

export default function Page() {
  return <Lively at="pricing" />;
}
