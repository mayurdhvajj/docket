import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Home } from "@/components/app/Home";
import { DemoMode } from "@/components/app/DemoMode";
import { currentUser } from "@/server/auth";
import { getSettings } from "@/server/desk";
import { overview } from "@/server/orders";

export const metadata: Metadata = { title: "Home · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [initial, s] = await Promise.all([overview(user.business_id), getSettings(user.business_id)]);
  return <DemoMode on={user.demo}><Home business={user.business} initial={initial} mode={s.mode} canAi={s.canAi} /></DemoMode>;
}

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading…</p>}><Screen /></Suspense>;
}
