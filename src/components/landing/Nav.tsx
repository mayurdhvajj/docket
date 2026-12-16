"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { btn, cx } from "./ui";

const links = [
  { href: "/product", label: "Product" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
  { href: "/try", label: "Try it" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={cx("sticky top-0 z-50 transition-all duration-300", scrolled ? "border-b border-line/80 bg-bg/80 backdrop-blur-xl" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={cx("rounded-full px-3.5 py-2 text-[14px] font-medium transition hover:bg-ink/5 hover:text-ink", path === l.href ? "bg-ink/5 text-ink" : "text-ink-2")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/waitlist" className={cx(btn.base, btn.primary, "h-10 whitespace-nowrap px-4 text-[14px]")}>Join waitlist</Link>
          <button
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-bg px-5 pb-5 pt-2 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={path === l.href ? "page" : undefined} className={cx("block border-b border-line py-3.5 text-[16px] font-medium", path === l.href && "text-accent")}>
              {l.label}
            </Link>
          ))}
          <Link href="/waitlist" onClick={() => setOpen(false)} className="block py-3.5 text-[16px] font-medium text-accent">Join the waitlist →</Link>
        </div>
      )}
    </header>
  );
}
