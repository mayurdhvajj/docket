import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Shop } from "@/components/app/Shop";
import { Frame } from "@/components/app/Frame";
import { currentUser } from "@/server/auth";
import { getFrame } from "@/server/frame";
import { getSettings, listItems } from "@/server/desk";

export const metadata: Metadata = { title: "Catalogue · Docket", robots: { index: false } };

async function Screen() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [settings, items] = await Promise.all([getSettings(user.business_id), listItems(user.business_id)]);
  return <Frame info={await getFrame(user)}><Shop view="items" business={user.business} initial={settings} start={items} /></Frame>;
}
export default function Page() {
  return <Suspense fallback={<p className="p-6 text-ink-3">Loading…</p>}><Screen /></Suspense>;
}
