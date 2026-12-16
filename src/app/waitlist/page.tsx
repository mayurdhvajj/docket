import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";

export const metadata: Metadata = { title: "Join the waitlist · Docket", description: "Join the Docket pilot for gifting, home-bakery and custom-order businesses." };

export default function Page() {
  return <SectionPage />;
}
