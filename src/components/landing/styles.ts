export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[transform,background-color,border-color] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  primary: "bg-ink text-white hover:bg-[#2b271f]",
  accent: "bg-accent text-white hover:bg-accent-ink",
  ghost: "border border-line bg-surface/60 text-ink hover:bg-surface hover:border-ink/20",
  lg: "h-12 px-6 text-[15px]",
  md: "h-11 px-4 text-[14px]",
};
