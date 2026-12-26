import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Home } from "@/components/app/Home";
import { Frame } from "@/components/app/Frame";
import { HomeSkeleton } from "@/components/app/Skeleton";
import { when } from "@/lib/tr";
import { currentUser } from "@/server/auth";
import { getFrame, ownerLang } from "@/server/frame";
import { getSettings } from "@/server/desk";
import { overview } from "@/server/orders";

export const metadata: Metadata = { title: "Home · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const now = new Date(), lang = await ownerLang();
  const [info, initial, s] = await Promise.all([getFrame(user), overview(user.business_id), getSettings(user.business_id)]);
  return <Frame info={info}><Home business={user.business} initial={initial} now={{ day: when(now, lang, { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }), hour: Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })) }} mode={s.mode} canAi={s.canAi} /></Frame>;
}

export default function Page() {
  return <Suspense fallback={<HomeSkeleton />}><Screen /></Suspense>;
}
