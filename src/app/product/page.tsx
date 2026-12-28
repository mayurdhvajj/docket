import type { Metadata } from "next";
import { Lively } from "@/components/landing/Lively";

export const metadata: Metadata = { title: "Product tour · Docket", description: "See how Docket turns WhatsApp chats into quotes, orders and payments." };

export default function Page() {
  return <Lively at="product" />;
}
