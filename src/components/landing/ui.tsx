"use client";

import { useTr } from "@/components/app/Frame";
import { SiteLink } from "./SiteLink";
import { btn, cx } from "./styles";

/** Marks something Docket can't do yet. */
export function Soon({ dark }: { dark?: boolean }) {
  const tr = useTr();
  return <span className={cx("ml-1.5 inline-block whitespace-nowrap rounded-full border px-2 text-[12px] font-normal leading-5 tracking-normal", dark ? "border-white/30 text-white/80" : "border-line text-ink-3")}>{tr("Coming soon")}</span>;
}

/**
 * Section heading. `page` makes it the page's h1, for sections that have a page of their own.
 * `more` links from the homepage to that page.
 */
export function SectionHead({ title, lede, center, page, more }: { title: string; lede?: React.ReactNode; center?: boolean; page?: boolean; more?: [href: string, label: string] }) {
  const H = page ? "h1" : "h2";
  return (
    <div className={cx("mb-10 sm:mb-14", center ? "mx-auto max-w-2xl text-center" : "flex flex-col gap-6 md:flex-row md:items-end md:justify-between")}>
      <div className={center ? "" : "max-w-2xl"}>
        <H className={cx("font-display font-medium leading-[1.08] tracking-[-0.03em] text-balance", page ? "text-[clamp(34px,5vw,56px)]" : "text-[clamp(30px,3.8vw,44px)]")}>{title}</H>
        {lede && <p className="mt-4 text-[17px] leading-relaxed text-ink-2 text-pretty sm:text-[18px]">{lede}</p>}
      </div>
      {more && !page && <SiteLink href={more[0]} className={cx(btn.base, btn.ghost, btn.md, "shrink-0 self-start md:self-auto")}>{more[1]}</SiteLink>}
    </div>
  );
}
