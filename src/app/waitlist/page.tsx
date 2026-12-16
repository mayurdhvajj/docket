import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";

export const metadata: Metadata = { title: "Join the waitlist · Docket", description: "Join the Docket pilot for businesses that take custom orders on chat." };

export default function Page() {
  return <SectionPage />;
}
