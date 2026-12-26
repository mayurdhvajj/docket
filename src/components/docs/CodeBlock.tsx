"use client";

import { Check, Copy } from "lucide-react";
import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/components/landing/styles";

// Picking a language in one block picks it in all of them, and it is remembered.
const KEY = "docket-docs-tab", EVENT = "docket-docs-tab";
const listen = (f: () => void) => { window.addEventListener(EVENT, f); window.addEventListener("storage", f); return () => { window.removeEventListener(EVENT, f); window.removeEventListener("storage", f); }; };
const saved = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const pick = (label: string) => { try { localStorage.setItem(KEY, label); } catch { /* private window */ } window.dispatchEvent(new Event(EVENT)); };

export function useCopy() {
  const [done, setDone] = useState(false);
  return [done, (text: string) => void navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => {})] as const;
}

/** A block of code with a copy button, and tabs when the same thing is shown in several languages. */
export function CodeBlock({ codes, wrap }: { codes: { code: string; view: ReactNode; label: string; title: string }[]; wrap?: boolean }) {
  const id = useId(), [done, copy] = useCopy(), [mine, setMine] = useState("");
  const chosen = useSyncExternalStore(listen, saved, () => ""), tabs = codes.length > 1;
  const has = (l: string) => codes.some((c) => c.label === l), now = codes.find((c) => c.label === (has(chosen) ? chosen : mine)) ?? codes[0];
  const go = (label: string) => { setMine(label); pick(label); };
  function key(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = codes[(codes.indexOf(now) + step + codes.length) % codes.length].label;
    go(next); document.getElementById(`${id}${next}`)?.focus();
  }
  return (
    <div className="overflow-hidden rounded-xl bg-[#1d1c1a] text-[#eceae4]">
      <div className="flex min-h-11 items-stretch justify-between border-b border-white/10 pl-4 pr-1">
        {tabs ? (
          <div role="tablist" aria-label="Language" className="no-scrollbar -ml-2 flex min-w-0 overflow-x-auto" onKeyDown={key}>
            {codes.map((c) => <button key={c.label} id={`${id}${c.label}`} type="button" role="tab" aria-selected={c === now} aria-controls={`${id}code`} tabIndex={c === now ? 0 : -1} onClick={() => go(c.label)} className={cx("whitespace-nowrap border-b-2 px-2.5 text-[13.5px] focus-visible:outline-white focus-visible:-outline-offset-4", c === now ? "border-accent text-white" : "border-transparent text-white/65 hover:text-white")}>{c.label}</button>)}
          </div>
        ) : <span className="min-w-0 self-center truncate text-[13px] text-white/65">{now.title}</span>}
        <button type="button" onClick={() => copy(now.code)} className="inline-flex shrink-0 items-center gap-1.5 px-3 text-[13px] text-white/75 hover:text-white focus-visible:outline-white focus-visible:-outline-offset-4">{done ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}<span aria-live="polite">{done ? "Copied" : "Copy"}</span></button>
      </div>
      {tabs && now.title && <p className="border-b border-white/10 px-4 py-1.5 text-[12.5px] text-white/65">{now.title}</p>}
      <pre id={`${id}code`} role={tabs ? "tabpanel" : undefined} aria-labelledby={tabs ? `${id}${now.label}` : undefined} tabIndex={0} className={cx("overflow-x-auto p-4 text-[13.5px] leading-[1.65] focus-visible:outline-white focus-visible:-outline-offset-4", wrap && "whitespace-pre-wrap")}><code>{now.view}</code></pre>
    </div>
  );
}
