import type { CSSProperties } from "react";
import { cx, btn, wrap } from "./styles";
import { FirstLoad } from "./FirstLoad";
import { Haggle } from "./Haggle";
import { LivelyRoot, type Slip } from "./LivelyRoot";
import { SlipSkeleton } from "./LookSkeleton";
import { LookPage } from "./LookPage";
import { LookSwitch } from "./LookSwitch";
import { Nav } from "./Nav";
import { Asked, Pads, Pile, Tags } from "./LivelyParts";
import { Footer } from "./Sections";
import { SiteLink, StartAt } from "./SiteLink";
import { Waitlist } from "./Waitlist";
import { planTasks } from "@/lib/desk";
import { rich } from "@/lib/rich";
import { when, type HOME_SECTIONS } from "@/lib/tr";
import { siteTr } from "@/server/site";
import "@/lib/living/living.css";
import "./look.css";
import "./lively.css";

/* The homepage. /pricing, /faq and the others in HOME_SECTIONS are this same page, opened at that section. One order slip travels down the page: the loose messages become its lines, and it ends up on a packed box.
   The story, the words and where each claim comes from are in docs/lively.md. The movement is in lib/living. */

const DUE = "2027-01-10", MADE = "2026-12-28"; // the sample order: 20 mugs by 10 January

