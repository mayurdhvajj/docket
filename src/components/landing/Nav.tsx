"use client";

import { SiteLink } from "./SiteLink";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Languages, Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { btn, cx, wrap } from "./styles";
import { keepLang, useTr } from "@/components/app/Frame";
import { HOME_SECTIONS, LANGS, SITE_PAGES, sitePath, type Lang } from "@/lib/tr";

// All but the demo are sections of the homepage, so SiteLink scrolls to them.
const links = [
  { href: "/product", label: "Product" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
  { href: "/demo", label: "Live demo" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export function Nav() {
  const tr = useTr();
  // in the other languages the word for a product means goods for sale
  const name = (label: string) => (label === "Product" && tr.lang !== "en" ? tr("Product tour") : tr(label));
  const [open, setOpen] = useState(false);
  const path = usePathname(), router = useRouter();
  // The same page without its language: /hi/pricing is /pricing. Legal pages are in English only, so they have no choice of language.
  const here = tr.lang === "en" ? path : path.slice(tr.lang.length + 1) || "/", hasLangs = (SITE_PAGES as readonly string[]).includes(here.slice(1));

  // Only a page of its own is marked: on the homepage you can scroll on past the section you picked.
  const current = (HOME_SECTIONS as readonly string[]).includes(here.slice(1)) ? null : here;

  return (
    <header className="sticky top-0 z-50 border-b border-line-2 bg-bg">
      <div className={cx(wrap, "flex h-16 items-center justify-between")}>
        <Logo />
        <nav aria-label={tr("Main")} className="hidden items-center lg:flex">
          {links.map((l) => (
            <SiteLink key={l.href} href={l.href} aria-current={current === l.href ? "page" : undefined} className={cx("px-3.5 py-3 text-[15px] transition-colors hover:text-ink", current === l.href ? "text-ink underline decoration-accent decoration-2 underline-offset-8" : "text-ink-2")}>
              {name(l.label)}
            </SiteLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {hasLangs && (
            <label className="relative flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line bg-surface text-[15px] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink hover:border-ink/30 sm:px-4">
              <Languages size={17} aria-hidden />
              <span aria-hidden className="max-sm:hidden">{LANGS[tr.lang]}</span>
              <select aria-label={tr("Language")} value={tr.lang} onChange={(e) => { const l = e.target.value as Lang; keepLang(l); router.push(sitePath(l, here), { scroll: false }); }} className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-full text-[16px] text-ink opacity-0">
                {Object.entries(LANGS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
              </select>
            </label>
          )}
          <SiteLink href="/waitlist" className={cx(btn.base, btn.primary, "h-11 px-4 text-[15px] max-[359px]:hidden sm:px-5")}>{tr("Join waitlist")}</SiteLink>
          <button
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? tr("Close menu") : tr("Open menu")}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-line bg-bg px-5 pb-5 pt-2 lg:hidden">
          {links.map((l) => (
            <SiteLink key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={current === l.href ? "page" : undefined} className={cx("block border-b border-line py-3.5 text-[16px] font-medium", current === l.href && "text-accent-ink")}>
              {name(l.label)}
            </SiteLink>
          ))}
          <SiteLink href="/waitlist" onClick={() => setOpen(false)} className="block py-3.5 text-[16px] font-medium text-accent-ink">{tr("Join the waitlist")}</SiteLink>
        </div>
      )}
    </header>
  );
}
