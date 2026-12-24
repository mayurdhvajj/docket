import type { Metadata } from "next";
import { Suspense } from "react";
import { StartDemo } from "@/components/app/StartDemo";
import { SectionPage } from "@/components/landing/SectionPage";
import { wrap, cx } from "@/components/landing/styles";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Live demo · Docket", description: "Message a sample shop as a customer and watch Docket read, price and confirm the order. No login needed." };

async function Start() {
  return <StartDemo going={!!(await currentUser())?.demo} />;
}

export default function Page() {
  return (
    <SectionPage cta={false}>
      <section className={cx(wrap, "grid gap-x-16 gap-y-12 pb-24 pt-10 lg:grid-cols-[1.1fr_1fr]")}>
        <div>
          <h1 className="font-display text-[clamp(34px,5vw,56px)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">Order something. Docket will handle it.</h1>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-2">You get a sample print shop of your own. Write to it like a customer, in any Indian language or by voice, and watch the order fill in, the price go out and the job get planned.</p>
          <Suspense fallback={<StartDemo going={false} />}><Start /></Suspense>
          <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-3">No login. Your messages are read by Sarvam AI, so please don&apos;t use real personal details. Nothing is sent to WhatsApp. Your shop closes after 24 hours.</p>
        </div>
        <div>
          <h2 className="font-display text-[22px] font-medium tracking-[-0.02em]">Things to try</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line text-[16px] leading-relaxed text-ink-2">
            {[
              "Leave out the date or address, and see what Docket asks.",
              "Ask for a discount. It gives one only while the margin allows.",
              "Say “payment done”. It won't believe you, and calls the owner.",
              "Switch to Copilot, and every reply waits for the owner's tap.",
              "Open Ask and type “Which payments are pending?”",
            ].map((t) => <li key={t} className="py-3">{t}</li>)}
          </ul>
        </div>
      </section>
    </SectionPage>
  );
}
