"use client";

import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cx } from "@/components/landing/styles";
import { when } from "@/lib/tr";
import { useTr } from "./app/Frame";

// Docket's own dropdown and date picker, in place of the browser's. They work with a mouse, a finger, the keyboard and a screen reader.

/** Puts a popup under its button, or above it where there is more room. A `whole` one, the calendar, is moved to where all of it shows. */
function put(p: HTMLElement, anchor: HTMLElement, right?: boolean, whole?: boolean) {
  const a = anchor.getBoundingClientRect();
  const below = innerHeight - a.bottom - 14, above = a.top - 14, tall = p.scrollHeight + 2, up = below < (whole ? tall : Math.min(tall, 220)) && above > below;
  p.style.minWidth = `${a.width}px`;
  p.style.maxHeight = whole ? `${innerHeight - 16}px` : `${Math.max(120, Math.min(360, up ? above : below))}px`;
  const { width, height } = p.getBoundingClientRect();
  p.style.left = `${Math.max(8, Math.min(right ? a.right - width : a.left, innerWidth - width - 8))}px`;
  p.style.top = `${Math.max(8, Math.min(up ? a.top - height - 6 : a.bottom + 6, innerHeight - height - 8))}px`;
}

/** Keeps a popup next to its button and closes it when you press somewhere else. It is in the browser's top layer, so nothing can cut it off. */
function usePopup(open: boolean, close: () => void, anchor: RefObject<HTMLElement | null>, right?: boolean, whole?: boolean) {
  const pop = useRef<HTMLSpanElement>(null);
  const place = useCallback(() => { if (pop.current && anchor.current) put(pop.current, anchor.current, right, whole); }, [anchor, right, whole]);
  useLayoutEffect(() => {
    const p = pop.current;
    if (!open || !p) return;
    p.showPopover();
    place();
    const out = (e: PointerEvent) => { if (!p.contains(e.target as Node) && !anchor.current?.contains(e.target as Node)) close(); };
    const move = (e: Event) => { if (!(e.target instanceof Node && p.contains(e.target))) place(); };
    document.addEventListener("pointerdown", out, true); window.addEventListener("scroll", move, true); window.addEventListener("resize", move);
    return () => { document.removeEventListener("pointerdown", out, true); window.removeEventListener("scroll", move, true); window.removeEventListener("resize", move); };
  }, [open, place, close, anchor]);
  return { pop, place };
}
const sheet = "fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1.5 text-left font-normal text-ink shadow-card";

export type Option<T extends string> = { value: T; label: string; lang?: string };

/**
 * A dropdown. `label` says what is being chosen, for screen readers.
 * `children` replaces what the button shows, such as three dots. `right` lines the list up with the button's right edge.
 */
