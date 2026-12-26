import "server-only";

import { cache } from "react";
import { asLang, translator, type Lang, type Tr, type Words } from "@/lib/tr";

// Website pages are made ahead of time, once per language. The page says which language it's in, and every section below it reads that.
const english: Tr = Object.assign((s: string) => s, { lang: "en" as Lang });
const page = cache((): { tr: Tr } => ({ tr: english }));

/** Turns our English phrases into the language of the page being made. */
export const siteTr = (): Tr => page().tr;

/** All the words for one language: the app's, and the website's. */
export async function siteWords(lang: Lang): Promise<Tr> {
  if (lang === "en") return english;
  const files = await Promise.all([import(`@/lib/words/${lang}.json`), import(`@/lib/words/web/${lang}.json`), import(`@/lib/words/pages/${lang}.json`)]);
  const words: Words = Object.assign({}, ...files.map((f: { default: Words }) => f.default));
  return Object.assign(translator(words).translate, { lang });
}
export async function setSiteLang(lang: string) { page().tr = await siteWords(asLang(lang)); }
