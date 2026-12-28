import type { Metadata } from "next";
import { OnePage } from "@/components/landing/OnePage";

// The same homepage in its first look, so search engines are pointed to the main one.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return <OnePage />;
}