export function Select<T extends string>({ label, value, options, onChange, disabled, className, children, placeholder, right }: { label: string; value: T | ""; options: Option<T>[]; onChange: (v: T) => void; disabled?: boolean; className?: string; children?: ReactNode; placeholder?: string; right?: boolean }) {
  const id = useId(), button = useRef<HTMLButtonElement>(null), [open, setOpen] = useState(false), [at, setAt] = useState(0), typed = useRef({ text: "", time: 0 });
  const close = useCallback(() => setOpen(false), []), { pop } = usePopup(open, close, button, right);
  const now = options.find((o) => o.value === value), shown = now?.label ?? placeholder ?? "";
  const show = () => { setAt(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); };
  const done = () => { setOpen(false); button.current?.focus(); };
  const choose = (o?: Option<T>) => { done(); if (o && o.value !== value) onChange(o.value); };
  useEffect(() => { if (open) pop.current?.focus({ preventScroll: true }); }, [open, pop]);
  useEffect(() => { if (open) document.getElementById(`${id}${at}`)?.scrollIntoView({ block: "nearest", behavior: "instant" }); }, [open, at, id]);

  function key(e: KeyboardEvent) {
    const last = options.length - 1;
    const to = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last, PageDown: Math.min(last, at + 8), PageUp: Math.max(0, at - 8) }[e.key];
    if (to !== undefined) setAt(to);
    else if (e.key === "Enter" || (e.key === " " && e.timeStamp - typed.current.time > 700)) choose(options[at]);
    else if (e.key === "Escape" || e.key === "Tab") done();
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Typing jumps to the option that starts with it.
      const t = typed.current; t.text = e.timeStamp - t.time > 700 ? e.key : t.text + e.key; t.time = e.timeStamp;
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text.toLowerCase()));
      if (hit >= 0) setAt(hit);
    } else return;
    e.preventDefault(); e.stopPropagation();
  }
  return (
    <>
      <button
        ref={button} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={shown ? `${label}: ${shown}` : label}
        onClick={() => (open ? close() : show())} onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); show(); } }}
        className={cx(!children && "flex items-center justify-between gap-2 text-left disabled:opacity-60", className)}
      >
        {children ?? <><span className={cx("min-w-0 truncate", !now && "text-ink-3")}>{shown}</span><ChevronDown size={16} aria-hidden className={cx("shrink-0 text-ink-3 transition-transform", open && "rotate-180")} /></>}
      </button>
      {open && (
        // Inside a <label>, a press on the list would press the button again, so that is stopped here.
        <span ref={pop} popover="manual" id={id} role="listbox" aria-label={label} aria-activedescendant={`${id}${at}`} tabIndex={-1} onKeyDown={key} onClick={(e) => e.preventDefault()} className={cx(sheet, "w-max max-w-[min(420px,calc(100vw-16px))] !outline-none")}>
          {options.map((o, i) => (
            <span key={o.value} id={`${id}${i}`} role="option" aria-selected={o.value === value} lang={o.lang} onClick={() => choose(o)} onPointerMove={() => { if (at !== i) setAt(i); }} className={cx("flex min-h-10 cursor-pointer select-none items-center justify-between gap-5 rounded-lg px-3 py-1.5 text-[15px] leading-snug", i === at && "bg-bg-2", o.value === value && "font-medium")}>
              <span className="min-w-0 [overflow-wrap:anywhere]">{o.label}</span><Check size={16} aria-hidden className={cx("shrink-0 text-accent", o.value !== value && "invisible")} />
            </span>
          ))}
        </span>
      )}
    </>
  );
}

