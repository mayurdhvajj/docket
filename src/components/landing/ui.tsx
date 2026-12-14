"use client";

import { useEffect, useRef } from "react";

import { cx } from "./styles";
export { btn, cx } from "./styles";

export function Reveal({ children, className = "", delay = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; delay?: number; as?: React.ElementType }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={cx("reveal", className)} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2 font-mono text-[11.5px] font-medium uppercase tracking-[0.14em] text-accent", className)}>
      <span className="h-px w-5 bg-current" />
      {children}
    </span>
  );
}

export function SectionHead({ eyebrow, title, lede, center, dark }: { eyebrow: string; title: React.ReactNode; lede?: React.ReactNode; center?: boolean; dark?: boolean }) {
  return (
    <Reveal className={cx("mb-14 max-w-3xl", center && "mx-auto text-center")}>
      <Eyebrow className={dark ? "text-[#ff8a5c]" : ""}>{eyebrow}</Eyebrow>
      <h2 className="mt-4 font-display text-[clamp(34px,4.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">{title}</h2>
      {lede && <p className={cx("mt-5 text-[18px] leading-relaxed text-pretty", dark ? "text-white/65" : "text-ink-2", center && "mx-auto max-w-2xl")}>{lede}</p>}
    </Reveal>
  );
}

/** Italic serif accent word inside display headlines. */
export function Em({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <em className={cx("font-serif font-normal italic tracking-[-0.01em] text-accent", className)}>{children}</em>;
}

