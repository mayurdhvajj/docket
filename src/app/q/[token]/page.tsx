import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { CustomerQuote } from "@/components/app/CustomerQuote";
import { CustomerQuoteSkeleton } from "@/components/app/Skeleton";
import { getSettings } from "@/server/desk";
import { forCustomer, quoteByToken } from "@/server/quotes";

// The address is the customer's key, so it's kept out of search engines and never passed to other sites.
// Its own description, because WhatsApp shows it as the link's preview.
const about = { title: "Your quote", description: "See the price of your order and approve it." };
export const metadata: Metadata = { ...about, openGraph: about, twitter: about, robots: { index: false, follow: false }, referrer: "no-referrer" };

async function Screen({ params }: { params: Promise<{ token: string }> }) {
  await io();
  const { token } = await params;
  const q = await quoteByToken(token);
  if (!q) return <p className="py-16 text-center text-[16px] text-ink-2">This quote wasn&apos;t found. Please check the link in your WhatsApp chat.</p>;
  return <CustomerQuote token={token} initial={forCustomer(q, (await getSettings(q.business_id)).rules)} />;
}
export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return <main className="min-h-dvh bg-bg-2 px-4 py-8"><Suspense fallback={<CustomerQuoteSkeleton />}><Screen params={params} /></Suspense></main>;
}
