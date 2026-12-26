import type { Metadata } from "next";
import { Suspense } from "react";
import { OwnShop } from "@/components/app/OwnShop";
import { StartDemo } from "@/components/app/StartDemo";
import { SectionPage } from "@/components/landing/SectionPage";
import { wrap, cx } from "@/components/landing/styles";
import { GUIDE } from "@/lib/guide";
import { shareImage } from "@/lib/share";
import { currentUser } from "@/server/auth";
import { siteTr } from "@/server/site";

const about = { title: "Live demo · Docket", description: "Message a sample shop like a customer, and see how Docket handles the order. No login needed." };
export const metadata: Metadata = { ...about, openGraph: { ...shareImage("demo"), ...about } };

const note = () => <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-3">{siteTr()("No login. Your messages are read by Sarvam AI, so please don't use real personal details. Nothing is sent to WhatsApp. Your shop closes after 24 hours.")}</p>;

async function Start() {
  const going = !!(await currentUser())?.demo;
  return <><StartDemo going={going} />{note()}<OwnShop going={going} /></>;
}

export default function Page() {
  const tr = siteTr();
  return (
    <SectionPage>
      <section className={cx(wrap, "grid gap-x-16 gap-y-12 pb-24 pt-10 lg:grid-cols-[1.1fr_1fr]")}>
        <div>
          <h1 className="font-display text-[clamp(34px,5vw,56px)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">{tr("Place an order and see what Docket does.")}</h1>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-2">{tr("Replies, prices and payment checks are easy to put off when you run a shop. Here, you're the customer. Message a sample print shop, by typing or by voice, and watch Docket do that work.")}</p>
          <Suspense fallback={<><StartDemo going={false} />{note()}</>}><Start /></Suspense>
        </div>
        <div>
          <h2 className="font-display text-[22px] font-medium tracking-[-0.02em]">{tr("One order, then two things for the owner")}</h2>
          <ol className="mt-3 divide-y divide-line border-y border-line text-[16px] leading-relaxed">
            {GUIDE.map((g) => <li key={g.do} className="py-3"><p className="font-medium">{tr(g.do)}</p><p className="text-ink-2">{tr(g.see)}</p></li>)}
          </ol>
          <h2 className="mt-10 font-display text-[22px] font-medium tracking-[-0.02em]">{tr("Then try")}</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line text-[16px] leading-relaxed text-ink-2">
            {[
              tr("Ask “Do you gift wrap?” Docket doesn't know, so answer as the owner. Then ask again."),
              tr("Send a voice note. You get a voice note back."),
              tr("Switch to Copilot, and every reply waits for the owner's tap."),
              tr("Open Ask and type “Which payments are pending?”"),
            ].map((t) => <li key={t} className="py-3">{t}</li>)}
          </ul>
        </div>
      </section>
    </SectionPage>
  );
}
