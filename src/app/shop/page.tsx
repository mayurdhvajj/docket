import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shop } from "@/components/app/Shop";
import { Frame } from "@/components/app/Frame";
import { CatalogueSkeleton } from "@/components/app/Skeleton";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { getSettings, listItems } from "@/server/desk";

export const metadata: Metadata = { title: "Catalogue · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [info, settings, items] = await Promise.all([getFrame(user), getSettings(user.business_id), listItems(user.business_id)]);
  return <Frame info={info}><Shop view="items" business={user.business} initial={settings} start={items} /></Frame>;
}
export default function Page() {
  return <Suspense fallback={<CatalogueSkeleton />}><Screen /></Suspense>;
}
