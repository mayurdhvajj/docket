import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

export const metadata: Metadata = { title: "Join the waitlist · Docket", description: "Join the Docket pilot for shops that take custom orders on chat." };

export default function Page() {
  return <OnePage at="waitlist" />;
}
