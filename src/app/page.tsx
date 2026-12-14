import { Hero } from "@/components/landing/Hero";
import { Languages, Modes, QuoteEngine } from "@/components/landing/Interactive";
import { Nav } from "@/components/landing/Nav";
import { ChannelStrip, Faq, Features, FinalCta, Footer, Founder, HowItWorks, Pricing, Problem } from "@/components/landing/Sections";
import { Showcase } from "@/components/landing/Showcase";
import { RealChats } from "@/components/landing/RealChats";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <ChannelStrip />
        <Showcase />
        <RealChats />
        <Problem />
        <HowItWorks />
        <QuoteEngine />
        <Languages />
        <Modes />
        <Features />
        <Founder />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
