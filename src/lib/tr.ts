// The app's screens in the owner's language. The code is written in English, and words/<language>.json has each phrase in the others.
// {n} is a number or an amount, {x} is anything, {t} is another phrase from the same list. (a|b) is either word. {1}, {2} put them back in the right place.
// A phrase that isn't there stays in English, so nothing ever goes missing. The rules check fails when a language misses one.

export const LANGS = { en: "English", hi: "हिन्दी", bn: "বাংলা", mr: "मराठी", te: "తెలుగు", ta: "தமிழ்", gu: "ગુજરાતી", kn: "ಕನ್ನಡ", or: "ଓଡ଼ିଆ", ml: "മലയാളം", pa: "ਪੰਜਾਬੀ" } as const;
export type Lang = keyof typeof LANGS;
export const LANG_COOKIE = "docket-lang";
export const asLang = (v: unknown): Lang => (typeof v === "string" && Object.hasOwn(LANGS, v) ? (v as Lang) : "en");
// Chrome doesn't know the names of months and days in these two, so we put them in ourselves.
const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NAMES: Partial<Record<Lang, { days: string[]; months: string[] }>> = {
  pa: { days: ["ਐਤਵਾਰ", "ਸੋਮਵਾਰ", "ਮੰਗਲਵਾਰ", "ਬੁੱਧਵਾਰ", "ਵੀਰਵਾਰ", "ਸ਼ੁੱਕਰਵਾਰ", "ਸ਼ਨਿੱਚਰਵਾਰ"], months: ["ਜਨਵਰੀ", "ਫ਼ਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ", "ਜੁਲਾਈ", "ਅਗਸਤ", "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ"] },
  or: { days: ["ରବିବାର", "ସୋମବାର", "ମଙ୍ଗଳବାର", "ବୁଧବାର", "ଗୁରୁବାର", "ଶୁକ୍ରବାର", "ଶନିବାର"], months: ["ଜାନୁଆରୀ", "ଫେବୃଆରୀ", "ମାର୍ଚ୍ଚ", "ଅପ୍ରେଲ", "ମଇ", "ଜୁନ", "ଜୁଲାଇ", "ଅଗଷ୍ଟ", "ସେପ୍ଟେମ୍ବର", "ଅକ୍ଟୋବର", "ନଭେମ୍ବର", "ଡିସେମ୍ବର"] },
};
/** A date or time in the owner's language. Digits stay 0 to 9, like the prices. */
export function when(d: Date, lang: Lang, show: Intl.DateTimeFormatOptions): string {
  const own = NAMES[lang];
  if (!own) return new Intl.DateTimeFormat(lang === "en" ? "en-IN" : `${lang}-IN-u-nu-latn`, show).format(d);
  return new Intl.DateTimeFormat("en-IN", show).formatToParts(d).map(({ type, value }) => {
    if (type === "weekday") return own.days[EN_DAYS.findIndex((x) => x.startsWith(value.slice(0, 3)))] ?? value;
    if (type === "month" && !/\d/.test(value)) return own.months[EN_MONTHS.findIndex((x) => x.startsWith(value.slice(0, 3)))] ?? value;
    return value;
  }).join("");
}

// The website's own pages. The legal ones aren't here: they are in English only.
export const SITE_PAGES = ["", "classic", "product", "how-it-works", "features", "demo", "pricing", "faq", "try", "contact", "waitlist", "login"] as const;
export type SitePage = (typeof SITE_PAGES)[number];
/** The pages that are sections of the homepage. Each name is also the section's id. */
export const HOME_SECTIONS = ["product", "how-it-works", "features", "pricing", "faq", "try", "waitlist"] as const satisfies readonly SitePage[];
/** The homepage has two looks: the lively one at / and the classic one at /classic. next.config.ts sends people who picked the classic one there. */
export const LOOK_COOKIE = "docket-look";
/** Where a website page is in this language: /pricing in English, /hi/pricing in Hindi. */
export const sitePath = (lang: Lang, path: string) => (lang === "en" || !(SITE_PAGES as readonly string[]).includes(path.slice(1).split("#")[0]) ? path : `/${lang}${path === "/" ? "" : path}`);

export type Words = Record<string, string>;
export type Translate = (english: string) => string;
export type Tr = Translate & { lang: Lang };

/** Turns our English phrases into the language these words are in. Lists such as "address, quantity" are translated word by word. */
export function translator(words: Words): { translate: Translate; /** Whether we have words for this, for the tests. */ covered: (text: string) => boolean } {
  const exact = new Map<string, string>(), shapes: { like: RegExp; kinds: string[]; put: string }[] = [], known = new Map<string, string>();
  for (const [en, put] of Object.entries(words)) {
    if (!/\{[nxt]\}|\([^)]*\|/.test(en)) { exact.set(en, put); continue; }
    const kinds: string[] = [];
    const like = en.replace(/[.*+?^$[\]\\]/g, "\\$&").replace(/\(([^()]*)\)/g, (_: string, x: string) => (x.includes("|") ? `(?:${x})` : `\\(${x}\\)`)).replace(/\{([nxt])\}/g, (_: string, k: string) => { kinds.push(k); return k === "n" ? "([−₹]?\\d[\\d,.]*[%Lk]?)" : "([\\s\\S]+?)"; });
    shapes.push({ like: new RegExp(`^${like}$`), kinds, put });
  }
  const find = (text: string): string | null => {
    const whole = exact.get(text);
    if (whole !== undefined) return whole;
    for (const s of shapes) {
      const m = s.like.exec(text);
      if (m) return s.put.replace(/\{(\d)\}/g, (_, i: string) => (s.kinds[+i - 1] === "t" ? translate(m[+i]) : m[+i]));
    }
    return null;
  };
  const translate = (text: string): string => {
    if (!/[a-z]/i.test(text)) return text;
    const had = known.get(text);
    if (had !== undefined) return had;
    if (text.includes("; ")) return text.split("; ").map(translate).join("; ");
    const [, before, inside, after] = /^([\s,]*)([\s\S]*?)([\s,]*)$/.exec(text)!, parts = inside.split(", ");
    const one = before + (find(inside) ?? (parts.length > 1 && parts.every((p) => find(p)) ? parts.map((p) => find(p)).join(", ") : inside)) + after;
    if (known.size > 3000) known.clear();
    known.set(text, one);
    return one;
  };
  return { translate, covered: (t) => find(t) !== null };
}
