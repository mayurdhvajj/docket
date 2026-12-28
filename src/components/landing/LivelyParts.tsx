import type { CSSProperties } from "react";
import { rich } from "@/lib/rich";
import { siteTr } from "@/server/site";
import { featureGroups, orderSteps, plans, questions } from "./Sections";
import { SiteLink } from "./SiteLink";
import { SlipPads } from "./SlipPads";
import { btn, cx, wrap } from "./styles";
import { Soon } from "./ui";

/* The menu's sections in the lively look. Their words are the classic page's own, from Sections.tsx. */

/** How it works: four sheets that pile up as you scroll. */
export function Pile() {
  const tr = siteTr();
  return (
    <section id="how-it-works" tabIndex={-1} data-sky="#fffdf6" className="l-how">
      <div className={wrap}>
        <h2 className="l-big">{tr("How an order moves through Docket.")}</h2>
        <ol>
          {orderSteps(tr).map((s, i) => (
            <li key={s.t} className="l-paper" style={{ "--i": i, "--paper": ["#ffd94f", "#ffbccb", "#b9c8ff", "#dda871"][i], "--tilt": `${[-1.2, 0.9, -0.6, 1][i]}deg` } as CSSProperties}>
              <div><h3 className="l-huge">{s.t}</h3><p className="l-lede">{s.d}</p></div>
              <ul>{s.eg.map((e) => <li key={e}>{e}</li>)}</ul>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-[15px] text-ink-2">{tr("Example: one order for 28 cricket team T-shirts, from chat to delivery.")}</p>
      </div>
    </section>
  );
}

/** Features: pads of slips to tear. */
export function Pads() {
  const tr = siteTr();
  return (
    <section id="features" tabIndex={-1} data-sky="#8db2ff" className="l-features">
      <div className={wrap}>
        <h2 className="l-big">{tr("What Docket does for you.")}</h2>
        <p className="l-text">{tr("Tear off a slip to see what's under it.")}</p>
        <SlipPads groups={featureGroups(tr)} />
      </div>
    </section>
  );
}

/** Pricing: four tags on strings. */
export function Tags() {
  const tr = siteTr();
  return (
    <section id="pricing" tabIndex={-1} data-sky="#ffbccb" className="l-pricing">
      <div className={wrap}>
        <h2 className="l-big">{tr("Simple monthly prices.")}</h2>
        <p className="l-text">{tr("It's free for shops that join our pilot.")}</p>
        <div className="l-tags">
          {plans(tr).map((p) => (
            <div key={p.n} className="l-tag"><div className={cx("l-paper", p.hl && "l-hl")}>
              <h3>{p.n}</h3>
              <p className="text-[15px]">{p.for}</p>
              <p className="l-price">₹{p.p}<small>{tr("/month")}</small></p>
              <ul>{p.f.map((x) => <li key={x}>{x.replace("*", "")}{x.endsWith("*") && <Soon />}</li>)}</ul>
              <SiteLink href="/waitlist" className={cx(btn.base, btn.primary, btn.lg)}>{p.n === "Business" ? tr("Talk to us") : tr("Join the pilot")}</SiteLink>
            </div></div>
          ))}
        </div>
        <p className="mt-10 text-[15px] text-ink-2">{tr("These prices may change. WhatsApp message charges and very high AI use may cost extra.")}</p>
      </div>
    </section>
  );
}

/** FAQ: a chat. Tap a question and Docket replies. */
export function Asked() {
  const tr = siteTr();
  return (
    <section id="faq" tabIndex={-1} data-sky="#0b3b33" className="l-faq">
      <div className={wrap}>
        <div className="l-faq-head">
          <h2 className="l-big">{tr("Common questions")}</h2>
          <p className="l-text">{rich(tr("Something else? <a>Write to us</a> and we'll reply by email."), { a: (t) => <SiteLink href="/contact" className="font-semibold underline underline-offset-4">{t}</SiteLink> })}</p>
        </div>
        <div className="l-chatlog">
          {questions(tr).map(([q, a]) => <details key={q}><summary>{q}<span aria-hidden>+</span></summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  );
}
