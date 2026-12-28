import type { Metadata } from "next";
import { Lively } from "@/components/landing/Lively";

export const metadata: Metadata = { title: "Features · Docket", description: "See how Docket reads chats, gives prices, tracks orders and replies in your customer's language." };

export default function Page() {
  return <Lively at="features" />;
}
