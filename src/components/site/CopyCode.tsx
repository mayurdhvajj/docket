"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cx } from "@/components/landing/styles";

/** A block of code with a button that copies it. */
export function CopyCode({ code, wrap }: { code: string; wrap?: boolean }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard.writeText(code).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => {});
  return (
    <div className="overflow-hidden rounded-xl bg-ink text-white">
      <div className="flex justify-end border-b border-white/10 px-2">
        <button type="button" onClick={copy} className="inline-flex h-10 items-center gap-1.5 px-2 text-[13px] text-white/75 hover:text-white focus-visible:outline-white focus-visible:-outline-offset-4">{done ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}<span aria-live="polite">{done ? "Copied" : "Copy"}</span></button>
      </div>
      <pre tabIndex={0} className={cx("overflow-x-auto p-4 text-[13.5px] leading-relaxed", wrap && "whitespace-pre-wrap")}><code>{code}</code></pre>
    </div>
  );
}
