import { cx } from "./styles";
export { btn, cx } from "./styles";

export function SectionHead({ title, lede, center, dark }: { title: React.ReactNode; lede?: React.ReactNode; center?: boolean; dark?: boolean }) {
  return (
    <div className={cx("mb-12 max-w-3xl", center && "mx-auto text-center")}>
      <h2 className="font-display text-[clamp(34px,4.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">{title}</h2>
      {lede && <p className={cx("mt-5 text-[18px] leading-relaxed text-pretty", dark ? "text-white/70" : "text-ink-2", center && "mx-auto max-w-2xl")}>{lede}</p>}
    </div>
  );
}
