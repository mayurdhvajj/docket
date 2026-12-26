import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Inbox } from "@/components/app/Inbox";
import { Frame } from "@/components/app/Frame";
import { InboxSkeleton } from "@/components/app/Skeleton";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { listConversations } from "@/server/inbox";

export const metadata: Metadata = { title: "Inbox · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [info, initial] = await Promise.all([getFrame(user), listConversations(user.business_id)]);
  return <Frame info={info}><Inbox business={user.business} initial={initial} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<InboxSkeleton />}><Screen /></Suspense>;
}
