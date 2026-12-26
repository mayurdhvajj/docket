import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Orders } from "@/components/app/Orders";
import { Frame } from "@/components/app/Frame";
import { OrdersSkeleton } from "@/components/app/Skeleton";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { indiaDay } from "@/server/day";
import { listOrders } from "@/server/orders";

export const metadata: Metadata = { title: "Orders · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [info, initial] = await Promise.all([getFrame(user), listOrders(user.business_id)]);
  return <Frame info={info}><Orders business={user.business} initial={initial} today={indiaDay(new Date())} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<OrdersSkeleton />}><Screen /></Suspense>;
}
