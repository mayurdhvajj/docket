"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ComponentProps } from "react";
import { useTr } from "@/components/app/Frame";
import { HOME_SECTIONS, sitePath } from "@/lib/tr";

/** The homepage section an address opens: "pricing" for /pricing and /hi/pricing, "home" for / and /hi. Null for any other page. */
function sectionOf(path: string, lang: string) {
  const page = (lang === "en" ? path : path.slice(lang.length + 1)).slice(1);
  return page === "" ? "home" : (HOME_SECTIONS as readonly string[]).includes(page) ? page : null;
}

/**
 * A link that stays in the language the visitor is reading.
 * On the homepage, a link to one of its sections (/pricing, /faq, …) scrolls there and changes the address, without loading a page.
 */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> & { href: string }) {
  const { lang } = useTr(), path = usePathname(), to = sitePath(lang, href), section = sectionOf(to, lang);
  const here = !!section && !!sectionOf(path, lang);
  return (
    <Link
      href={to}
      prefetch={here ? false : undefined}
      onNavigate={(e) => {
        const el = here && document.getElementById(section);
        if (!el) return;
        e.preventDefault();
        if (location.pathname !== to) history.pushState(null, "", to);
        el.scrollIntoView();
        // The next Tab goes on from the section, as it does after a #link.
        el.focus({ preventScroll: true });
      }}
      {...rest}
    />
  );
}

/** Opens the homepage at a section, for /pricing and the like. Leaves the page alone if the browser has already put the visitor back where they were. */
export function StartAt({ section }: { section: string }) {
  useEffect(() => { if (scrollY < 1) document.getElementById(section)?.scrollIntoView({ behavior: "instant" }); }, [section]);
  return null;
}
