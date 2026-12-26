import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Frame } from "@/components/app/Frame";
import { PlaySkeleton } from "@/components/app/Skeleton";
import { DemoPlay } from "@/components/app/DemoPlay";
import { addDays } from "@/lib/desk";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { indiaDay } from "@/server/day";
import { visitorChat } from "@/server/demo";

export const metadata: Metadata = { title: "Live demo · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  const chat = user?.demo ? await visitorChat(user.business_id) : null;
  if (!user || !chat) redirect("/demo");
  // Example messages need a date that is always a little ahead.
  const due = new Date(addDays(indiaDay(new Date()), 9) + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
  return <Frame info={await getFrame(user)}><DemoPlay business={user.business} chat={chat.id} due={due} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<PlaySkeleton />}><Screen /></Suspense>;
}
