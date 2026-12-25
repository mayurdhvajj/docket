import type { Metadata } from "next";
import { Suspense } from "react";
import { StartDemo } from "@/components/app/StartDemo";
import { SectionPage } from "@/components/landing/SectionPage";
import { wrap, cx } from "@/components/landing/styles";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Live demo · Docket", description: "Message a sample shop like a customer, and see how Docket handles the order. No login needed." };

async function Start() {
  return <StartDemo going={!!(await currentUser())?.demo} />;
}

export default function Page() {
  return (
    <SectionPage cta={false}>
      <section className={cx(wrap, "grid gap-x-16 gap-y-12 pb-24 pt-10 lg:grid-cols-[1.1fr_1fr]")}>
        <div>
          <h1 className="font-display text-[clamp(34px,5vw,56px)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">Place an order and see what Docket does.</h1>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-2">We&apos;ll set up a sample print shop for you. Message it like a customer, by typing or by voice, and see how Docket handles the order.</p>
          <Suspense fallback={<StartDemo going={false} />}><Start /></Suspense>
          <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-3">No login. Your messages are read by Sarvam AI, so please don&apos;t use real personal details. Nothing is sent to WhatsApp. Your shop closes after 24 hours.</p>
        </div>
        <div>
          <h2 className="font-display text-[22px] font-medium tracking-[-0.02em]">Things to try</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line text-[16px] leading-relaxed text-ink-2">
            {[
              "Leave out the date or address, and see what Docket asks.",
              "Ask for a discount. It won't go below the shop's minimum profit.",
              "Say “payment done”. Docket will ask the owner to check first.",
              "Switch to Copilot, and every reply waits for the owner's tap.",
              "Open Ask and type “Which payments are pending?”",
            ].map((t) => <li key={t} className="py-3">{t}</li>)}
          </ul>
        </div>
      </section>
    </SectionPage>
  );
}
