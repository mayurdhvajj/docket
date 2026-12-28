"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ComponentProps } from "react";
import { useTr } from "@/components/app/Frame";
import { HOME_SECTIONS, LOOK_COOKIE, sitePath } from "@/lib/tr";

/** The homepage section an address opens: "pricing" for /pricing and /hi/pricing, "home" for / and /hi. Null for any other page. */
function sectionOf(path: string, lang: string) {
  const page = (lang === "en" ? path : path.slice(lang.length + 1)).slice(1);
  return page === "" || page === "classic" ? "home" : (HOME_SECTIONS as readonly string[]).includes(page) ? page : null;
}

/**
 * A link that stays in the language the visitor is reading.
 * On the homepage, a link to one of its sections (/pricing, /faq, …) scrolls there and changes the address, without loading a page.
 */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> & { href: string }) {
  const { lang } = useTr(), path = usePathname(), router = useRouter(), to = sitePath(lang, href), section = sectionOf(to, lang);
  const here = !!section && !!sectionOf(path, lang);
  return (
    <Link
      href={to}
      prefetch={here ? false : undefined}
      onNavigate={(e) => {
        const el = here && document.getElementById(section);
        if (!el) {
          // From another page, people who picked the classic homepage go to that one. next.config.ts does the same when a page is opened in full.
          if (section && !here && document.cookie.includes(`${LOOK_COOKIE}=classic`)) { e.preventDefault(); router.push(sitePath(lang, "/classic") + (section === "home" ? "" : `?at=${section}`)); }
          return;
        }
        e.preventDefault();
        // The classic homepage has one address for all its sections: /pricing is a section of the lively one.
        if (location.pathname !== to && !location.pathname.endsWith("/classic")) history.pushState(null, "", to);
        el.scrollIntoView();
        // The next Tab goes on from the section, as it does after a #link.
        el.focus({ preventScroll: true });
      }}
      {...rest}
    />
  );
}

/** Opens the homepage at a section, for /pricing and the like. The classic look gets its section from the address: /classic?at=pricing. Leaves the page alone if the browser has already put the visitor back where they were. */
export function StartAt({ section }: { section?: string }) {
  useEffect(() => { const id = section ?? new URLSearchParams(location.search).get("at"); if (id && scrollY < 1) document.getElementById(id)?.scrollIntoView({ behavior: "instant" }); }, [section]);
  return null;
}
