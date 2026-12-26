import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

export const metadata: Metadata = { title: "Product tour · Docket", description: "See how Docket turns WhatsApp chats into quotes, orders and payments." };

export default function Page() {
  return <OnePage at="product" />;
}
