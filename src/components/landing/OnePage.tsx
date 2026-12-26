import type { HOME_SECTIONS } from "@/lib/tr";
import { Channels } from "./Channels";
import { Hero } from "./Hero";
import { Languages } from "./Languages";
import { Nav } from "./Nav";
import { QuoteEngine } from "./QuoteEngine";
import { RealChats } from "./RealChats";
import { Faq, Features, FinalCta, FirstShop, Footer, HowItWorks, Modes, Pricing, Problem } from "./Sections";
import { Showcase } from "./Showcase";
import { StartAt } from "./SiteLink";

/** The homepage. /pricing, /faq and the others in HOME_SECTIONS are this same page, opened at that section. */
export function OnePage({ at }: { at?: (typeof HOME_SECTIONS)[number] }) {
  return (
    <>
      <Nav />
      <main id="home" tabIndex={-1} className="scroll-mt-20 outline-none">
        <Hero />
        <Showcase />
        <RealChats />
        <FirstShop />
        <Problem />
        <HowItWorks />
        <Modes />
        <Channels />
        <Features />
        <Languages />
        <QuoteEngine />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      {at && <StartAt section={at} />}
    </>
  );
}
