import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Ask } from "@/components/app/Ask";
import { DemoMode } from "@/components/app/DemoMode";
import { currentUser } from "@/server/auth";
import { aiOn } from "@/server/desk";

export const metadata: Metadata = { title: "Ask Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return <DemoMode on={user.demo}><Ask business={user.business} on={await aiOn(user.business_id)} /></DemoMode>;
}
export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading…</p>}><Screen /></Suspense>;
}
