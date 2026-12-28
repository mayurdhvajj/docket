import type { Metadata } from "next";
import { Suspense } from "react";
import { OwnShop } from "@/components/app/OwnShop";
import { StartDemo } from "@/components/app/StartDemo";
import { LivelyRoot, type Slip } from "@/components/landing/LivelyRoot";
import { SlipSkeleton } from "@/components/landing/LookSkeleton";
import { Nav } from "@/components/landing/Nav";
import { Footer } from "@/components/landing/Sections";
import { cx, wrap } from "@/components/landing/styles";
import { GUIDE } from "@/lib/guide";
import { shareImage } from "@/lib/share";
import { currentUser } from "@/server/auth";
import { siteTr } from "@/server/site";
import "@/lib/living/living.css";
import "@/components/landing/look.css";
import "@/components/landing/lively.css";

const about = { title: "Live demo · Docket", description: "Message a sample shop like a customer, and see how Docket handles the order. No login needed." };
export const metadata: Metadata = { ...about, openGraph: { ...shareImage("demo"), ...about } };

const note = () => <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-3">{siteTr()("No login. Your messages are read by Sarvam AI, so please don't use real personal details. Nothing is sent to WhatsApp. Your shop closes after 24 hours.")}</p>;

const isGoing = async () => !!(await currentUser())?.demo;
async function Start() { return <><StartDemo going={await isGoing()} />{note()}</>; }
async function Own() { return <OwnShop going={await isGoing()} />; }

/** The way into the demo, in the lively look. The demo itself opens on its own page, in the real dashboard. */
export default function Page() {
  const tr = siteTr();
  const slips: Record<string, Slip> = { order: { title: "docket", no: "1042", rows: [[tr("Product"), tr("Printed mugs")], [tr("Quantity"), "20"], [tr("Print"), tr("A name on each")], [tr("Deliver to"), tr("Rajkot")], [tr("Price"), "₹4,800"]] } };
  return (
    <LivelyRoot slips={slips}>
      <noscript><style>{".slip-bone{display:none}"}</style></noscript>
      <Nav />
      <main className={cx(tr.lang !== "en" && "lively-long")}>
        <section data-sky="#ffd94f" className="l-toy l-demo -mt-16">
          <i data-slip="order" data-rows="5" data-tilt="3" className="l-slip" />
          <SlipSkeleton />
          <div className={cx(wrap, "l-side")}>
            <div className="l-words">
              <h1 className="l-big">{tr("Place an order and see what Docket does.")}</h1>
              <p className="l-text">{tr("Replies, prices and payment checks are easy to put off when you run a shop. Here, you're the customer. Message a sample print shop, by typing or by voice, and watch Docket do that work.")}</p>
              <Suspense fallback={<><StartDemo going={false} />{note()}</>}><Start /></Suspense>
            </div>
          </div>
        </section>

        <section data-sky="#dda871" className="l-own">
          <div className={wrap}><div className="l-paper contents"><Suspense fallback={<section aria-hidden className="h-[330px] animate-bone bg-surface" />}><Own /></Suspense></div></div>
        </section>

        <section data-sky="#0b3b33" className="l-guide">
          <div className={wrap}>
            <h2 className="l-big">{tr("One order, then two things for the owner")}</h2>
            <ol>{GUIDE.map((g) => <li key={g.do}><p>{tr(g.do)}</p><p>{tr(g.see)}</p></li>)}</ol>
          </div>
        </section>

        <section data-sky="#ffbccb" className="l-then">
          <div className={wrap}>
            <h2 className="l-big">{tr("Then try")}</h2>
            <ul>
              {[
                tr("Ask “Do you gift wrap?” Docket doesn't know, so answer as the owner. Then ask again."),
                tr("Send a voice note. You get a voice note back."),
                tr("Switch to Copilot, and every reply waits for the owner's tap."),
                tr("Open Ask and type “Which payments are pending?”"),
              ].map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
      <div data-paper="" />
    </LivelyRoot>
  );
}
