import { Nav } from "@/components/landing/Nav";
import { Footer } from "@/components/landing/Sections";

/** Frame for website sub-pages: nav, a heading block, content, footer. */
export function PageShell({ eyebrow, title, lede, children, narrow = true }: { eyebrow?: string; title: React.ReactNode; lede?: React.ReactNode; children: React.ReactNode; narrow?: boolean }) {
  return (
    <>
      <Nav />
      <main className={narrow ? "mx-auto max-w-[780px] px-5 pb-24 pt-14 sm:px-6" : "mx-auto max-w-[1200px] px-5 pb-24 pt-14 sm:px-6"}>
        {eyebrow && <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.14em] text-accent">{eyebrow}</p>}
        <h1 className="mt-3 font-display text-[clamp(34px,4.4vw,52px)] font-semibold leading-[1.04] tracking-[-0.04em] text-balance">{title}</h1>
        {lede && <div className="mt-4 text-[17px] leading-relaxed text-ink-2">{lede}</div>}
        <div className="mt-10">{children}</div>
      </main>
      <Footer />
    </>
  );
}

/** Readable long-form text (legal pages). */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5 text-[15.5px] leading-[1.75] text-ink-2 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:decoration-accent [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:font-display [&_h2]:text-[24px] [&_h2]:font-semibold [&_h2]:tracking-[-0.02em] [&_h2]:text-ink [&_h3]:mt-6 [&_h3]:text-[16.5px] [&_h3]:font-semibold [&_h3]:text-ink [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
      {children}
    </div>
  );
}
