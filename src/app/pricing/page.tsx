import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

export const metadata: Metadata = { title: "Pricing · Docket", description: "Simple monthly prices for shops that take custom orders. Free during the pilot." };

export default function Page() {
  return <OnePage at="pricing" />;
}
