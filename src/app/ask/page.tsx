import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Ask } from "@/components/app/Ask";
import { Frame } from "@/components/app/Frame";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { aiOn } from "@/server/desk";
import { canTalk } from "@/server/talk";

export const metadata: Metadata = { title: "Ask Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return <Frame info={await getFrame(user)}><Ask business={user.business} on={await aiOn(user.business_id)} talk={canTalk()} /></Frame>;
}
export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading…</p>}><Screen /></Suspense>;
}