export function Lively({ at }: { at?: (typeof HOME_SECTIONS)[number] }) {
  const tr = siteTr(), date = (d: string) => when(new Date(`${d}T00:00:00Z`), tr.lang, { day: "numeric", month: "long", timeZone: "UTC" });
  const order: Slip["rows"] = [[tr("Product"), tr("Printed mugs")], [tr("Quantity"), "20"], [tr("Print"), tr("A name on each")], [tr("Deliver by"), date(DUE)], [tr("Deliver to"), tr("Rajkot"), "", true], [tr("Price"), "₹4,800"]];
  const slips: Record<string, Slip> = {
    order: { title: "docket", no: "1042", rows: order },
    price: { title: "docket", no: "1042", rows: [[tr("Your cost"), "₹3,300"], [tr("Your minimum profit"), "25%"], [tr("Your profit"), "31.3%"], [tr("Price"), "₹4,800"]] },
    todo: { title: tr("To-do list"), paper: "yellow", rows: planTasks(DUE, MADE, 4).map((t) => [date(t.due), tr(t.title)]) },
    paid: { title: "docket", no: "1042", paper: "pink", rows: [order[0], order[1], [tr("Price"), "₹4,800"], [tr("Customer says"), tr("Payment done")]], stamp: tr("You check first"), stampAt: 0.36 },
    pending: { title: tr("Pending payments"), rows: [["1042", "₹4,800"], ["1038", "₹2,250"], ["1031", "₹900"]] },
    packed: { title: "docket", no: "1042", rows: order, stamp: tr("Packed"), stampAt: 0.56 },
  };
  const en = tr.lang === "en", cta = <SiteLink href="/demo" className={cx(btn.base, btn.primary, "lively-btn h-14 px-7 text-[18px]")}>{tr("Try the live demo")}</SiteLink>;

  return (
    <LookPage><LivelyRoot slips={slips}>
      <FirstLoad />
      <noscript><style>{".l-first{display:none!important}.lively [data-track]{height:auto!important}.lively [data-pin]{position:static!important;height:auto!important;padding-block:6rem}.slip-bone{display:none}.lively [data-beat]{position:static!important;opacity:1!important;visibility:visible!important;transform:none!important;filter:none!important}"}</style></noscript>
      <Nav />
      <main id="home" tabIndex={-1} className={cx("outline-none", !en && "lively-long")}>
        {/* 1. The good part first */}
        <section data-track data-sky="#ffd94f" className="l-hero">
          <div data-pin>
            <div className={cx(wrap, "l-hero-in")}>
              <LookSwitch now="lively" />
              {/* The same words as the classic hero */}
              <div className="l-hero-words">
                <h1 className="l-huge"><span className="block">{tr("Selling in DMs?")}</span>{" "}<span className="block text-accent-ink">{tr("Try Docket.")}</span></h1>
                <p className="l-lede">{rich(tr("It takes the order, sends the price, tracks the payment and remembers the date. <b>You just pack.</b>"), { b: (t) => <b className="inline-block font-semibold">{t}</b> })}</p>
                <p className="mt-3 text-[16px] text-ink-2 max-[900px]:hidden">{tr("AI-first order management. You decide how much it does alone.")}</p>
                <div className="l-hero-go">{cta}<SiteLink href="/waitlist" className={cx(btn.base, "lively-btn h-14 border border-ink/30 px-7 text-[18px] hover:border-ink")}>{tr("Join the pilot")}</SiteLink></div>
                <p className="mt-3 text-[16px] max-[900px]:hidden"><SiteLink href="/demo#own" className="inline-block py-2 font-medium underline underline-offset-4">{tr("Or try it with a photo of your own price list")}</SiteLink></p>
              </div>
            </div>
            <i data-slip="order" data-rows="6" data-tilt="3" className="l-slip" />
            <SlipSkeleton />
          </div>
        </section>

        {/* 2 to 4. The chat, then too much of it, then one word */}
        <section data-track data-sky="0 #0b3b33, .3 #0b3b33, .44 #6b1d1c, .6 #ff6a33, .655 #ff6a33, .665 #fffdf6, 1 #fffdf6" data-sky-join="cut" className="l-chat">
          <div data-pin>
            <div data-beat="0 .28" data-fade className="l-fill">
              <p className="l-bubble">bhaiya 20 mug chahiye</p>
              <h2 className="l-big">{tr("It starts with one message.")}</h2>
            </div>
            <div data-beat=".28 .66" className="l-fill">
              <i data-form="swarm" className="l-all" />
              <div data-keep className="l-pieces">
                <h2 className="l-big">{tr("Then it comes in pieces.")}</h2>
                <p data-act="light" data-dim=".25" data-range=".1 .75">{tr("The date comes three messages later. The address is in a voice note. The price is in your head.")}</p>
              </div>
            </div>
            <div data-beat=".66 1" className="l-fill">
              <i data-form="none" className="l-all" />
              <h2 className="l-shout" style={{ "--letters": Math.max(...tr("Docket's got it.").split(" ").map((w) => [...w].length)) } as CSSProperties}><span data-act="slam" data-by=".42">{tr("Docket's got it.")}</span></h2>
            </div>
          </div>
        </section>

        {/* 5. The messages become the slip */}
        <section id="product" tabIndex={-1} data-track data-sky="0 #fffdf6, .1 #ffbccb, 1 #ffbccb" className="l-file">
          <div data-pin>
            <i data-form="file" data-of="track" data-count="30" data-stiffness="70" data-damping="1" className="l-all" />
            <i data-slip="order" data-rows="scroll" data-at="0.13,0.16,0.29,0.41,0.81,0.92" data-tilt="-2" className="l-slip" />
            <div className={cx(wrap, "l-side")}>
              <div data-beat="0 .53" data-fade data-keep className="l-words">
                <h2 className="l-big">{tr("Every message, on one slip.")}</h2>
                <p className="l-text">{tr("Docket reads the chat, listens to the voice notes and fills in the order. It works in 11 languages.")}</p>
              </div>
              <div data-beat=".53 1" data-fade data-keep className="l-words">
                <h2 className="l-big">{tr("Something missing? It asks.")}</h2>
                <p className="l-text">{tr("There's no address yet. Docket asks for it, and the answer goes on the same slip.")}</p>
                <p className="l-out">{tr("Where should we send it?")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. The way an order goes */}
        <Pile />

        {/* 7. Theirs to try */}
        <section id="try" tabIndex={-1} data-sky="#ffbccb" className="l-toy">
          <i data-slip="price" data-rows="4" data-tilt="2" className="l-slip" />
          <div className={cx(wrap, "l-side")}>
            <div className="l-words">
              <h2 className="l-big">{tr("Go on, ask for a discount.")}</h2>
              <p className="l-text">{tr("You're the customer now. The price can drop, but never below the shop's minimum profit.")}</p>
              <Haggle />
            </div>
          </div>
        </section>

        {/* 8. The rest of the order */}
        <section data-track data-sky="0 #ffbccb, .07 #232a78, .7 #232a78, 1 #171b52" className="l-day">
          <div data-pin>
            <div className={cx(wrap, "l-side")}>
              {([
                ["0 .35", "todo", 4, tr("Yes, go ahead"), tr("The customer says yes."), tr("You get a to-do list, counted back from the delivery date.")],
                [".35 .675", "paid", 5, tr("Payment done 👍"), tr("“Payment done.” It asks you first."), tr("Docket doesn't take anyone's word for it. You check your account, and only you can mark an order as paid.")],
                [".675 1", "pending", 3, "", tr("Hands full? Ask out loud."), tr("“Which payments are pending?” Docket answers from your own orders, in your language.")],
              ] as const).map(([beat, slip, , says, title, text]) => (
                <div key={slip} data-beat={beat} data-fade className="l-words">
                  {says && <p className="l-in">{says}</p>}
                  <h2 className="l-big">{title}</h2>
                  <p className="l-text">{text}</p>
                </div>
              ))}
            </div>
            {([["0 .35", "todo", 4], [".35 .675", "paid", 5], [".675 1", "pending", 3]] as const).map(([beat, slip, rows], i) => <div key={slip} data-beat={beat} className="l-all"><i data-slip={slip} data-rows={rows} data-tilt={i % 2 ? 2 : -2} className="l-slip" /></div>)}
          </div>
        </section>

        {/* 9. Everything it does */}
        <Pads />

        {/* 10. Who is behind it */}
        <section data-sky="#dda871" className="l-why">
          <div className={wrap}>
            <h2 className="l-big">{tr("We pack boxes too.")}</h2>
            <p data-act="light" data-dim=".3" className="l-read">{tr("Tadaa makes gift boxes, mystery boxes and photo magazines to order, and ships them across India. No two orders are the same, so every one starts as a chat. That's why we use Docket for it.")}</p>
            <a href="https://tadaa.co.in" target="_blank" rel="noopener" className="mt-6 inline-block py-2 text-[18px] font-medium underline underline-offset-4">{tr("Visit tadaa.co.in")}</a>
          </div>
        </section>

        {/* 11. Prices and questions */}
        <Tags />
        <Asked />

        {/* 12. The slip again, on a finished box */}
        <section id="waitlist" tabIndex={-1} data-sky="#ffd94f" className="l-end">
          <div className={cx(wrap, "l-end-in")}>
            <div className="l-box" aria-hidden="true"><b className="l-lid" /><b className="l-front" /><i data-slip="packed" data-rows="7" data-flat="1" data-tilt="-4" /></div>
            <div>
              <h2 className="l-huge">{tr("Packed.")}</h2>
              <p className="l-lede">{tr("We're starting with a small group of shops that take custom orders on chat. Leave your details and we'll get in touch.")}</p>
              <Waitlist source="lively" />
              <p className="mt-6 text-center text-[16px]"><SiteLink href="/demo" className="inline-block py-2 font-medium underline underline-offset-4">{tr("Try the live demo")}</SiteLink></p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <div data-cards='{"count":44,"phoneCount":30,"size":250,"phoneSize":170,"ratio":0.36,"radius":0.36,"shadow":0.16,"gloss":0,"cell":[512,184]}' />
      <div data-paper="" />
      {at && <StartAt section={at} />}
    </LivelyRoot></LookPage>
  );
}
