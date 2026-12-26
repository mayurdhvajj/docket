export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export const wrap = "mx-auto max-w-[1160px] px-5 sm:px-8";
export const section = "scroll-mt-16 outline-none py-20 sm:py-28";

export const btn = {
  base: "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[transform,background-color,border-color] duration-150 active:scale-[0.97]",
  primary: "bg-ink text-white hover:bg-[#33322e]",
  ghost: "border border-line bg-surface text-ink hover:border-ink/30",
  lg: "h-12 px-6 text-[16px]",
  md: "h-11 px-5 text-[15px]",
};
