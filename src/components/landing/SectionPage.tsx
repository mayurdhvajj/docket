import type { ReactNode } from "react";
import { Nav } from "./Nav";
import { Footer } from "./Sections";

/** A page of its own that looks like the homepage: menu, content, footer. */
export function SectionPage({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav />
      <main className="pt-6 sm:pt-10">
        {children}
      </main>
      <Footer />
    </>
  );
}
