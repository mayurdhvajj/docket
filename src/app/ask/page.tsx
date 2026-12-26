import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Ask } from "@/components/app/Ask";
import { Frame } from "@/components/app/Frame";
import { AskSkeleton } from "@/components/app/Skeleton";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { aiOn } from "@/server/desk";
import { canTalk } from "@/server/talk";

export const metadata: Metadata = { title: "Ask Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [info, on] = await Promise.all([getFrame(user), aiOn(user.business_id)]);
  return <Frame info={info}><Ask business={user.business} on={on} talk={canTalk()} /></Frame>;
}
export default function Page() {
  return <Suspense fallback={<AskSkeleton />}><Screen /></Suspense>;
}
