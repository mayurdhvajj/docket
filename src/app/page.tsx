import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { QuoteEngine } from "@/components/landing/QuoteEngine";
import { RealChats } from "@/components/landing/RealChats";
import { Faq, FinalCta, Footer, Founder, HowItWorks, Pricing, Problem } from "@/components/landing/Sections";
import { Showcase } from "@/components/landing/Showcase";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Showcase />
        <RealChats />
        <Problem />
        <HowItWorks />
        <QuoteEngine />
        <Pricing />
        <Founder />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
