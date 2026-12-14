export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");

export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  primary: "bg-ink text-white hover:bg-[#2b271f] shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_8px_20px_-8px_rgb(22_20_15/0.5)]",
  accent: "bg-accent text-white hover:bg-accent-ink shadow-[0_1px_0_rgb(255_255_255/0.25)_inset,0_10px_24px_-10px_rgb(255_90_31/0.7)]",
  ghost: "border border-line bg-surface/60 text-ink hover:bg-surface hover:border-ink/20",
  lg: "h-12 px-6 text-[15px]",
  md: "h-10 px-4 text-[14px]",
};
