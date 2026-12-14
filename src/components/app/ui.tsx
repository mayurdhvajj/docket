"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Mail, Globe, PenLine, X } from "lucide-react";
import { cx, inr, initials } from "@/lib/format";
import type { Channel } from "@/lib/types";

/* ---------------- layout ---------------- */

export function PageHeader({ title, sub, actions, children }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-[24px] font-semibold tracking-[-0.03em]">{title}</h1>
        {sub && <p className="mt-0.5 text-[13px] text-ink-3">{sub}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ className = "", children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("rounded-2xl border border-line bg-surface", className)} {...rest}>
      {children}
    </div>
  );
}
export function PanelHead({ title, sub, right, className = "" }: { title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-start justify-between gap-3 px-4 pt-4", className)}>
      <div className="min-w-0">
        <h3 className="text-[13.5px] font-semibold">{title}</h3>
        {sub && <p className="mt-0.5 text-[11.5px] text-ink-3">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/* ---------------- controls ---------------- */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "accent" | "ghost" | "subtle" | "danger" | "ok"; size?: "sm" | "md" };
export function Button({ variant = "ghost", size = "md", className = "", ...rest }: BtnProps) {
  const v = {
    primary: "bg-ink text-white hover:bg-[#2b271f]",
    accent: "bg-accent text-white hover:bg-accent-ink",
    ghost: "border border-line bg-surface hover:bg-bg text-ink",
    subtle: "bg-bg-2 text-ink hover:bg-line",
    danger: "border border-bad/30 bg-bad-soft text-bad hover:bg-bad/15",
    ok: "bg-ok text-white hover:bg-ok/90",
  }[variant];
  const s = size === "sm" ? "h-7 px-2.5 text-[11.5px] gap-1 rounded-md" : "h-9 px-3.5 text-[13px] gap-1.5 rounded-lg";
  return <button className={cx("inline-flex shrink-0 items-center justify-center whitespace-nowrap font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40", v, s, className)} {...rest} />;
}

export const toneCls = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-bg-2 text-ink-2",
  accent: "bg-accent-soft text-accent-ink",
  ink: "bg-ink text-white",
} as const;
export type Tone = keyof typeof toneCls;
export function Tag({ tone = "neutral", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold", toneCls[tone], className)}>{children}</span>;
}

export function Input({ className = "", ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx("h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-2 focus:ring-accent/15", className)} {...rest} />;
}
export function Textarea({ className = "", ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx("w-full rounded-lg border border-line bg-surface px-3 py-2 text-[13px] leading-relaxed outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-2 focus:ring-accent/15", className)} {...rest} />;
}
export function Select({ className = "", children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx("h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[13px] outline-none focus:border-ink/40", className)} {...rest}>
      {children}
    </select>
  );
}
export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1 block text-[12px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-3">{hint}</span>}
    </label>
  );
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cx("relative h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-ok" : "bg-line")}>
      <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
    </button>
  );
}
export function Segmented<T extends string>({ value, options, onChange, size = "md" }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex rounded-lg bg-bg-2 p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className={cx("rounded-md font-semibold transition", size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-[12px]", value === o.value ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- data display ---------------- */

export function Stat({ label, value, sub, tone, children }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: Tone; children?: React.ReactNode }) {
  return (
    <Panel className="p-4">
      <p className="text-[11.5px] font-medium text-ink-3">{label}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <p className={cx("font-display text-[24px] font-semibold leading-tight tracking-[-0.03em]", tone === "bad" && "text-bad", tone === "ok" && "text-ok")}>{value}</p>
        {children}
      </div>
      {sub && <p className="mt-0.5 text-[11px] text-ink-3">{sub}</p>}
    </Panel>
  );
}

export function Progress({ value, tone = "ink", className = "" }: { value: number; tone?: "ink" | "ok" | "warn" | "bad" | "accent"; className?: string }) {
  const c = { ink: "bg-ink", ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", accent: "bg-accent" }[tone];
  return (
    <div className={cx("h-1.5 overflow-hidden rounded-full bg-line-2", className)}>
      <div className={cx("h-full rounded-full transition-all duration-500", c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Margin meter with the floor marked. */
export function MarginBar({ margin, floor, dark }: { margin: number; floor: number; dark?: boolean }) {
  const scale = (v: number) => Math.max(0, Math.min(100, v * 2));
  const ok = margin >= floor;
  return (
    <div>
      <div className={cx("relative h-2.5 rounded-full", dark ? "bg-white/10" : "bg-bg-2")}>
        <div className={cx("h-full rounded-full transition-all duration-300", ok ? (dark ? "bg-[#7fe0ad]" : "bg-ok") : dark ? "bg-[#ff8f80]" : "bg-bad")} style={{ width: scale(margin) + "%" }} />
        <div className={cx("absolute -top-1 bottom-[-4px] w-0.5", dark ? "bg-white" : "bg-ink")} style={{ left: scale(floor) + "%" }} />
      </div>
      <div className={cx("mt-1 flex justify-between text-[11px]", dark ? "text-white/60" : "text-ink-3")}>
        <span className={cx("font-semibold", ok ? (dark ? "text-[#7fe0ad]" : "text-ok") : dark ? "text-[#ff8f80]" : "text-bad")}>{margin.toFixed(1)}% margin {ok ? "✓" : "✕"}</span>
        <span>floor {floor}%</span>
      </div>
    </div>
  );
}

export function Avatar({ name, size = 32, className = "" }: { name: string; size?: number; className?: string }) {
  const hues = ["#f3c4a2", "#c9e4d6", "#d8d3f5", "#f5d6e0", "#fde7b0", "#cfe3f5"];
  const h = hues[name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length];
  return (
    <span className={cx("grid shrink-0 place-items-center rounded-full font-bold text-ink-2", className)} style={{ width: size, height: size, background: h, fontSize: size * 0.36 }}>
      {initials(name)}
    </span>
  );
}

export function ChannelBadge({ ch, size = 16 }: { ch: Channel; size?: number }) {
  const s = { width: size, height: size };
  if (ch === "whatsapp")
    return (
      <span style={s} className="grid shrink-0 place-items-center rounded-full bg-[#25d366] text-white" title="WhatsApp">
        <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="currentColor" aria-hidden><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm4.6 12.6c-.2.6-1.1 1.1-1.6 1.2-.4 0-.9.1-2.9-.7-2.4-1-4-3.4-4.1-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.6-.3h.5c.2 0 .4 0 .6.4l.8 2c.1.2.1.3 0 .5l-.4.5c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.2.5.3 0 .1 0 .6-.1 1.1Z" /></svg>
      </span>
    );
  if (ch === "instagram")
    return (
      <span style={s} className="grid shrink-0 place-items-center rounded-[5px] bg-[linear-gradient(45deg,#f9a03f,#e1306c,#833ab4)] text-white" title="Instagram">
        <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /></svg>
      </span>
    );
  const cfg = { email: ["#3b6fe0", Mail, "Email"], website: ["#16140f", Globe, "Website form"], manual: ["#8a8377", PenLine, "Manual"] } as const;
  const [bg, Icon, title] = cfg[ch];
  return (
    <span style={{ ...s, background: bg }} className="grid shrink-0 place-items-center rounded-full text-white" title={title}>
      <Icon size={size * 0.56} strokeWidth={2.5} />
    </span>
  );
}

export function Empty({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      <p className="text-[14px] font-semibold">{title}</p>
      {sub && <p className="mt-1 max-w-sm text-[12.5px] text-ink-3">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Money = ({ v, className = "" }: { v: number; className?: string }) => <span className={cx("font-mono tabular-nums", className)}>{inr(v)}</span>;

/* ---------------- charts (single series, hover tooltips) ---------------- */

export function BarChart({ data, height = 180, format = (v: number) => String(v), color = "var(--color-accent)", label }: { data: { label: string; value: number; sub?: string }[]; height?: number; format?: (v: number) => string; color?: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 560, H = height, padL = 44, padB = 22, padT = 8;
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.1;
  const ticks = [0, max / 3, (2 * max) / 3, max].map((t) => Math.round(t));
  const bw = (W - padL) / data.length;
  const y = (v: number) => H - padB - (v / max) * (H - padB - padT);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="var(--color-line-2)" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="9.5" fill="var(--color-ink-3)">{format(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const w = Math.max(4, Math.min(48, bw - 6));
          const x = padL + i * bw + (bw - w) / 2;
          const top = y(d.value);
          const r = Math.min(4, w / 2, H - padB - top);
          return (
            <g key={d.label + i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={padL + i * bw} y={0} width={bw} height={H - padB} fill="transparent" />
              {d.value > 0 && <path d={`M${x} ${H - padB} V${top + r} q0 -${r} ${r} -${r} h${w - 2 * r} q${r} 0 ${r} ${r} V${H - padB} Z`} fill={color} opacity={hover === null || hover === i ? 1 : 0.4} style={{ transition: "opacity .15s" }} />}
              {(data.length <= 8 || i % Math.ceil(data.length / 8) === 0) && <text x={padL + i * bw + bw / 2} y={H - 6} textAnchor="middle" fontSize="9.5" fill="var(--color-ink-3)">{d.label}</text>}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-[11px] whitespace-nowrap text-white shadow-lg" style={{ left: `${((padL + hover * bw + bw / 2) / W) * 100}%`, top: `${(y(data[hover].value) / H) * 100}%`, marginTop: -6 }}>
          <div className="text-white/60">{data[hover].label}</div>
          <div className="font-semibold">{format(data[hover].value)}</div>
          {data[hover].sub && <div className="text-white/60">{data[hover].sub}</div>}
        </div>
      )}
    </div>
  );
}

/** Horizontal bars with direct labels: for rankings. */
export function HBar({ rows, format = (v: number) => String(v), color = "var(--color-ink)" }: { rows: { label: string; value: number; sub?: string }[]; format?: (v: number) => string; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="group" title={`${r.label}: ${format(r.value)}${r.sub ? " · " + r.sub : ""}`}>
          <div className="flex justify-between text-[12px]"><span className="truncate">{r.label}</span><span className="ml-2 shrink-0 font-semibold tabular-nums">{format(r.value)}</span></div>
          <div className="mt-1 h-2 rounded-full bg-bg-2"><div className="h-full rounded-full transition-all group-hover:opacity-80" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
          {r.sub && <p className="mt-0.5 text-[10.5px] text-ink-3">{r.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

export function Sparkline({ data, w = 84, h = 28 }: { data: number[]; w?: number; h?: number }) {
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return (
    <svg width={w} height={h} aria-hidden className="overflow-visible">
      <path d={d + ` L${w} ${h} L0 ${h} Z`} fill="var(--color-accent)" opacity="0.08" />
      <path d={d} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r="3" fill="var(--color-accent)" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

/* ---------------- overlays ---------------- */

export function Drawer({ open, onClose, title, sub, children, width = 560, footer }: { open: boolean; onClose: () => void; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; width?: number; footer?: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <button aria-label="Close" className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex h-full w-full animate-rise flex-col bg-bg shadow-2xl" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0"><h2 className="font-display text-[19px] font-semibold tracking-[-0.02em]">{title}</h2>{sub && <div className="mt-0.5 text-[12px] text-ink-3">{sub}</div>}</div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-bg-2" aria-label="Close"><X size={16} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t border-line bg-surface px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, width = 560 }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true">
      <button aria-label="Close" className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full animate-rise flex-col overflow-hidden rounded-2xl bg-bg shadow-2xl" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between border-b border-line bg-surface px-5 py-3.5">
          <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em]">{title}</h2>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-bg-2" aria-label="Close"><X size={16} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-surface px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- toasts ---------------- */

type ToastT = { id: number; text: string; tone: Tone };
let toasts: ToastT[] = [];
const tl = new Set<() => void>();
let tid = 0;
export function toast(text: string, tone: Tone = "ink") {
  const t = { id: ++tid, text, tone };
  toasts = [...toasts, t];
  tl.forEach((l) => l());
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    tl.forEach((l) => l());
  }, 3200);
}
const EMPTY: ToastT[] = [];
export function Toaster() {
  const list = useSyncExternalStore(
    (l) => { tl.add(l); return () => tl.delete(l); },
    () => toasts,
    () => EMPTY,
  );
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={cx("animate-rise rounded-full px-4 py-2 text-[13px] font-semibold shadow-lg", t.tone === "ink" ? "bg-ink text-white" : toneCls[t.tone])}>{t.text}</div>
      ))}
    </div>
  );
}
