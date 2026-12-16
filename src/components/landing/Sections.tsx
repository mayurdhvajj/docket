import Link from "next/link";
import { SITE } from "@/lib/site";
import {
  BarChart3, Bell, CheckCheck, SlidersHorizontal, ClipboardList, Link2, MessagesSquare, Percent, ScanText, Sparkles, Truck, Wand2, X,
} from "lucide-react";
import { ChannelBadge } from "@/components/dashboard/Dashboard";
import { Logo, LogoMark } from "@/components/Logo";
import { Em, Reveal, SectionHead } from "./ui";
import { btn, cx } from "./styles";
import { Waitlist } from "./Waitlist";

const wrap = "mx-auto max-w-[1200px] px-5 sm:px-6";

/* ---------- channels strip ---------- */
export function ChannelStrip() {
  const items: [React.ReactNode, string][] = [
    [<ChannelBadge key="w" ch="whatsapp" size={20} />, "WhatsApp Business"],
    [<ChannelBadge key="i" ch="instagram" size={20} />, "Instagram DMs"],
    [<ChannelBadge key="e" ch="email" size={20} />, "Email"],
    [<span key="v" className="grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] text-white">🎙</span>, "Voice notes"],
    [<span key="r" className="grid h-5 w-5 place-items-center rounded-full bg-[#0c2451] text-[10px] font-bold text-white">%</span>, "Margin checks"],
    [<span key="s" className="grid h-5 w-5 place-items-center rounded-full bg-[#7247e8] text-white"><Truck size={11} /></span>, "Delivery tracking"],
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
    "Discover the plaque wasn't printed the night before dispatch",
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
          eyebrow="The problem"
          title={<>Shopify works when every product has a price. <Em>Yours doesn&apos;t.</Em></>}
          lede="Custom orders arrive as long chats, half-sentences and voice notes spread over days. Owners piece them together by hand and price them in their heads."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Reveal className="rounded-3xl border border-line bg-surface/60 p-7">
            <p className="font-mono text-[12px] uppercase tracking-wider text-ink-3">Today</p>
            <ul className="mt-5 space-y-3.5">
              {before.map((b) => (
                <li key={b} className="flex gap-3 text-[15.5px] text-ink-2">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-bad-soft text-bad"><X size={12} strokeWidth={3} /></span>{b}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120} className="relative overflow-hidden rounded-3xl border border-ink bg-ink p-7 text-white">
            <div aria-hidden className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent/30 blur-3xl" />
            <p className="relative font-mono text-[12px] uppercase tracking-wider text-[#ff8a5c]">With Docket</p>
            <ul className="relative mt-5 space-y-3.5">
              {after.map((b) => (
                <li key={b} className="flex gap-3 text-[15.5px] text-white/85">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#7fe0ad]/20 text-[#7fe0ad]"><CheckCheck size={12} strokeWidth={3} /></span>{b}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------- how it works ---------- */
export function HowItWorks() {
  const steps = [
    { icon: ScanText, t: "Understand", d: "Reads text, voice notes and photos in the customer's own language, and remembers earlier chats." },
    { icon: ClipboardList, t: "Structure", d: "Builds a live order with budget, date and personalisation, and asks for anything missing." },
    { icon: Percent, t: "Price", d: "Picks catalogue products that fit, then checks every rupee against your margin rules." },
    { icon: Truck, t: "Deliver", d: "Once payment is verified, creates a checklist that works back from the delivery date." },
  ];
  return (
    <section id="how" className="scroll-mt-20 pb-24 sm:pb-28">
      <div className={wrap}>
        <SectionHead eyebrow="How it works" title={<>From “how much for 28 gifts?” <Em>to a paid order.</Em></>} />
        <div className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div aria-hidden className="absolute left-0 right-0 top-[38px] hidden h-px bg-[repeating-linear-gradient(90deg,var(--color-line)_0_8px,transparent_8px_14px)] lg:block" />
          {steps.map((s, i) => (
            <Reveal key={s.t} delay={i * 90} className="relative">
              <div className="relative z-10 mb-5 flex items-center gap-3">
                <span className="grid h-[52px] w-[52px] place-items-center rounded-2xl border border-line bg-surface shadow-card"><s.icon size={22} className="text-accent" /></span>
                <span className="rounded-full bg-bg px-2 font-mono text-[12px] text-ink-3">0{i + 1}</span>
              </div>
              <h3 className="font-display text-[22px] font-semibold tracking-[-0.02em]">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- features ---------- */
export function Features() {
  const f = [
    { icon: MessagesSquare, t: "Unified AI inbox", d: "WhatsApp, Instagram, email, website forms, voice notes and PDFs in one place. Every message is tagged: new enquiry, change, payment claim, urgent." },
    { icon: ScanText, t: "Conversation → live order", d: "Requirements update as the chat changes over days, with a full revision history and flags when a new request conflicts with an old one." },
    { icon: Percent, t: "Quote & profit calculator", d: "Box, wrap, shipping and labour are included automatically. Ask “increase my margin to 35% without removing personalised gifts”." },
    { icon: Wand2, t: "Negotiation assistant", d: "When a customer asks for less, it suggests a discount, a swap or a counter-offer that keeps you above your margin floor." },
    { icon: Link2, t: "Interactive quote link", d: "Customers keep or remove items, ask for swaps, upload photos, pick packaging, approve and pay the advance. Your costs stay hidden." },
    { icon: ClipboardList, t: "Smart detail collection", d: "Knows each product needs names, photos, sizes or a PIN, and asks only for what's missing." },
    { icon: Truck, t: "Production planner", d: "A checklist planned backwards from the delivery date, with risk alerts for late photos, slow suppliers and overloaded days." },
    { icon: CheckCheck, t: "Payment verification", d: "“Payment done ✅” is never taken at face value. Claims are checked against the gateway before an order is marked paid." },
    { icon: Bell, t: "Follow-ups that write themselves", d: "Unanswered quotes, unpaid orders, missing photos, unconfirmed suppliers, feedback requests. Each comes as a ready-to-send draft." },
    { icon: Sparkles, t: "Ask your business", d: "“Which payments are still pending?” “Can I take five more orders on Saturday?” Answers come from your own data, also on WhatsApp." },
    { icon: BarChart3, t: "Analytics that teach", d: "Which budgets convert, why enquiries were lost, which products drain margin, which suppliers run late." },
    { icon: SlidersHorizontal, t: "Your rules, your autonomy", d: "Copilot, Semi-auto or Autopilot. Set minimum margin, discount limits, advance %, prep time and approval limits." },
  ];
  return (
    <section id="features" className="pb-24 sm:pb-28">
      <div className={wrap}>
        <SectionHead center eyebrow="Every feature, live" title={<>The busywork, <Em>handled.</Em></>} lede="Built for businesses that take custom orders on chat: gifting, home bakeries, printing and corporate merchandise." />
        <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {f.map((x, i) => (
            <Reveal key={x.t} delay={(i % 3) * 80} className="bg-surface">
              <div className="group block h-full p-7">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-accent-ink transition-transform group-hover:-rotate-6 group-hover:scale-105"><x.icon size={20} /></span>
                <h3 className="mt-5 font-display text-[19px] font-semibold tracking-[-0.02em]">{x.t}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{x.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- industries + founder ---------- */
export function Founder() {
  const ind = ["Custom gifting", "Home bakeries", "Corporate merchandise", "Printing", "Clothing", "Furniture", "Florists", "Caterers", "Event decor", "Custom jewellery", "Packaging", "Wedding planners"];
  return (
    <section className="pb-24 sm:pb-28">
      <div className={wrap}>
        <Reveal className="grid gap-10 overflow-hidden rounded-[32px] border border-line bg-surface p-8 sm:p-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <LogoMark size={52} />
            <blockquote className="mt-6 font-serif text-[clamp(24px,2.6vw,32px)] leading-[1.25] tracking-[-0.01em] text-pretty">
              &ldquo;I didn&apos;t set out to build software for shops. I set out to get my evenings back. Our own custom-order business lived in chat: forty-message threads, voice notes, a dozen items to price, and always a deadline. I&apos;m a backend engineer, so I started automating it for us. Docket is that tool, opened up for every business that sells this way.&rdquo;
            </blockquote>
            <p className="mt-6 text-[14px] text-ink-3"><b className="text-ink">Founder, Docket</b> · still answers orders on chat every week</p>
          </div>
          <div className="lg:border-l lg:border-line lg:pl-10">
            <p className="font-mono text-[12px] uppercase tracking-wider text-ink-3">Built for businesses where every order is unique</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {ind.map((x) => (
                <span key={x} className="rounded-full border border-accent/20 bg-accent-soft px-3.5 py-1.5 text-[13.5px] font-medium text-accent-ink">{x}</span>
              ))}
            </div>
            <p className="mt-5 text-[13.5px] text-ink-3">If your customers ask for something made to order on WhatsApp or Instagram, Docket is built for you.</p>
          </div>
        </Reveal>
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
        <SectionHead center eyebrow="Pricing" title={<>Costs less than <Em>one lost order</Em> a month.</>} lede="Pilot businesses get early access free while we build it together." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p, i) => (
            <Reveal key={p.n} delay={i * 70} className={cx("relative flex flex-col rounded-3xl border p-6", p.hl ? "border-ink bg-ink text-white shadow-float" : "border-line bg-surface")}>
              {p.hl && <span className="absolute -top-3 left-6 rounded-full bg-accent px-2.5 py-0.5 font-mono text-[11px] font-medium text-white">Most popular</span>}
              <h3 className="font-display text-[20px] font-semibold">{p.n}</h3>
              <p className={cx("mt-1 text-[13.5px]", p.hl ? "text-white/60" : "text-ink-3")}>{p.for}</p>
              <p className="mt-6 font-display text-[40px] font-semibold leading-none tracking-[-0.04em]">₹{p.p}<span className={cx("ml-1 font-sans text-[14px] font-normal tracking-normal", p.hl ? "text-white/50" : "text-ink-3")}>/month</span></p>
              <ul className="mt-6 flex-1 space-y-2.5 text-[14px]">
                {p.f.map((x) => (
                  <li key={x} className="flex gap-2.5"><CheckCheck size={16} className={p.hl ? "text-[#7fe0ad]" : "text-ok"} />{x}</li>
                ))}
              </ul>
              <Link href="/waitlist" className={cx(btn.base, btn.md, "mt-7", p.hl ? btn.accent : btn.ghost)}>{p.n === "Business" ? "Talk to us" : "Join the pilot"}</Link>
            </Reveal>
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
          <SectionHead eyebrow="FAQ" title={<>Questions, <Em>answered.</Em></>} lede={<>Something else? <Link href="/waitlist" className="font-semibold text-ink underline decoration-accent underline-offset-4">Message us</Link> and we&apos;ll reply on WhatsApp.</>} />
        </div>
        <Reveal className="divide-y divide-line border-y border-line">
          {qs.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-[18px] font-normal text-accent transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="-mt-1 pb-5 pr-12 text-[15.5px] leading-relaxed text-ink-2">{a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- CTA + footer ---------- */
export function FinalCta() {
  return (
    <section id="waitlist" className="scroll-mt-20 pb-20">
      <div className={wrap}>
        <Reveal className="relative overflow-clip rounded-[36px] bg-accent px-6 py-16 text-center text-white sm:px-12 sm:py-20">
          <div aria-hidden className="absolute -right-32 -top-40 h-[480px] w-[480px] rounded-full bg-white/10" />
          <div aria-hidden className="absolute -bottom-48 -left-24 h-[420px] w-[420px] rounded-full bg-[#ffb15c]/25" />
          <Sparkles className="relative mx-auto" size={28} />
          <h2 className="relative mx-auto mt-5 max-w-3xl font-display text-[clamp(34px,4.6vw,56px)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">
            Spend your time making orders, <em className="font-serif font-normal italic">not chasing them.</em>
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-[18px] text-white/80">We&apos;re onboarding a small group of gifting and home-bakery businesses. Tell us where to reach you.</p>
          <Waitlist />
        </Reveal>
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
            <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-ink-3">{c.title}</p>
            <ul className="mt-3 space-y-2 text-[14px]">
              {c.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="text-ink-2 hover:text-ink">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={cx(wrap, "mt-10 flex flex-col justify-between gap-2 border-t border-line pt-6 text-[13px] text-ink-3 sm:flex-row")}>
        <span>© 2026 {SITE.legalName} · Made in India</span>
        <span>WhatsApp and Instagram are trademarks of Meta Platforms, Inc. Docket is not affiliated with Meta.</span>
      </div>
    </footer>
  );
}
