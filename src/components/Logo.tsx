import Link from "next/link";
import { useId } from "react";

/**
 * Docket mark: a chat bubble shaped like a "D", holding an order slip that ends in a tick.
 * Customer message in, finished order out. Transparent around the shape, so it sits on any background.
 */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`${id}-fill`} x1="5" y1="3" x2="29" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF8A4C" />
          <stop offset="0.55" stopColor="#FF5A1F" />
          <stop offset="1" stopColor="#D9400B" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="16" y1="3" x2="16" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M8 3h8.5a12.5 12.5 0 0 1 0 25h-5.1l-4.6 3.7a.6.6 0 0 1-.98-.47V5a2 2 0 0 1 2-2Z" fill={`url(#${id}-fill)`} />
      <path d="M8 3h8.5A12.5 12.5 0 0 1 29 15.5H6V5a2 2 0 0 1 2-2Z" fill={`url(#${id}-shine)`} />
      <rect x="10.5" y="9.4" width="10.5" height="2.7" rx="1.35" fill="#fff" />
      <rect x="10.5" y="14.2" width="6.8" height="2.7" rx="1.35" fill="#fff" fillOpacity="0.82" />
      <path d="M11.2 21.1l2.3 2.2 4.4-4.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/", size = 30, className = "" }: { href?: string; size?: number; className?: string }) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-2 ${className}`} aria-label="Docket home">
      <LogoMark size={size} className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="font-display text-[22px] font-bold leading-none tracking-[-0.045em]">
        docket<span className="text-accent">.</span>
      </span>
    </Link>
  );
}
