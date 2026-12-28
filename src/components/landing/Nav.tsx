"use client";

import { SiteLink } from "./SiteLink";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, ViewTransition } from "react";
import { Languages, Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Select } from "@/components/Pick";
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

// The menu stays where it is while one look makes way for the other.
const STAY = { "look-next": "look-stay", "look-back": "look-stay", default: "none" };

export function Nav() {
  const tr = useTr();
  // in the other languages the word for a product means goods for sale
  const name = (label: string) => (label === "Product" && tr.lang !== "en" ? tr("Product tour") : tr(label));
  const [open, setOpen] = useState(false);
  const path = usePathname(), router = useRouter();
  // The same page without its language: /hi/pricing is /pricing. Legal pages are in English only, so they have no choice of language.
  const here = tr.lang === "en" ? path : path.slice(tr.lang.length + 1) || "/", hasLangs = (SITE_PAGES as readonly string[]).includes(here.slice(1));

  // On the homepage, the menu marks the section you are in. A part with no link of its own counts with the one before it. Anywhere else, it marks the page you are on.
  const [seen, setSeen] = useState("");
  useEffect(() => {
    const parts = HOME_SECTIONS.filter((id) => id !== "try").flatMap((id) => document.getElementById(id) ?? []);
    if (!parts.length) return;
    let asked = 0;
    const look = () => { asked = 0; let at = ""; for (const el of parts) if (el.getBoundingClientRect().top <= innerHeight / 2) at = `/${el.id}`; setSeen(at); };
    const soon = () => { asked ||= requestAnimationFrame(look); };
    soon();
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    return () => { cancelAnimationFrame(asked); removeEventListener("scroll", soon); removeEventListener("resize", soon); };
  }, []);
  const home = here === "/" || here === "/classic" || (HOME_SECTIONS as readonly string[]).includes(here.slice(1)), current = home ? seen : here, mark = home ? "location" : "page";

  return (
    <ViewTransition name="look-header" share={STAY} default="none"><header className="sticky top-0 z-50 border-b border-line-2 bg-bg">
      <div className={cx(wrap, "flex h-16 items-center justify-between")}>
        <Logo />
        <nav aria-label={tr("Main")} className="hidden items-center lg:flex">
          {links.map((l) => (
            <SiteLink key={l.href} href={l.href} aria-current={current === l.href ? mark : undefined} className={cx("relative px-3.5 py-3 text-[15px] transition-colors after:absolute after:inset-x-3.5 after:bottom-1.5 after:h-[3px] after:origin-left after:rounded-full after:bg-accent after:transition-transform after:duration-300 hover:text-ink", current === l.href ? "text-ink [text-shadow:0_0_0.6px_currentColor] after:scale-x-100" : "text-ink-2 after:scale-x-0")}>
              {name(l.label)}
            </SiteLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {hasLangs && (
            <Select right label={tr("Language")} value={tr.lang} onChange={(l) => { keepLang(l); router.push(sitePath(l, here), { scroll: false }); }} options={(Object.entries(LANGS) as [Lang, string][]).map(([value, label]) => ({ value, label, lang: value }))} className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line bg-surface text-[15px] hover:border-ink/30 sm:px-4">
              <Languages size={17} aria-hidden /><span className="max-sm:hidden">{LANGS[tr.lang]}</span>
            </Select>
          )}
          <SiteLink href="/waitlist" className={cx(btn.base, btn.primary, "h-11 px-4 text-[15px] max-[389px]:px-2.5 max-[389px]:text-[14px] max-[359px]:hidden sm:px-5")}>{tr("Join waitlist")}</SiteLink>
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
            <SiteLink key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={current === l.href ? mark : undefined} className={cx("block border-b border-line py-3.5 text-[16px] font-medium", current === l.href && "underline decoration-accent decoration-[3px] underline-offset-8")}>
              {name(l.label)}
            </SiteLink>
          ))}
          <SiteLink href="/waitlist" onClick={() => setOpen(false)} className="block py-3.5 text-[16px] font-medium text-accent-ink">{tr("Join the waitlist")}</SiteLink>
        </div>
      )}
    </header></ViewTransition>
  );
}
