"use client";

import { useTr } from "@/components/app/Frame";
import { cx } from "./styles";

/** Marks something Docket can't do yet. */
export function Soon({ dark }: { dark?: boolean }) {
  const tr = useTr();
  return <span className={cx("ml-1.5 inline-block whitespace-nowrap rounded-full border px-2 text-[12px] font-normal leading-5 tracking-normal", dark ? "border-white/30 text-white/80" : "border-line text-ink-3")}>{tr("Coming soon")}</span>;
}

/** Section heading. */
export function SectionHead({ title, lede, center }: { title: string; lede?: React.ReactNode; center?: boolean }) {
  return (
    <div className={cx("mb-10 sm:mb-14", center ? "mx-auto max-w-2xl text-center" : "flex flex-col gap-6 md:flex-row md:items-end md:justify-between")}>
      <div className={center ? "" : "max-w-2xl"}>
        <h2 className="font-display font-medium leading-[1.08] tracking-[-0.03em] text-balance text-[clamp(30px,3.8vw,44px)]">{title}</h2>
        {lede && <p className="mt-4 text-[17px] leading-relaxed text-ink-2 text-pretty sm:text-[18px]">{lede}</p>}
      </div>
    </div>
  );
}
