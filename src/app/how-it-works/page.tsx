import type { Metadata } from "next";
import { Lively } from "@/components/landing/Lively";

export const metadata: Metadata = { title: "How it works · Docket", description: "How Docket handles an order, from the first message to delivery." };

export default function Page() {
  return <Lively at="how-it-works" />;
}
