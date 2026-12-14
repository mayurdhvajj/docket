import type { Metadata } from "next";
import { AppShell } from "@/components/app/Shell";

export const metadata: Metadata = {
  title: "Docket",
  robots: { index: false },
};

export default function LiveLayout({ children }: { children: React.ReactNode }) {
  return <AppShell live>{children}</AppShell>;
}
