import { Channels } from "./Channels";
import { Hero } from "./Hero";
import { Languages } from "./Languages";
import { LookPage } from "./LookPage";
import { Nav } from "./Nav";
import { QuoteEngine } from "./QuoteEngine";
import { RealChats } from "./RealChats";
import { Faq, Features, FinalCta, FirstShop, Footer, HowItWorks, Modes, Pricing, Problem } from "./Sections";
import { Showcase } from "./Showcase";
import { StartAt } from "./SiteLink";

/** The homepage's classic look, at /classic. The main one is Lively. */
export function OnePage() {
  return (
    <LookPage><div className="look-classic bg-bg">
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
      <StartAt />
    </div></LookPage>
  );
}
