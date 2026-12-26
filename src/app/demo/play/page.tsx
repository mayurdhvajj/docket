import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Frame } from "@/components/app/Frame";
import { PlaySkeleton } from "@/components/app/Skeleton";
import { DemoPlay } from "@/components/app/DemoPlay";
import { addDays } from "@/lib/desk";
import { currentUser } from "@/server/auth";
import { listItems } from "@/server/desk";
import { getFrame } from "@/server/frame";
import { indiaDay } from "@/server/day";
import { DEMO_SHOP, visitorChat } from "@/server/demo";

export const metadata: Metadata = { title: "Live demo · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  const chat = user?.demo ? await visitorChat(user.business_id) : null;
  if (!user || !chat) redirect("/demo");
  // Example messages need a date that is always a little ahead.
  const due = new Date(addDays(indiaDay(new Date()), 9) + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
  // In a shop the visitor made, the examples ask for what it sells.
  const sells = user.business === DEMO_SHOP ? [] : (await listItems(user.business_id)).slice(0, 3).map((i) => i.name);
  return <Frame info={await getFrame(user)}><DemoPlay business={user.business} chat={chat.id} due={due} sells={sells} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<PlaySkeleton />}><Screen /></Suspense>;
}
