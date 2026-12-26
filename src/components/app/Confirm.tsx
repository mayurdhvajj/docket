"use client";

import { useEffect, useRef } from "react";
import { cx } from "@/components/landing/styles";
import { act } from "./bits";
import { useTr } from "./Frame";

/** Asks before something that can't be undone. */
export function Confirm({ text, yes, onYes, onClose }: { text: string; yes: string; onYes: () => void; onClose: () => void }) {
  const tr = useTr(), box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);
  return (
    <dialog ref={box} role="alertdialog" aria-label={text} onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }} className="m-auto w-[min(400px,calc(100vw-32px))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-ink/30">
      <div className="p-5">
        <p className="text-[16.5px] font-medium leading-snug [overflow-wrap:anywhere]">{text}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" autoFocus onClick={() => box.current?.close()} className={cx(act.base, act.line)}>{tr("Cancel")}</button>
          <button type="button" onClick={() => { box.current?.close(); onYes(); }} className={cx(act.base, "bg-bad text-white hover:bg-[#ad2b21]")}>{yes}</button>
        </div>
      </div>
    </dialog>
  );
}
