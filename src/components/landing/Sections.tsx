import Link from "next/link";
import { SITE } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { SectionHead, Soon } from "./ui";
import { btn, cx, section, wrap } from "./styles";
import { Waitlist } from "./Waitlist";

/* ---------- before / after ---------- */
export function Problem() {
  const before = [
    "Scrolling through 200 messages to find the budget",
    "Adding up 28 items in your head and hoping you still make a profit",
    "Asking again and again for photos, sizes and PIN codes",
    "Finding out the night before that the logo wasn't printed",
  ];
  const after = [
    "One order that updates when the customer changes something",
    "A price based on your costs, and never below your minimum profit",
    "A list of what's missing, with a message ready to send",
    "A to-do list with dates, so nothing is left to the last night",
  ];
  return (
    <section className={section}>
      <div className={wrap}>
        <SectionHead
          title="Custom orders are hard to manage in chats."
          lede="The details come in bits, over many messages and voice notes. It's easy to miss something or give the wrong price."
        />
        {/* Each row is one task: by hand on the left, the same task in Docket on the right. */}
        <div className="grid overflow-hidden rounded-2xl border border-ink md:grid-flow-col md:grid-cols-2 md:grid-rows-[repeat(5,auto)]">
          <h3 className="bg-surface px-6 pb-3 pt-6 font-display text-[22px] font-medium tracking-[-0.02em] sm:px-8">Today, by hand</h3>
          {before.map((b) => (
            <p key={b} className="border-t border-line bg-surface px-6 py-5 text-[16px] leading-snug text-ink-2 sm:px-8">{b}</p>
          ))}
          <h3 className="bg-ink px-6 pb-3 pt-6 font-display text-[22px] font-medium tracking-[-0.02em] text-white sm:px-8">With Docket</h3>
          {after.map((a) => (
            <p key={a} className="border-t border-white/15 bg-ink px-6 py-5 text-[16px] leading-snug text-white sm:px-8">{a}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- how it works ---------- */
export function HowItWorks({ page }: { page?: boolean }) {
  // `eg` follows one order all the way through: the same 28 T-shirts as the demo in the hero.
  const steps = [
    { t: "Read", d: "Docket reads your customer's messages and listens to their voice notes, in their language.", eg: ["28 team T-shirts", "Logo front, names back", "Up to ₹5,000"] },
    { t: "Ask", d: "It fills in the order and asks for anything missing, like the date, size or address.", eg: ["Before 25 Dec", "Club address", "10 M, 12 L, 6 XL"] },
    { t: "Price", d: "It works out the price from your price list and makes sure you still earn enough.", eg: ["Cost ₹3,930", "Price ₹4,999", "Profit 21.4%, minimum 20%"] },
    { t: "Deliver", d: "When the customer says yes, you get a to-do list so the order is ready on time.", eg: ["You confirm the payment", "Packed per player", "At the club before 25 Dec"] },
  ];
  return (
    <section id="how" className={section}>
      <div className={wrap}>
        <SectionHead page={page} title="How an order moves through Docket." more={["/how-it-works", "How it works"]} />
        <ol className="grid border-l border-ink sm:grid-cols-2 sm:gap-y-10 sm:border-l-0 lg:grid-cols-4 lg:grid-rows-[auto_auto_auto] lg:gap-y-0">
          {steps.map((s) => (
            <li key={s.t} className="pb-10 pl-5 last:pb-0 sm:border-t sm:border-ink sm:pb-0 sm:pl-0 sm:pr-8 sm:pt-5 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
              <h3 className="font-display text-[24px] font-medium leading-none tracking-[-0.02em]">{s.t}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{s.d}</p>
              <ul className="mt-5 divide-y divide-line border-y border-line text-[14.5px] tabular-nums">
                {s.eg.map((e) => <li key={e} className="py-2">{e}</li>)}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-[13px] text-ink-3">Example: one order for 28 cricket team T-shirts, from chat to delivery.</p>
      </div>
    </section>
  );
}

/* ---------- features ---------- */
export function Features({ page }: { page?: boolean }) {
  // `soon` lists what isn't built yet. Move it into `d` once it works.
  const groups: { g: string; items: { t: string; d?: string; soon?: string }[] }[] = [
    { g: "Reading the chat", items: [
      { t: "One inbox", d: "All your WhatsApp chats and voice notes in one place. Docket can tell a new order from a question, a yes, a payment message or a complaint. It can answer a voice note with a voice note, even in your own voice.", soon: "Instagram, email and PDFs." },
      { t: "Orders filled in for you", d: "The order is filled in from the chat and updates when the customer changes something. You can see what changed. One chat can have several orders, each with its own date, address and price.", soon: "A warning when a new message doesn't match an old one." },
      { t: "Asks for missing details", d: "Docket knows which products need a photo, a name or a logo, and asks only for what's missing. Short answers are fine, and so is “surprise me”." },
      { t: "Answers customer questions", d: "Docket answers questions about prices, delivery, materials and how long an order takes, using your price list and notes. If the answer isn't there, it asks you, and can remember what you say for the next customer." },
    ] },
    { g: "Giving a price", items: [
      { t: "Price and profit", d: "Delivery and packing costs are added for you. Every price is checked so you earn at least the minimum you set.", soon: "Three price options for the customer to choose from." },
      { t: "Discounts", d: "When a customer asks for a lower price, Docket stays within the discount limit and minimum profit you set.", soon: "Suggesting a swap to fit the budget." },
      { t: "A link to the price", d: "Customers open the price on their phone and say yes, with no login. They never see your costs.", soon: "Removing items, uploading photos and choosing packaging on the link." },
    ] },
    { g: "After the yes", items: [
      { t: "Payment checks", d: "When a customer says “payment done”, Docket asks you to check your account first. Only you can mark an order as paid.", soon: "Payment links that mark the order as paid for you." },
      { t: "To-do list", d: "Each order gets a list of tasks with dates, and your home screen shows what's due soon.", soon: "Alerts for late suppliers and days with too many orders." },
      { t: "Reminders", d: "If a customer goes quiet, forgets a detail or hasn't paid the advance, a message is ready for you to send.", soon: "Sending them on a schedule." },
    ] },
    { g: "Running the shop", items: [
      { t: "Ask Docket", d: "Ask things like “Which payments are still pending?” or “What is due this week?” The answers come from your own orders.", soon: "Asking from WhatsApp." },
      { t: "Your rules", d: "You decide how much Docket does on its own. Set your minimum profit, biggest discount, advance and how many days you need. Big orders can wait for your OK." },
      { t: "Website orders", soon: "Connect your website to Docket, so the orders placed there show up next to your chat orders." },
      { t: "Reports", soon: "Which products sell best, which earn you the least, and why customers didn't buy." },
    ] },
  ];
  return (
    <section id="features" className={section}>
      <div className={wrap}>
        <SectionHead page={page} title="What Docket does for you." lede="For any shop that takes custom orders on chat: bakers, printers, gift shops, decorators and more." />
        <div className="divide-y divide-line border-y border-line">
          {groups.map(({ g, items }) => (
            <div key={g} className="grid gap-x-10 gap-y-5 py-8 sm:py-10 lg:grid-cols-[240px_1fr]">
              <h3 className="font-display text-[24px] font-medium leading-tight tracking-[-0.02em]">{g}</h3>
              <dl className="divide-y divide-line-2">
                {items.map((x) => (
                  <div key={x.t} className="grid gap-x-8 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[210px_1fr]">
                    <dt className="text-[16px] font-semibold leading-snug">{x.t}</dt>
                    <dd className="text-[15px] leading-relaxed text-ink-2">{x.d}{x.soon && <span className={cx("block text-ink-3", x.d && "mt-1")}><span className="font-medium">Coming soon:</span> {x.soon}</span>}</dd>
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

/* ---------- who decides what ---------- */
const MODES = [
  { name: "Copilot", desc: "You tap to send" },
  { name: "Semi-auto", desc: "You approve prices" },
  { name: "Autopilot", desc: "Follows your rules" },
];
const CAPS: [string, ...("auto" | "rules" | "you")[]][] = [
  ["Read the chat and fill in the order", "auto", "auto", "auto"],
  ["Ask for missing details", "you", "auto", "auto"],
  ["Reply to customers", "you", "auto", "auto"],
  ["Send prices", "you", "you", "rules"],
  ["Confirm orders and ask for the advance", "you", "you", "rules"],
  ["Give a discount above your limit", "you", "you", "you"],
];
const WHO = { auto: ["Automatic", "text-ok"], rules: ["Within your rules", "text-warn"], you: ["You approve", "font-medium text-ink"] } as const;

export function Modes() {
  return (
    <section id="control" className={section}>
      <div className={wrap}>
        <SectionHead title="You choose how much Docket does." lede="Start with approving every message. Let it do more when you're ready. You can stop it or reply yourself at any time." />
        <table className="w-full table-fixed border-collapse text-left text-[13px] sm:text-[16px]">
          <caption className="sr-only">What Docket does on its own in each mode</caption>
          <thead>
            <tr className="border-b border-ink align-bottom">
              <td className="w-[34%] sm:w-[40%]" />
              {MODES.map((m) => (
                <th key={m.name} scope="col" className="py-4 pl-3 font-normal">
                  <span className="block font-display text-[16px] font-medium tracking-[-0.02em] sm:text-[22px]">{m.name}</span>
                  <span className="mt-0.5 hidden text-[14px] text-ink-3 sm:block">{m.desc}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CAPS.map(([cap, ...v]) => (
              <tr key={cap} className="border-b border-line">
                <th scope="row" className="py-4 pr-2 font-normal leading-snug">{cap}</th>
                {v.map((x, i) => <td key={i} className={cx("py-4 pl-3 leading-snug", WHO[x][1])}>{WHO[x][0]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-10 grid gap-x-12 gap-y-6 text-[16px] leading-relaxed text-ink-2 md:grid-cols-2">
          <p><b className="font-medium text-ink">AI does the reading.</b> It understands the message, finds what&apos;s missing and writes the reply.</p>
          <p><b className="font-medium text-ink">Your rules set the price.</b> AI never makes up prices, discounts or dates, and it can&apos;t mark an order as paid.</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- founder ---------- */
export function Founder() {
  return (
    <section className="border-y border-line py-16 sm:py-24">
      <figure className={cx(wrap, "text-center")}>
        <blockquote className="mx-auto max-w-3xl font-display text-[clamp(22px,3vw,34px)] leading-[1.25] tracking-[-0.02em] text-balance">
          &ldquo;I built Docket to run my own custom-order business, so I could spend less time in chats and more time making orders.&rdquo;
        </blockquote>
        <figcaption className="mt-5 text-[15px] text-ink-3">Founder, Docket</figcaption>
      </figure>
    </section>
  );
}

/* ---------- pricing ---------- */
export function Pricing({ page }: { page?: boolean }) {
  const plans = [
    { n: "Starter", p: "999", for: "For people selling on their own", f: ["WhatsApp inbox", "Orders filled in from chats", "Price list", "Basic order tracking"] },
    { n: "Growth", p: "2,499", for: "For busy shops", f: ["Everything in Starter", "AI replies & voice notes", "Prices with a profit check", "Instagram DMs*"], hl: true },
    { n: "Pro", p: "4,999", for: "For growing teams", f: ["Everything in Growth", "Autopilot mode", "Payment links*", "More users and reports*"] },
    { n: "Business", p: "9,999+", for: "For large shops", f: ["Everything in Pro", "Steps made for your shop*", "Links to your other apps*", "Higher usage limits"] },
  ];
  return (
    <section id="pricing" className={section}>
      <div className={wrap}>
        <SectionHead center page={page} title="Simple monthly prices." lede="It's free for shops that join our pilot." />
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div key={p.n} className={cx("flex flex-col p-6 lg:p-7", p.hl ? "bg-ink text-white" : "bg-surface")}>
              <h3 className="font-display text-[20px] font-medium">{p.n}</h3>
              <p className={cx("mt-1 text-[13.5px]", p.hl ? "text-white/70" : "text-ink-3")}>{p.for}</p>
              <p className="mt-6 font-display text-[38px] font-medium leading-none tracking-[-0.04em] tabular-nums">₹{p.p}<span className={cx("ml-1 font-sans text-[14px] font-normal tracking-normal", p.hl ? "text-white/70" : "text-ink-3")}>/month</span></p>
              <ul className={cx("mt-6 flex-1 divide-y border-t text-[14px]", p.hl ? "divide-white/15 border-white/15" : "divide-line-2 border-line-2")}>
                {/* A star marks what isn't built yet. */}
                {p.f.map((x) => <li key={x} className="py-2.5">{x.replace("*", "")}{x.endsWith("*") && <Soon dark={p.hl} />}</li>)}
              </ul>
              <Link href="/waitlist" className={cx(btn.base, btn.md, "mt-6", p.hl ? "bg-white text-ink hover:bg-bg-2" : btn.ghost)}>{p.n === "Business" ? "Talk to us" : "Join the pilot"}</Link>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-[13px] text-ink-3">These prices may change. WhatsApp message charges and very high AI use may cost extra.</p>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
export function Faq({ page }: { page?: boolean }) {
  const qs = [
    ["Do my customers need to download anything?", "No. They keep using WhatsApp as they do today. Instagram and email are coming soon. If you send a link to the price, it opens in any browser with no login."],
    ["Can it manage orders from my website?", "Not yet, but we plan to add it. You'll be able to connect your website to Docket, so its orders show up in the same place as your WhatsApp orders. If you need this, tell us when you join."],
    ["Will the AI send messages without me knowing?", "Only if you let it. Docket starts in Copilot mode, where nothing is sent until you tap send. You can let it do more later, and stop it or reply yourself at any time."],
    ["What happens when it isn't sure?", "It checks again with a second AI. If it still isn't sure, it stops and tells you why. It also stops for complaints, refunds, payment messages and delivery dates that look wrong."],
    ["Can I keep my existing WhatsApp Business number?", "Docket uses Meta's official WhatsApp Business service. Some accounts can keep using the WhatsApp Business app with the same number. We'll check yours with you when you join. You can also start with a separate test number."],
    ["Which languages does it understand?", "English, Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi and Odia. It also understands voice notes, mixed languages and Indian languages typed in English letters. It replies in the language your customer used."],
    ["How does it know my prices?", "You add your price list once. Take a photo of it, upload a spreadsheet or type it in. Docket finds the right items and adds up the total from your prices. AI never makes up a price."],
    ["Is my customer data safe?", "Yes. Each shop's data is kept separate, and customers never see your costs or profit. If you turn AI on, Sarvam AI reads the chats, but we don't send it your customers' names or phone numbers from their contact details. We never sell your data."],
  ];
  return (
    <section id="faq" className={section}>
      <div className={cx(wrap, "grid gap-x-12 lg:grid-cols-[1fr_1.7fr]")}>
        <div>
          <SectionHead page={page} title="Common questions" lede={<>Something else? <Link href="/contact" className="font-semibold text-ink underline decoration-accent underline-offset-4">Write to us</Link> and we&apos;ll reply by email.</>} />
        </div>
        <div className="divide-y divide-line border-y border-line">
          {qs.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="text-[24px] font-light leading-none text-ink-3 transition-transform duration-200 group-open:rotate-45">+</span>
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
export function FinalCta({ page }: { page?: boolean }) {
  const H = page ? "h1" : "h2";
  return (
    <section id="waitlist" className="scroll-mt-20 pb-20 pt-10">
      <div className={wrap}>
        <div className="relative rounded-[28px] bg-accent px-5 py-14 text-center sm:px-12 sm:py-20">
          <H className="mx-auto max-w-2xl font-display text-[clamp(32px,4.6vw,52px)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">
            Try Docket with your shop.
          </H>
          <p className="mx-auto mt-5 max-w-xl text-[18px] text-pretty">We&apos;re starting with a small group of shops that take custom orders on chat. Leave your details and we&apos;ll get in touch.</p>
          <Waitlist />
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const cols: { title: string; links: [string, string][] }[] = [
    { title: "Product", links: [["/product", "Product tour"], ["/how-it-works", "How it works"], ["/features", "Features"], ["/demo", "Live demo"], ["/try", "Quote calculator"], ["/pricing", "Pricing"], ["/faq", "FAQ"]] },
    { title: "Company", links: [["/contact", "Contact"], ["/waitlist", "Join the waitlist"]] },
    { title: "Legal", links: [["/privacy", "Privacy policy"], ["/terms", "Terms of service"], ["/refunds", "Cancellations & refunds"], ["/data-deletion", "Data deletion"]] },
  ];
  return (
    <footer className="border-t border-line pb-10 pt-14">
      <div className={cx(wrap, "grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
        <div className="col-span-2 lg:col-span-1">
          <Logo size={24} />
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-ink-3">From chat to checkout. The smarter way to manage orders.</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-[14px] font-medium text-ink-3">{c.title}</p>
            <ul className="mt-1 text-[15px]">
              {c.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="inline-block py-[11px] text-ink-2 hover:text-ink">{label}</Link></li>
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
