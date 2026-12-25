import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Home } from "@/components/app/Home";
import { Frame } from "@/components/app/Frame";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { getSettings } from "@/server/desk";
import { overview } from "@/server/orders";

export const metadata: Metadata = { title: "Home · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const now = new Date();
  const [initial, s] = await Promise.all([overview(user.business_id), getSettings(user.business_id)]);
  return <Frame info={await getFrame(user)}><Home business={user.business} initial={initial} now={{ day: now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }), hour: Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })) }} mode={s.mode} canAi={s.canAi} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading…</p>}><Screen /></Suspense>;
}
