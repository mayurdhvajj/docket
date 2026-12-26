"use client";

import { Check, Copy, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { cx } from "@/components/landing/styles";
import type { Heading } from "@/lib/markdown";
import { useCopy } from "./CodeBlock";

/** Hands the page to an AI assistant, as the Markdown it was written in. */
export function PageTools({ source, file }: { source: string; file: string }) {
  const [done, copy] = useCopy(), look = "inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[14px] text-ink-2 hover:border-ink/30 hover:text-ink";
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" onClick={() => copy(source)} className={look}>{done ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}<span aria-live="polite">{done ? "Copied" : "Copy page for AI"}</span></button>
      <a href={file} className={look}><FileText size={15} aria-hidden />View as Markdown</a>
    </div>
  );
}

/** The headings of the page. Marks the one being read. */
export function Toc({ items }: { items: Heading[] }) {
  const [now, setNow] = useState<string | undefined>(items[0]?.id);
  useEffect(() => {
    let frame = 0;
    const see = () => { frame = 0; const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4; const passed = items.filter((h) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) < 130); setNow((end && scrollY > 0 ? items.at(-1) : (passed.at(-1) ?? items[0]))?.id); };
    const on = () => { frame ||= requestAnimationFrame(see); };
    addEventListener("scroll", on, { passive: true }); on();
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(frame); };
  }, [items]);
  return (
    <nav aria-label="On this page">
      <p className="text-[13px] font-semibold">On this page</p>
      <ul className="mt-2 border-l border-line">
        {items.map((h) => <li key={h.id}><a href={`#${h.id}`} aria-current={now === h.id ? "location" : undefined} className={cx("-ml-px block border-l-2 py-1.5 text-[14px] leading-snug", h.deep ? "pl-7" : "pl-4", now === h.id ? "border-accent font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink")}>{h.text}</a></li>)}
      </ul>
    </nav>
  );
}
