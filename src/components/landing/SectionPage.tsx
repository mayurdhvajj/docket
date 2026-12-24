import type { ReactNode } from "react";
import { Nav } from "./Nav";
import { FinalCta, Footer } from "./Sections";

/** A homepage section on its own page (/product, /pricing, …): menu, the section, the waitlist, footer. */
export function SectionPage({ children, cta = true }: { children?: ReactNode; cta?: boolean }) {
  return (
    <>
      <Nav />
      <main className="pt-6 sm:pt-10">
        {children}
        {cta && <FinalCta page={!children} />}
      </main>
      <Footer />
    </>
  );
}
