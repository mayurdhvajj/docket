import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Orders } from "@/components/app/Orders";
import { Frame } from "@/components/app/Frame";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { indiaDay } from "@/server/day";
import { listOrders } from "@/server/orders";

export const metadata: Metadata = { title: "Orders · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return <Frame info={await getFrame(user)}><Orders business={user.business} initial={await listOrders(user.business_id)} today={indiaDay(new Date())} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading your orders…</p>}><Screen /></Suspense>;
}
