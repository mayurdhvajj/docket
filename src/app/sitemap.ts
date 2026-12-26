import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { LANGS, SITE_PAGES, sitePath, type Lang } from "@/lib/tr";

/** Every public page, with its address in each language, so search engines show people the one in theirs. */
export default function sitemap(): MetadataRoute.Sitemap {
  const at = (lang: Lang, page: string) => `https://www.${SITE.domain}${sitePath(lang, `/${page}`)}`, langs = Object.keys(LANGS) as Lang[];
  const guide = { url: `https://www.${SITE.domain}/developers` }; // only in English
  return [guide, ...SITE_PAGES.filter((p) => p !== "login").flatMap((p) => langs.map((l) => ({ url: at(l, p), alternates: { languages: Object.fromEntries(langs.map((x) => [x, at(x, p)])) } })))];
}
