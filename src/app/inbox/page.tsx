import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Inbox } from "@/components/app/Inbox";
import { DemoMode } from "@/components/app/DemoMode";
import { currentUser } from "@/server/auth";
import { listConversations } from "@/server/inbox";

export const metadata: Metadata = { title: "Inbox · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return <DemoMode on={user.demo}><Inbox business={user.business} initial={await listConversations(user.business_id)} /></DemoMode>;
}

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading your inbox…</p>}><Screen /></Suspense>;
}
