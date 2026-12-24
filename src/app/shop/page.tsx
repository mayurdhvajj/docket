import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shop } from "@/components/app/Shop";
import { DemoMode } from "@/components/app/DemoMode";
import { currentUser } from "@/server/auth";
import { getSettings, listItems } from "@/server/desk";

export const metadata: Metadata = { title: "Shop · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [settings, items] = await Promise.all([getSettings(user.business_id), listItems(user.business_id)]);
  return <DemoMode on={user.demo}><Shop business={user.business} initial={settings} start={items} /></DemoMode>;
}
export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading…</p>}><Screen /></Suspense>;
}
