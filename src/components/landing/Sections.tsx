import Link from "next/link";
import { SITE } from "@/lib/site";
import { Mic } from "lucide-react";
import { ChannelBadge } from "@/components/dashboard/Dashboard";
import { Logo, LogoMark } from "@/components/Logo";
import { SectionHead } from "./ui";
import { btn, cx } from "./styles";
import { Waitlist } from "./Waitlist";

const wrap = "mx-auto max-w-[1200px] px-5 sm:px-6";

/* ---------- channels strip ---------- */
export function ChannelStrip() {
  const items: [React.ReactNode, string][] = [
    [<ChannelBadge key="w" ch="whatsapp" size={20} />, "WhatsApp Business"],
    [<ChannelBadge key="i" ch="instagram" size={20} />, "Instagram DMs"],
    [<ChannelBadge key="e" ch="email" size={20} />, "Email"],
    [<span key="v" className="grid h-5 w-5 place-items-center rounded-full bg-ink text-white"><Mic size={11} /></span>, "Voice notes"],
  ];
  return (
    <div className="border-y border-line bg-surface/50">
      <div className={cx(wrap, "flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-5")}>
        <span className="text-[12.5px] font-medium text-ink-3">Works where your customers already are</span>
        {items.map(([icon, label]) => (
          <span key={label} className="flex items-center gap-2 text-[14px] font-medium text-ink-2">{icon}{label}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- before / after ---------- */
export function Problem() {
  const before = [
    "Scroll 200 messages to find the latest budget",
    "Price 28 items in your head, then hope the margin survives",
    "Chase photos, sizes and PIN codes across chats",
    "Discover the logo wasn't printed the night before dispatch",
  ];
  const after = [
    "One live order that updates with every change, with history",
    "Priced from real costs; quotes below your floor never go out",
    "A list of what's missing, with follow-ups already drafted",
    "Tasks planned back from the delivery date, risks flagged early",
  ];
  return (
    <section className="py-24 sm:py-28">
      <div className={wrap}>
        <SectionHead
          title="Shopify works when every product has a price. Yours doesn't."
          lede="Custom orders arrive as long chats, half-sentences and voice notes spread over days. Owners piece them together by hand and price them in their heads."
        />
        {/* Each row is one task: by hand on the left, the same task in Docket on the right. */}
        <div className="grid overflow-hidden rounded-3xl border border-ink md:grid-flow-col md:grid-cols-2 md:grid-rows-[repeat(5,auto)]">
          <h3 className="bg-surface px-6 pb-3 pt-6 font-display text-[22px] font-semibold tracking-[-0.02em] sm:px-8">Today, by hand</h3>
          {before.map((b) => (
            <p key={b} className="border-t border-line bg-surface px-6 py-5 text-[16px] leading-snug text-ink-2 sm:px-8">{b}</p>
          ))}
          <h3 className="bg-ink px-6 pb-3 pt-6 font-display text-[22px] font-semibold tracking-[-0.02em] text-white sm:px-8">With Docket</h3>
          {after.map((a) => (
            <p key={a} className="border-t border-white/15 bg-ink px-6 py-5 text-[16px] font-medium leading-snug text-white sm:px-8">{a}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- how it works ---------- */
export function HowItWorks() {
  // `eg` follows one order all the way through: the same 28 T-shirts as the demo in the hero.
  const steps = [
    { t: "Understand", d: "Reads text, voice notes and photos in the customer's own language, and remembers earlier chats.", eg: ["28 team T-shirts", "Logo front, names back", "Up to ₹5,000"] },
    { t: "Structure", d: "Builds a live order with budget, date and personalisation, and asks for anything missing.", eg: ["Before 25 Dec", "Club address", "10 M, 12 L, 6 XL"] },
    { t: "Price", d: "Picks catalogue products that fit, then checks every rupee against your margin rules.", eg: ["Cost ₹3,930", "Price ₹4,999", "Margin 21.4%, floor 20%"] },
    { t: "Deliver", d: "Once payment is verified, creates a checklist that works back from the delivery date.", eg: ["Payment verified", "Packed per player", "At the club before 25 Dec"] },
  ];
  return (
    <section id="how" className="scroll-mt-20 pb-24 sm:pb-28">
      <div className={wrap}>
        <SectionHead title="From “how much for 28 of these?” to a paid order." />
        <ol className="grid border-l-2 border-ink sm:grid-cols-2 sm:gap-y-10 sm:border-l-0 lg:grid-cols-4 lg:grid-rows-[auto_auto_auto] lg:gap-y-0">
          {steps.map((s) => (
            <li key={s.t} className="pb-10 pl-5 last:pb-0 sm:border-t-2 sm:border-ink sm:pb-0 sm:pl-0 sm:pr-8 sm:pt-5 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
              <h3 className="font-display text-[24px] font-semibold leading-none tracking-[-0.02em]">{s.t}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{s.d}</p>
              <ul className="mt-5 divide-y divide-line border-y border-line text-[14px] font-medium tabular-nums">
                {s.eg.map((e) => <li key={e} className="py-2">{e}</li>)}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[13px] text-ink-3">Illustrative example: one order for 28 cricket team T-shirts, followed from chat to delivery.</p>
      </div>
    </section>
  );
}

/* ---------- features ---------- */
export function Features() {
  const groups = [
    { g: "Reading the chat", items: [
      { t: "Unified AI inbox", d: "WhatsApp, Instagram, email, website forms, voice notes and PDFs in one place. Every message is tagged: new enquiry, change, payment claim, urgent." },
      { t: "Conversation to live order", d: "Requirements update as the chat changes over days, with a full revision history and flags when a new request conflicts with an old one." },
      { t: "Smart detail collection", d: "Knows each product needs names, photos, sizes or a PIN, and asks only for what's missing." },
    ] },
    { g: "Quoting", items: [
      { t: "Quote & profit calculator", d: "Packaging, shipping and labour are included automatically. Ask “increase my margin to 35% without removing the personalised items”." },
      { t: "Negotiation assistant", d: "When a customer asks for less, it suggests a discount, a swap or a counter-offer that keeps you above your margin floor." },
      { t: "Interactive quote link", d: "Customers keep or remove items, ask for swaps, upload photos, pick packaging, approve and pay the advance. Your costs stay hidden." },
    ] },
    { g: "After the yes", items: [
      { t: "Payment verification", d: "“Payment done ✅” is never taken at face value. Claims are checked against the gateway before an order is marked paid." },
      { t: "Production planner", d: "A checklist planned backwards from the delivery date, with risk alerts for late photos, slow suppliers and overloaded days." },
      { t: "Follow-ups that write themselves", d: "Unanswered quotes, unpaid orders, missing photos, unconfirmed suppliers, feedback requests. Each comes as a ready-to-send draft." },
    ] },
    { g: "Running the shop", items: [
      { t: "Ask your business", d: "“Which payments are still pending?” “Can I take five more orders on Saturday?” Answers come from your own data, also on WhatsApp." },
      { t: "Analytics that teach", d: "Which budgets convert, why enquiries were lost, which products drain margin, which suppliers run late." },
      { t: "Your rules, your autonomy", d: "Copilot, Semi-auto or Autopilot. Set minimum margin, discount limits, advance %, prep time and approval limits." },
    ] },
  ];
  return (
    <section id="features" className="py-24 sm:py-28">
      <div className={wrap}>
        <SectionHead title="The busywork, handled." lede="Built for any business that takes custom orders on chat: bakeries, print shops, merchandise, decor, personalised products and more." />
        <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
          {groups.map(({ g, items }) => (
            <div key={g} className="grid gap-x-10 gap-y-5 p-6 sm:p-8 lg:grid-cols-[240px_1fr]">
              <h3 className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em]">{g}</h3>
              <dl className="divide-y divide-line-2">
                {items.map((x) => (
                  <div key={x.t} className="grid gap-x-8 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[210px_1fr]">
                    <dt className="text-[16px] font-semibold leading-snug">{x.t}</dt>
                    <dd className="text-[15px] leading-relaxed text-ink-2">{x.d}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- industries + founder ---------- */
export function Founder() {
  return (
    <section className="pb-24 sm:pb-28">
      <div className={wrap}>
        <div className="mx-auto max-w-3xl rounded-[32px] border border-line bg-surface px-8 py-12 text-center sm:px-14">
          <LogoMark size={44} className="mx-auto block" />
          <blockquote className="mt-6 font-serif text-[clamp(24px,2.8vw,34px)] leading-[1.25] tracking-[-0.01em] text-balance">
            &ldquo;I built Docket to run my own custom-order business, so I could spend less time in chats and more time making orders.&rdquo;
          </blockquote>
          <p className="mt-5 text-[14px] font-semibold text-ink">Founder, Docket</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- pricing ---------- */
export function Pricing() {
  const plans = [
    { n: "Starter", p: "999", for: "Solo sellers getting started", f: ["WhatsApp inbox", "Order extraction", "Product catalogue", "Basic order tracking"] },
    { n: "Growth", p: "2,499", for: "Busy shops with daily enquiries", f: ["Everything in Starter", "AI replies & voice notes", "Quotes with margin checks", "Instagram DMs"], hl: true },
    { n: "Pro", p: "4,999", for: "Teams ready to automate", f: ["Everything in Growth", "Autopilot mode", "Payment links & verification", "Multiple users & analytics"] },
    { n: "Business", p: "9,999+", for: "High volume & custom workflows", f: ["Everything in Pro", "Custom workflows", "Integrations", "Higher usage limits"] },
  ];
  return (
    <section id="pricing" className="scroll-mt-20 border-y border-line bg-bg-2/60 py-24 sm:py-28">
      <div className={wrap}>
        <SectionHead center title="Costs less than one lost order a month." lede="Pilot businesses get early access free while we build it together." />
        <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div key={p.n} className={cx("flex flex-col p-6", p.hl ? "bg-ink text-white" : "bg-surface")}>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-[20px] font-semibold">{p.n}</h3>
                {p.hl && <span className="text-[13px] font-medium text-[#ff8a5c]">Most popular</span>}
              </div>
              <p className={cx("mt-1 text-[13.5px]", p.hl ? "text-white/70" : "text-ink-3")}>{p.for}</p>
              <p className="mt-6 font-display text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums">₹{p.p}<span className={cx("ml-1 font-sans text-[14px] font-normal tracking-normal", p.hl ? "text-white/70" : "text-ink-3")}>/month</span></p>
              <ul className={cx("mt-6 flex-1 divide-y border-t text-[14px]", p.hl ? "divide-white/15 border-white/15" : "divide-line-2 border-line-2")}>
                {p.f.map((x) => <li key={x} className="py-2.5">{x}</li>)}
              </ul>
              <Link href="/waitlist" className={cx(btn.base, btn.md, "mt-6", p.hl ? btn.accent : btn.ghost)}>{p.n === "Business" ? "Talk to us" : "Join the pilot"}</Link>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-[13px] text-ink-3">Indicative pricing, subject to change. WhatsApp messaging charges and unusually high AI usage may be billed separately.</p>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
export function Faq() {
  const qs = [
    ["Do my customers need to download anything?", "No. They keep chatting on WhatsApp, Instagram or email exactly as they do today. For bigger orders you can send an optional quote link that opens in any browser, with no login."],
    ["Will the AI send messages without me knowing?", "Only if you let it. Docket starts in Copilot mode, where every reply waits for your tap. You decide what it handles on its own, and you can pause it or take over any chat at any time."],
    ["Can I keep my existing WhatsApp Business number?", "Docket connects through Meta's official WhatsApp Business Platform. Depending on your account you may be able to keep using the WhatsApp Business app alongside it; we'll check eligibility with you during onboarding. During the pilot we can also start on a separate test number."],
    ["Which languages does it understand?", "Most major languages, including messages that mix two languages, use slang or are full of typos, plus voice notes. Replies go out in the language the customer wrote in."],
    ["How does it know my prices?", "You upload your catalogue with purchase costs, selling prices and packaging and shipping costs, by spreadsheet or by hand. AI only suggests products; every total and margin is calculated by regular code from your numbers."],
    ["Is my customer data safe?", "Each business's data is kept separate, and your costs and margins are never shown to customers. We only use AI providers whose data-handling terms we've reviewed, and we never sell your data."],
  ];
  return (
    <section id="faq" className="scroll-mt-20 py-24 sm:py-28">
      <div className={cx(wrap, "grid gap-12 lg:grid-cols-[1fr_1.6fr]")}>
        <div>
          <SectionHead title="Questions, answered." lede={<>Something else? <Link href="/waitlist" className="font-semibold text-ink underline decoration-accent underline-offset-4">Message us</Link> and we&apos;ll reply on WhatsApp.</>} />
        </div>
        <div className="divide-y divide-line border-y border-line">
          {qs.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-[18px] font-normal text-accent transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="-mt-1 pb-5 pr-12 text-[15.5px] leading-relaxed text-ink-2">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- CTA + footer ---------- */
export function FinalCta() {
  return (
    <section id="waitlist" className="scroll-mt-20 pb-20">
      <div className={wrap}>
        <div className="relative rounded-[36px] bg-accent px-6 py-16 text-center text-white sm:px-12 sm:py-20">
          <h2 className="mx-auto max-w-3xl font-display text-[clamp(34px,4.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">
            Spend your time making orders, not chasing them.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[18px] text-white">We&apos;re onboarding a small group of businesses that take custom orders on chat. Tell us where to reach you.</p>
          <Waitlist />
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const cols: { title: string; links: [string, string][] }[] = [
    { title: "Product", links: [["/product", "Product tour"], ["/how-it-works", "How it works"], ["/features", "Features"], ["/try", "Try it"], ["/pricing", "Pricing"], ["/faq", "FAQ"]] },
    { title: "Company", links: [["/contact", "Contact"], ["/waitlist", "Join the waitlist"]] },
    { title: "Legal", links: [["/privacy", "Privacy policy"], ["/terms", "Terms of service"], ["/refunds", "Cancellations & refunds"], ["/data-deletion", "Data deletion"]] },
  ];
  return (
    <footer className="border-t border-line pb-10 pt-12">
      <div className={cx(wrap, "grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
        <div>
          <Logo size={24} />
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-ink-3">The AI order desk for businesses that sell custom products on WhatsApp, Instagram and email.</p>
          <a href={`mailto:${SITE.email}`} className="mt-3 inline-block text-[14px] font-medium text-ink-2 hover:text-ink">{SITE.email}</a>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-[13px] font-semibold text-ink">{c.title}</p>
            <ul className="mt-3 space-y-2 text-[14px]">
              {c.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="text-ink-2 hover:text-ink">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={cx(wrap, "mt-10 flex flex-col justify-between gap-2 border-t border-line pt-6 text-[13px] text-ink-3 sm:flex-row")}>
        <span>© 2026 {SITE.legalName}, made in India</span>
        <span>WhatsApp and Instagram are trademarks of Meta Platforms, Inc. Docket is not affiliated with Meta.</span>
      </div>
    </footer>
  );
}
