import { cx } from "@/components/landing/styles";
import { initials } from "@/lib/format";

export const panel = "rounded-2xl border border-line bg-surface";
/** Buttons inside the app: squarer and smaller than the website's. */
export const act = {
  base: "inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-[14px] font-semibold transition-colors disabled:opacity-50",
  dark: "bg-ink text-white hover:bg-[#33322e]",
  line: "border border-line bg-surface hover:border-ink/30 hover:bg-bg",
  accent: "bg-accent text-white hover:bg-[#ee4c12]",
};

const tones = { ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", neutral: "bg-bg-2 text-ink-2" };
export type Tone = keyof typeof tones;
export const Tag = ({ tone, children }: { tone: Tone; children: React.ReactNode }) => <span className={cx("inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium leading-5", tones[tone])}>{children}</span>;

export const Avatar = ({ name, size = 38 }: { name: string; size?: number }) => (
  <span aria-hidden style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full bg-bg-2 text-[13px] font-bold text-ink-2">{initials(name.replace(/[^\p{L}\p{N}\s]/gu, "")) || "?"}</span>
);

export const Bar = ({ pct, tone = "ink" }: { pct: number; tone?: "ink" | "ok" | "warn" }) => (
  <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-line-2"><span className={cx("block h-full rounded-full", { ink: "bg-ink", ok: "bg-ok", warn: "bg-warn" }[tone])} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></span>
);

/** The last seven days at a glance. */
export function Spark({ data }: { data: number[] }) {
  const w = 84, h = 28, max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, max === min ? h - 3 : h - 3 - ((v - min) / (max - min)) * (h - 6)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" "), [x, y] = pts[pts.length - 1];
  return (
    <svg width={w} height={h} aria-hidden className="shrink-0 overflow-visible max-sm:hidden">
      <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="var(--color-accent)" opacity="0.08" />
      <path d={d} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x} cy={y} r="3" fill="var(--color-accent)" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
