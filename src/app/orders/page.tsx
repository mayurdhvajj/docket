import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Orders } from "@/components/app/Orders";
import { DemoMode } from "@/components/app/DemoMode";
import { currentUser } from "@/server/auth";
import { indiaDay } from "@/server/day";
import { listOrders } from "@/server/orders";

export const metadata: Metadata = { title: "Orders · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return <DemoMode on={user.demo}><Orders business={user.business} initial={await listOrders(user.business_id)} today={indiaDay(new Date())} /></DemoMode>;
}

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading your orders…</p>}><Screen /></Suspense>;
}
