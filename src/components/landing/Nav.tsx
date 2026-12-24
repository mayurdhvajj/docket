"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { btn, cx, wrap } from "./styles";

const links = [
  { href: "/product", label: "Product" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
  { href: "/demo", label: "Live demo" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-line-2 bg-bg">
      <div className={cx(wrap, "flex h-16 items-center justify-between")}>
        <Logo />
        <nav aria-label="Main" className="hidden items-center lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={cx("px-3.5 py-3 text-[15px] transition-colors hover:text-ink", path === l.href ? "text-ink underline decoration-accent decoration-2 underline-offset-8" : "text-ink-2")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/waitlist" className={cx(btn.base, btn.primary, "h-11 whitespace-nowrap px-5 text-[15px]")}>Join waitlist</Link>
          <button
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-bg px-5 pb-5 pt-2 lg:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={path === l.href ? "page" : undefined} className={cx("block border-b border-line py-3.5 text-[16px] font-medium", path === l.href && "text-accent-ink")}>
              {l.label}
            </Link>
          ))}
          <Link href="/waitlist" onClick={() => setOpen(false)} className="block py-3.5 text-[16px] font-medium text-accent-ink">Join the waitlist</Link>
        </div>
      )}
    </header>
  );
}
