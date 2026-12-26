"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useContext, useMemo, useState, useTransition, type ReactNode } from "react";
import type { FrameInfo } from "@/lib/orders";
import { LANG_COOKIE, translator, type Lang, type Tr, type Translate, type Words } from "@/lib/tr";

// Each language is its own file, so a browser only downloads the one it needs. English needs none.
const FILES: Record<Exclude<Lang, "en">, () => Promise<{ default: Words }>> = {
  hi: () => import("@/lib/words/hi.json"), bn: () => import("@/lib/words/bn.json"), mr: () => import("@/lib/words/mr.json"), te: () => import("@/lib/words/te.json"), ta: () => import("@/lib/words/ta.json"),
  gu: () => import("@/lib/words/gu.json"), kn: () => import("@/lib/words/kn.json"), or: () => import("@/lib/words/or.json"), ml: () => import("@/lib/words/ml.json"), pa: () => import("@/lib/words/pa.json"),
};
// The website's are smaller: only what its moving parts need.
const WEB: typeof FILES = {
  hi: () => import("@/lib/words/web/hi.json"), bn: () => import("@/lib/words/web/bn.json"), mr: () => import("@/lib/words/web/mr.json"), te: () => import("@/lib/words/web/te.json"), ta: () => import("@/lib/words/web/ta.json"),
  gu: () => import("@/lib/words/web/gu.json"), kn: () => import("@/lib/words/web/kn.json"), or: () => import("@/lib/words/web/or.json"), ml: () => import("@/lib/words/web/ml.json"), pa: () => import("@/lib/words/web/pa.json"),
};
const same: Translate = (english) => english, loaded = new Map<() => unknown, Promise<Translate>>();
function wordsFor(file: () => Promise<{ default: Words }>) {
  let p = loaded.get(file);
  if (!p) loaded.set(file, (p = file().then((m) => translator(m.default).translate, () => { loaded.delete(file); return same; }))); // no connection: English for now
  return p;
}

const make = (translate: Translate, lang: Lang): Tr => Object.assign((english: string) => translate(english), { lang });
const Info = createContext<FrameInfo>({ demo: false, mode: "off", needs: 0, quotes: 0, replies: 0, byDocket: 0, talk: false, lang: "en" });
const Language = createContext<{ tr: Tr; choose: (l: Lang) => void }>({ tr: make(same, "en"), choose: () => {} });

/** The counts and mode the sidebar shows, as they were when the page loaded. */
export const useFrame = () => useContext(Info);
/** Turns our English phrases into the language the owner chose. */
export const useTr = () => useContext(Language).tr;
export const useChooseLang = () => useContext(Language).choose;

/** Remembers the language in this browser, for the app. */
export function keepLang(l: Lang) { document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`; }

/** Around a website page in one of the other languages. */
export function SiteFrame({ lang, children }: { lang: Lang; children: ReactNode }) {
  const translate = lang === "en" ? same : use(wordsFor(WEB[lang]));
  const words = useMemo(() => ({ tr: make(translate, lang), choose: () => {} }), [translate, lang]);
  return <Language value={words}><div lang={lang} className="contents">{children}</div></Language>;
}

export function Frame({ info, children }: { info: FrameInfo; children: ReactNode }) {
  const [lang, setLang] = useState(info.lang), router = useRouter(), [, later] = useTransition();
  const translate = lang === "en" ? same : use(wordsFor(FILES[lang]));
  const words = useMemo(() => ({
    tr: make(translate, lang),
    choose: (l: Lang) => {
      keepLang(l);
      later(() => { // the screen stays as it is until the new words are here
        setLang(l);
        router.refresh(); // screens already loaded ahead of time are in the old language
      });
    },
  }), [translate, lang, router]);
  return <Info value={info}><Language value={words}><div lang={lang} className="contents">{children}</div></Language></Info>;
}
