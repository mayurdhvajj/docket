import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Inbox } from "@/components/app/Inbox";
import { Frame } from "@/components/app/Frame";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { listConversations } from "@/server/inbox";

export const metadata: Metadata = { title: "Inbox · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return <Frame info={await getFrame(user)}><Inbox business={user.business} initial={await listConversations(user.business_id)} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading your inbox…</p>}><Screen /></Suspense>;
}
