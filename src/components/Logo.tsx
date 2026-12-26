"use client";

import { useTr } from "./app/Frame";
import { SiteLink } from "./landing/SiteLink";

/**
 * Docket mark: a "D" torn off a docket pad, perforations down its straight edge.
 * Drawn on a 32 grid in even steps so it stays sharp at 16px. Same shape as app/icon.svg.
 */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path fill="#ff5a1f" fillRule="evenodd" d="M4 2h12a14 14 0 0 1 0 28H4v-2a3 3 0 0 0 0-6v-3a3 3 0 0 0 0-6v-3a3 3 0 0 0 0-6Zm9 8v12h3a6 6 0 0 0 0-12Z" />
    </svg>
  );
}

export function Logo({ href = "/", size = 28, className = "" }: { href?: string; size?: number; className?: string }) {
  const tr = useTr();
  return (
    <SiteLink href={href} className={`inline-flex min-h-11 items-center gap-2 ${className}`} aria-label={tr("Docket home")}>
      <LogoMark size={size} />
      <span className="font-display text-[23px] font-semibold leading-none tracking-[-0.04em]">docket</span>
    </SiteLink>
  );
}
