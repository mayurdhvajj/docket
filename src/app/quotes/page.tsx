import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Frame } from "@/components/app/Frame";
import { QuotesSkeleton } from "@/components/app/Skeleton";
import { Quotes } from "@/components/app/Quotes";
import { currentUser } from "@/server/auth";
import { indiaDay } from "@/server/day";
import { getSettings } from "@/server/desk";
import { getFrame } from "@/server/frame";
import { listQuotes } from "@/server/orders";

export const metadata: Metadata = { title: "Quotations · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [info, initial, { rules }] = await Promise.all([getFrame(user), listQuotes(user.business_id), getSettings(user.business_id)]);
  return <Frame info={info}><Quotes business={user.business} initial={initial} rules={rules} today={indiaDay(new Date())} /></Frame>;
}
export default function Page() {
  return <Suspense fallback={<QuotesSkeleton />}><Screen /></Suspense>;
}
