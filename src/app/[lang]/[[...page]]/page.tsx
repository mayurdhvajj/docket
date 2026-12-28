import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import * as home from "@/app/page";
import * as classic from "@/app/classic/page";
import * as contact from "@/app/contact/page";
import * as demo from "@/app/demo/page";
import * as faq from "@/app/faq/page";
import * as features from "@/app/features/page";
import * as how from "@/app/how-it-works/page";
import * as login from "@/app/login/page";
import * as pricing from "@/app/pricing/page";
import * as product from "@/app/product/page";
import * as tryIt from "@/app/try/page";
import * as waitlist from "@/app/waitlist/page";
import { SiteFrame } from "@/components/app/Frame";
import { LANGS, sitePath, type Lang, type SitePage } from "@/lib/tr";
import { shareImage } from "@/lib/share";
import { setSiteLang, siteWords } from "@/server/site";

// The website in the ten other languages: /hi, /gu/pricing and so on. Each is the English page, with its words changed.
const PAGES: Record<SitePage, { default: ComponentType; metadata?: Metadata }> = { "": home, classic, product, "how-it-works": how, features, demo, pricing, faq, try: tryIt, contact, waitlist, login };
type Props = { params: Promise<{ lang: string; page?: string[] }> };

async function find(params: Props["params"]) {
  const { lang, page = [] } = await params, name = page.join("/");
  if (lang === "en" || !Object.hasOwn(LANGS, lang) || !Object.hasOwn(PAGES, name)) notFound();
  return { lang: lang as Lang, name: name as SitePage };
}

export const generateStaticParams = () => Object.keys(LANGS).filter((l) => l !== "en").flatMap((lang) => Object.keys(PAGES).map((p) => ({ lang, page: p ? [p] : [] })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, name } = await find(params), tr = await siteWords(lang), m = PAGES[name].metadata;
  const title = m?.title ? `${tr(String(m.title).replace(" · Docket", ""))} · Docket` : `${tr("Selling in DMs?")} ${tr("Try Docket.")}`;
  const description = tr(m?.description ?? "It takes the order, sends the price, tracks the payment and remembers the date. <b>You just pack.</b>").replace(/<\/?b>/g, "");
  return { ...m, title, description, openGraph: { ...shareImage(name === "demo" ? "demo" : "home"), title, description, locale: `${lang}_IN` }, alternates: { canonical: sitePath(lang, name === "classic" ? "/" : `/${name}`) } };
}

export default async function Page({ params }: Props) {
  const { lang, name } = await find(params), Body = PAGES[name].default;
  await setSiteLang(lang);
  return <SiteFrame lang={lang}><Body /></SiteFrame>;
}
