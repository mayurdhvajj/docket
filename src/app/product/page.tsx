import type { Metadata } from "next";
import { SectionPage } from "@/components/landing/SectionPage";
import { Showcase } from "@/components/landing/Showcase";
import { RealChats } from "@/components/landing/RealChats";

export const metadata: Metadata = { title: "Product tour · Docket", description: "See how Docket turns WhatsApp and Instagram chats into quotes, orders and payments." };

export default function Page() {
  return (
    <SectionPage>
      <Showcase page />
      <RealChats />
    </SectionPage>
  );
}
