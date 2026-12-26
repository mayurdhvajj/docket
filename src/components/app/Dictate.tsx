"use client";

import { Mic, Square } from "lucide-react";
import { useState } from "react";
import { cx } from "@/components/landing/styles";
import { Working } from "@/components/Working";
import { upload } from "@/lib/client";
import { useRecorder } from "@/lib/media";
import { useTr } from "./Frame";

const SECONDS = 28; // Sarvam takes clips of up to 30

/** Speak instead of typing. The words are added to what is already written, for the owner to check. */
export function Dictate({ disabled, onText, onError, label = "Dictate" }: { disabled?: boolean; onText: (words: string) => void; onError: (text: string) => void; label?: string }) {
  const tr = useTr();
  const [busy, setBusy] = useState(false);
  const { recording, toggle } = useRecorder(SECONDS, async (clip) => {
    setBusy(true);
    try {
      const { text } = await upload<{ text: string }>("/api/dictate", clip);
      if (text) onText(text);
      else onError("Docket didn't hear any words. Please try again.");
    } catch (e) { onError((e as Error).message); }
    setBusy(false);
  }, onError);
  return (
    <button type="button" onClick={toggle} disabled={busy || (disabled && !recording)} aria-label={recording ? tr("Stop dictating") : tr(label)} title={recording ? tr("Stop") : tr(`${label}, up to ${SECONDS} seconds`)} className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-full disabled:opacity-50", recording ? "bg-bad text-white" : "text-ink-2 hover:bg-bg-2")}>
      {busy ? <Working><span className="sr-only">{tr("Writing it down")}</span></Working> : recording ? <Square size={16} aria-hidden /> : <Mic size={19} aria-hidden />}
    </button>
  );
}
/** Joins dictated words to what is already there. */
export const joined = (before: string, words: string, max: number) => (before.trim() ? `${before.trimEnd()} ${words}` : words).slice(0, max);