/* ---------- dates ---------- */

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const date = (s: string) => new Date(`${s}T00:00:00`);
const plus = (s: string, days: number) => { const d = date(s); d.setDate(d.getDate() + days); return iso(d); };
/** The same day in another month, or its last day if that month is shorter. */
const month = (s: string, n: number) => { const d = date(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const short = (s: string) => [...new Intl.Segmenter().segment(s)].slice(0, 2).map((x) => x.segment).join("");

/** A date as yyyy-mm-dd, or "" for none. */
export function DatePicker({ label, value, onChange, className }: { label: string; value: string; onChange: (v: string) => void; className?: string }) {
  const tr = useTr(), id = useId(), button = useRef<HTMLButtonElement>(null), [open, setOpen] = useState(false), [day, setDay] = useState("");
  const close = useCallback(() => setOpen(false), []), { pop, place } = usePopup(open, close, button, false, true);
  const today = open ? iso(new Date()) : "", say = (s: string, o: Intl.DateTimeFormatOptions) => when(date(s), tr.lang, o);
  const done = () => { setOpen(false); button.current?.focus(); };
  const pick = (v: string) => { done(); if (v !== value) onChange(v); };
  const byKey = useRef(false);
  useEffect(() => { if (!open) return; place(); if (byKey.current) document.getElementById(`${id}${day}`)?.focus({ preventScroll: true }); byKey.current = false; }, [open, day, id, place]);
  function key(e: KeyboardEvent) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return done(); }
    if (!(e.target as HTMLElement).dataset.day) return;
    const week = (date(day).getDay() + 6) % 7;
    const to = { ArrowLeft: plus(day, -1), ArrowRight: plus(day, 1), ArrowUp: plus(day, -7), ArrowDown: plus(day, 7), Home: plus(day, -week), End: plus(day, 6 - week), PageUp: month(day, -1), PageDown: month(day, 1) }[e.key];
    if (!to) return;
    e.preventDefault(); byKey.current = true; setDay(to);
  }
  const first = day && `${day.slice(0, 8)}01`, from = first && plus(first, -((date(first).getDay() + 6) % 7));
  const weeks = from ? Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => plus(from, w * 7 + d))).filter((w) => w.some((d) => d.slice(0, 7) === day.slice(0, 7))) : [];
  const arrow = "grid h-10 w-10 place-items-center rounded-lg text-ink-2 hover:bg-bg-2 hover:text-ink", foot = "min-h-10 rounded-lg px-3 text-[14px] font-medium hover:bg-bg-2";
  return (
    <>
      <button ref={button} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${value ? say(value, { day: "numeric", month: "long", year: "numeric" }) : tr("Choose a date")}`} onClick={() => { if (open) return close(); byKey.current = true; setDay(value || iso(new Date())); setOpen(true); }} className={cx("flex items-center justify-between gap-2 text-left", className)}>
        <span className={cx("min-w-0 truncate", !value && "text-ink-3")}>{value ? say(value, { day: "numeric", month: "short", year: "numeric" }) : tr("Choose a date")}</span><Calendar size={16} aria-hidden className="shrink-0 text-ink-3" />
      </button>
      {open && (
        <span ref={pop} popover="manual" role="dialog" aria-label={label} onKeyDown={key} onClick={(e) => e.preventDefault()} className={cx(sheet, "w-[308px] !p-2.5")}>
          <span className="flex items-center justify-between">
            <button type="button" aria-label={tr("Previous month")} onClick={() => setDay(month(day, -1))} className={arrow}><ChevronLeft size={18} aria-hidden /></button>
            <span aria-live="polite" className="text-[15px] font-semibold">{say(day, { month: "long", year: "numeric" })}</span>
            <button type="button" aria-label={tr("Next month")} onClick={() => setDay(month(day, 1))} className={arrow}><ChevronRight size={18} aria-hidden /></button>
          </span>
          <span role="grid" className="mt-1 block">
            <span role="row" className="grid grid-cols-7 text-center text-[11px] text-ink-3">{weeks[0].map((d) => <span key={d} role="columnheader" aria-label={say(d, { weekday: "long" })} className="py-1.5">{short(say(d, { weekday: "short" }))}</span>)}</span>
            {weeks.map((w) => (
              <span key={w[0]} role="row" className="grid grid-cols-7">
                {w.map((d) => (
                  <span key={d} role="gridcell" aria-selected={d === value}>
                    <button id={`${id}${d}`} data-day={d} type="button" tabIndex={d === day ? 0 : -1} aria-current={d === today ? "date" : undefined} aria-label={say(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} onClick={() => pick(d)} className={cx("grid h-10 w-full place-items-center rounded-lg text-[14.5px] tabular-nums", d === value ? "bg-ink font-semibold text-white" : cx("hover:bg-bg-2", d === today && "font-semibold text-accent-ink ring-1 ring-inset ring-accent/50", d.slice(0, 7) !== day.slice(0, 7) && "text-ink-3"))}>{Number(d.slice(8))}</button>
                  </span>
                ))}
              </span>
            ))}
          </span>
          <span className="mt-1.5 flex justify-between border-t border-line-2 pt-1.5"><button type="button" disabled={!value} onClick={() => pick("")} className={cx(foot, "text-ink-2 disabled:opacity-40")}>{tr("Clear")}</button><button type="button" onClick={() => pick(today)} className={foot}>{tr("Today")}</button></span>
        </span>
      )}
    </>
  );
}
