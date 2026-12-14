import Link from "next/link";

/** Docket mark: a chat bubble shaped like a "D", holding the lines of an order slip. */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path
        d="M7.5 3.5H16a12.5 12.5 0 0 1 0 25h-5.2l-4.3 3.6a.6.6 0 0 1-1-.46V5a1.5 1.5 0 0 1 1.5-1.5Z"
        fill="#16140F"
      />
      <rect x="10.5" y="10" width="10" height="2.6" rx="1.3" fill="#FAF7F2" />
      <rect x="10.5" y="14.7" width="6.5" height="2.6" rx="1.3" fill="#FAF7F2" />
      <rect x="10.5" y="19.4" width="8.5" height="2.6" rx="1.3" fill="#FF5A1F" />
    </svg>
  );
}

export function Logo({ href = "/", size = 30, className = "" }: { href?: string; size?: number; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Docket home">
      <LogoMark size={size} />
      <span className="font-display text-[22px] font-bold tracking-[-0.04em] leading-none">docket</span>
    </Link>
  );
}
