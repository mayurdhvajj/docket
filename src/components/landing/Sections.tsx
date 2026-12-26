import { SiteLink } from "./SiteLink";
import { SITE } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { SectionHead, Soon } from "./ui";
import { btn, cx, section, wrap } from "./styles";
import { Waitlist } from "./Waitlist";
import { rich } from "@/lib/rich";
import { siteTr } from "@/server/site";

/* ---------- before / after ---------- */
export function Problem() {
  const tr = siteTr();
  const before = [
    tr("Scrolling through 200 messages to find the budget"),
    tr("Adding up 28 items in your head and hoping you still make a profit"),
    tr("Asking again and again for photos, sizes and PIN codes"),
    tr("Finding out the night before that the logo wasn't printed"),
  ];
  const after = [
    tr("One order that updates when the customer changes something"),
    tr("A price based on your costs, and never below your minimum profit"),
    tr("A list of what's missing, with a message ready to send"),
    tr("A to-do list with dates, so nothing is left to the last night"),
  ];
  return (
    <section className={section}>
      <div className={wrap}>
        <SectionHead
          title={tr("Custom orders are hard to manage in chats.")}
          lede={tr("The details come in bits, over many messages and voice notes. It's easy to miss something or give the wrong price.")}
        />
        {/* Each row is one task: by hand on the left, the same task in Docket on the right. */}
        <div className="grid overflow-hidden rounded-2xl border border-ink md:grid-flow-col md:grid-cols-2 md:grid-rows-[repeat(5,auto)]">
          <h3 className="bg-surface px-6 pb-3 pt-6 font-display text-[22px] font-medium tracking-[-0.02em] sm:px-8">{tr("Today, by hand")}</h3>
          {before.map((b) => (
            <p key={b} className="border-t border-line bg-surface px-6 py-5 text-[16px] leading-snug text-ink-2 sm:px-8">{b}</p>
          ))}
          <h3 className="bg-ink px-6 pb-3 pt-6 font-display text-[22px] font-medium tracking-[-0.02em] text-white sm:px-8">{tr("With Docket")}</h3>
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
  const tr = siteTr();
  // `eg` follows one order all the way through: the same 28 T-shirts as the demo in the hero.
  const steps = [
    { t: tr("Read"), d: tr("Docket reads your customer's messages and listens to their voice notes, in their language."), eg: [tr("28 team T-shirts"), tr("Logo front, names back"), tr("Up to ₹5,000")] },
    { t: tr("Ask"), d: tr("It fills in the order and asks for anything missing, like the date, size or address."), eg: [tr("Before 25 Dec"), tr("Club address"), "10 M, 12 L, 6 XL"] },
    { t: tr("Price"), d: tr("It works out the price from your price list and makes sure you still earn enough."), eg: [tr("Cost ₹3,930"), tr("Price ₹4,999"), tr("Profit 21.4%, minimum 20%")] },
    { t: tr("Deliver"), d: tr("When the customer says yes, you get a to-do list so the order is ready on time."), eg: [tr("You confirm the payment"), tr("Packed per player"), tr("At the club before 25 Dec")] },
  ];
  return (
    <section id="how" className={section}>
      <div className={wrap}>
        <SectionHead page={page} title={tr("How an order moves through Docket.")} more={["/how-it-works", tr("How it works")]} />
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
        <p className="mt-6 text-[13px] text-ink-3">{tr("Example: one order for 28 cricket team T-shirts, from chat to delivery.")}</p>
      </div>
    </section>
  );
}

/* ---------- features ---------- */
export function Features({ page }: { page?: boolean }) {
  const tr = siteTr();
  // `soon` lists what isn't built yet. Move it into `d` once it works.
  const groups: { g: string; items: { t: string; d?: string; soon?: string }[] }[] = [
    { g: tr("Reading the chat"), items: [
      { t: tr("One inbox"), d: tr("All your WhatsApp chats and voice notes in one place. Docket can tell a new order from a question, a yes, a payment message or a complaint. It can answer a voice note with a voice note, even in your own voice."), soon: tr("Instagram, email and PDFs.") },
      { t: tr("Orders filled in for you"), d: tr("The order is filled in from the chat and updates when the customer changes something. You can see what changed. One chat can have several orders, each with its own date, address and price."), soon: tr("A warning when a new message doesn't match an old one.") },
      { t: tr("Asks for missing details"), d: tr("Docket knows which products need a photo, a name or a logo, and asks only for what's missing. Short answers are fine, and so is “surprise me”.") },
      { t: tr("Answers customer questions"), d: tr("Docket answers questions about prices, delivery, materials and how long an order takes, using your price list and notes. If the answer isn't there, it asks you, and can remember what you say for the next customer.") },
    ] },
    { g: tr("Giving a price"), items: [
      { t: tr("Price and profit"), d: tr("Delivery and packing costs are added for you. Every price is checked so you earn at least the minimum you set."), soon: tr("Three price options for the customer to choose from.") },
      { t: tr("Discounts"), d: tr("When a customer asks for a lower price, Docket stays within the discount limit and minimum profit you set."), soon: tr("Suggesting a swap to fit the budget.") },
      { t: tr("A link to the price"), d: tr("Customers open the price on their phone and say yes, with no login. They never see your costs."), soon: tr("Removing items, uploading photos and choosing packaging on the link.") },
    ] },
    { g: tr("After the yes"), items: [
      { t: tr("Payment checks"), d: tr("When a customer says “payment done”, Docket asks you to check your account first. Only you can mark an order as paid."), soon: tr("Payment links that mark the order as paid for you.") },
      { t: tr("To-do list"), d: tr("Each order gets a list of tasks with dates, and your home screen shows what's due soon."), soon: tr("Alerts for late suppliers and days with too many orders.") },
      { t: tr("Reminders"), d: tr("If a customer goes quiet, forgets a detail or hasn't paid the advance, a message is ready for you to send."), soon: tr("Sending them on a schedule.") },
    ] },
    { g: tr("Running the shop"), items: [
      { t: tr("Ask Docket"), d: tr("Ask things like “Which payments are still pending?” or “What is due this week?” The answers come from your own orders."), soon: tr("Asking from WhatsApp.") },
      { t: tr("Your rules"), d: tr("You decide how much Docket does on its own. Set your minimum profit, biggest discount, advance and how many days you need. Big orders can wait for your OK.") },
      { t: tr("Website orders"), soon: tr("Connect your website to Docket, so the orders placed there show up next to your chat orders.") },
      { t: tr("Reports"), soon: tr("Which products sell best, which earn you the least, and why customers didn't buy.") },
    ] },
  ];
  return (
    <section id="features" className={section}>
      <div className={wrap}>
        <SectionHead page={page} title={tr("What Docket does for you.")} lede={tr("For any shop that takes custom orders on chat: bakers, printers, gift shops, decorators and more.")} />
        <div className="divide-y divide-line border-y border-line">
          {groups.map(({ g, items }) => (
            <div key={g} className="grid gap-x-10 gap-y-5 py-8 sm:py-10 lg:grid-cols-[240px_1fr]">
              <h3 className="font-display text-[24px] font-medium leading-tight tracking-[-0.02em]">{g}</h3>
              <dl className="divide-y divide-line-2">
                {items.map((x) => (
                  <div key={x.t} className="grid gap-x-8 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[210px_1fr]">
                    <dt className="text-[16px] font-semibold leading-snug">{x.t}</dt>
                    <dd className="text-[15px] leading-relaxed text-ink-2">{x.d}{x.soon && <span className={cx("block text-ink-3", x.d && "mt-1")}><span className="font-medium">{tr("Coming soon:")}</span> {x.soon}</span>}</dd>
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
  const tr = siteTr();
  return (
    <section id="control" className={section}>
      <div className={wrap}>
        <SectionHead title={tr("You choose how much Docket does.")} lede={tr("Start with approving every message. Let it do more when you're ready. You can stop it or reply yourself at any time.")} />
        <table className="w-full table-fixed border-collapse text-left text-[12px] break-words sm:text-[16px]">
          <caption className="sr-only">{tr("What Docket does on its own in each mode")}</caption>
          <thead>
            <tr className="border-b border-ink align-bottom">
              <td className="w-[31%] sm:w-[40%]" />
              {MODES.map((m) => (
                <th key={m.name} scope="col" className="py-4 pl-2 font-normal sm:pl-3">
                  <span className="block font-display text-[15px] font-medium tracking-[-0.02em] sm:text-[22px]">{tr(m.name)}</span>
                  <span className="mt-0.5 hidden text-[14px] text-ink-3 sm:block">{tr(m.desc)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CAPS.map(([cap, ...v]) => (
              <tr key={cap} className="border-b border-line">
                <th scope="row" className="py-4 pr-2 font-normal leading-snug">{tr(cap)}</th>
                {v.map((x, i) => <td key={i} className={cx("py-4 pl-2 leading-snug sm:pl-3", WHO[x][1])}>{tr(WHO[x][0])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-10 grid gap-x-12 gap-y-6 text-[16px] leading-relaxed text-ink-2 md:grid-cols-2">
          <p><b className="font-medium text-ink">{tr("AI does the reading.")}</b>{" "}{tr("It understands the message, finds what's missing and writes the reply.")}</p>
          <p><b className="font-medium text-ink">{tr("Your rules set the price.")}</b>{" "}{tr("AI never makes up prices, discounts or dates, and it can't mark an order as paid.")}</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- the first shop ---------- */
export function FirstShop() {
  const tr = siteTr();
  const rows = [
    [tr("Before we can price it"), tr("We need the occasion, the budget and a little about the person. Docket asks for whatever the customer hasn't said yet.")],
    [tr("The price"), tr("It comes from our own box list, with our costs counted in. We don't have to work it out again for every chat.")],
    [tr("Before we can pack it"), tr("Names, photos, the address and the date sit with the order, not somewhere up in the chat.")],
    [tr("Getting it out on time"), tr("Once the customer says yes, there's a to-do list counted back from the delivery date.")],
  ];
  return (
    <section className="border-y border-line py-16 sm:py-24">
      <div className={cx(wrap, "grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.3fr]")}>
        <div>
          <h2 className="font-display text-[clamp(30px,4.2vw,46px)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">{tr("The first shop on Docket is Tadaa, our own.")}</h2>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-ink-2">{tr("Tadaa makes gift boxes, mystery boxes and photo magazines to order, and ships them across India. No two orders are the same, so every one starts as a chat. That's why we use Docket for it.")}</p>
          <a href="https://tadaa.co.in" target="_blank" rel="noopener" className="mt-4 inline-block py-2 text-[16px] font-medium underline decoration-accent underline-offset-4">{tr("Visit tadaa.co.in")}</a>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {rows.map(([t, d]) => <div key={t} className="gap-6 py-5 sm:grid sm:grid-cols-[180px_1fr]"><dt className="text-[17px] font-medium leading-snug">{t}</dt><dd className="mt-1 text-[16px] leading-relaxed text-ink-2 sm:mt-0">{d}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}

/* ---------- pricing ---------- */
export function Pricing({ page }: { page?: boolean }) {
  const tr = siteTr();
  const plans = [
    { n: "Starter", p: "999", for: tr("For people selling on their own"), f: [tr("WhatsApp inbox"), tr("Orders filled in from chats"), tr("Price list"), tr("Basic order tracking")] },
    { n: "Growth", p: "2,499", for: tr("For busy shops"), f: [tr("Everything in Starter"), tr("AI replies & voice notes"), tr("Prices with a profit check"), tr("Instagram DMs") + "*"], hl: true },
    { n: "Pro", p: "4,999", for: tr("For growing teams"), f: [tr("Everything in Growth"), tr("Autopilot mode"), tr("Payment links") + "*", tr("More users and reports") + "*"] },
    { n: "Business", p: "9,999+", for: tr("For large shops"), f: [tr("Everything in Pro"), tr("Steps made for your shop") + "*", tr("Links to your other apps") + "*", tr("Higher usage limits")] },
  ];
  return (
    <section id="pricing" className={section}>
      <div className={wrap}>
        <SectionHead center page={page} title={tr("Simple monthly prices.")} lede={tr("It's free for shops that join our pilot.")} />
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div key={p.n} className={cx("flex flex-col p-6 lg:p-7", p.hl ? "bg-ink text-white" : "bg-surface")}>
              <h3 className="font-display text-[20px] font-medium">{p.n}</h3>
              <p className={cx("mt-1 text-[13.5px]", p.hl ? "text-white/70" : "text-ink-3")}>{p.for}</p>
              <p className="mt-6 font-display text-[38px] font-medium leading-none tracking-[-0.04em] tabular-nums">₹{p.p}<span className={cx("ml-1 font-sans text-[14px] font-normal tracking-normal", p.hl ? "text-white/70" : "text-ink-3")}>{tr("/month")}</span></p>
              <ul className={cx("mt-6 flex-1 divide-y border-t text-[14px]", p.hl ? "divide-white/15 border-white/15" : "divide-line-2 border-line-2")}>
                {/* A star marks what isn't built yet. */}
                {p.f.map((x) => <li key={x} className="py-2.5">{x.replace("*", "")}{x.endsWith("*") && <Soon dark={p.hl} />}</li>)}
              </ul>
              <SiteLink href="/waitlist" className={cx(btn.base, btn.md, "mt-6", p.hl ? "bg-white text-ink hover:bg-bg-2" : btn.ghost)}>{p.n === "Business" ? tr("Talk to us") : tr("Join the pilot")}</SiteLink>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-[13px] text-ink-3">{tr("These prices may change. WhatsApp message charges and very high AI use may cost extra.")}</p>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
export function Faq({ page }: { page?: boolean }) {
  const tr = siteTr();
  const qs = [
    [tr("Do my customers need to download anything?"), tr("No. They keep using WhatsApp as they do today. Instagram and email are coming soon. If you send a link to the price, it opens in any browser with no login.")],
    [tr("Can I connect my WhatsApp number today?"), tr("Yes, but for now we set up each shop by hand, through the pilot. Meta is checking our business first, and then has to approve Docket as a Tech Provider. After that, any shop will be able to connect its own number.")],
    [tr("Can it manage orders from my website?"), tr("Not yet, but we plan to add it. You'll be able to connect your website to Docket, so its orders show up in the same place as your WhatsApp orders. If you need this, tell us when you join.")],
    [tr("Will the AI send messages without me knowing?"), tr("Only if you let it. Docket starts in Copilot mode, where nothing is sent until you tap send. You can let it do more later, and stop it or reply yourself at any time.")],
    [tr("What happens when it isn't sure?"), tr("It checks again with a second AI. If it still isn't sure, it stops and tells you why. It also stops for complaints, refunds, payment messages and delivery dates that look wrong.")],
    [tr("Can I keep my existing WhatsApp Business number?"), tr("Docket uses Meta's official WhatsApp Business service. Some accounts can keep using the WhatsApp Business app with the same number. We'll check yours with you when you join. You can also start with a separate test number.")],
    [tr("Which languages does it understand?"), tr("English, Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi and Odia. It also understands voice notes, mixed languages and Indian languages typed in English letters. It replies in the language your customer used.")],
    [tr("How does it know my prices?"), tr("You add your price list once. Take a photo of it, upload a spreadsheet or type it in. Docket finds the right items and adds up the total from your prices. AI never makes up a price.")],
    [tr("Is my customer data safe?"), tr("Yes. Each shop's data is kept separate, and customers never see your costs or profit. If you turn AI on, Sarvam AI reads the chats, but we don't send it your customers' names or phone numbers from their contact details. We never sell your data.")],
  ];
  return (
    <section id="faq" className={section}>
      <div className={cx(wrap, "grid gap-x-12 lg:grid-cols-[1fr_1.7fr]")}>
        <div>
          <SectionHead page={page} title={tr("Common questions")} lede={rich(tr("Something else? <a>Write to us</a> and we'll reply by email."), { a: (t) => <SiteLink href="/contact" className="font-semibold text-ink underline decoration-accent underline-offset-4">{t}</SiteLink> })} />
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
  const tr = siteTr();
  const H = page ? "h1" : "h2";
  return (
    <section id="waitlist" className="scroll-mt-20 pb-20 pt-10">
      <div className={wrap}>
        <div className="relative rounded-[28px] bg-accent px-5 py-14 text-center sm:px-12 sm:py-20">
          <H className="mx-auto max-w-2xl font-display text-[clamp(32px,4.6vw,52px)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">{tr("Try Docket with your shop.")}</H>
          <p className="mx-auto mt-5 max-w-xl text-[18px] text-pretty">{tr("We're starting with a small group of shops that take custom orders on chat. Leave your details and we'll get in touch.")}</p>
          <Waitlist />
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const tr = siteTr();
  const cols: { title: string; links: [string, string][] }[] = [
    { title: tr("Product"), links: [["/product", tr("Product tour")], ["/how-it-works", tr("How it works")], ["/features", tr("Features")], ["/demo", tr("Live demo")], ["/try", tr("Quote calculator")], ["/pricing", tr("Pricing")], ["/faq", tr("FAQ")]] },
    { title: tr("Company"), links: [["/contact", tr("Contact")], ["/waitlist", tr("Join the waitlist")]] },
    { title: tr("Legal"), links: [["/privacy", tr("Privacy policy")], ["/terms", tr("Terms of service")], ["/refunds", tr("Cancellations & refunds")], ["/data-deletion", tr("Data deletion")]] },
  ];
  return (
    <footer className="border-t border-line pb-10 pt-14">
      <div className={cx(wrap, "grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
        <div className="col-span-2 lg:col-span-1">
          <Logo size={24} />
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-ink-3">{tr("From chat to checkout. The smarter way to manage orders.")}</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-[14px] font-medium text-ink-3">{c.title}</p>
            <ul className="mt-1 text-[15px]">
              {c.links.map(([href, label]) => (
                <li key={href}><SiteLink href={href} className="inline-block py-[11px] text-ink-2 hover:text-ink">{label}</SiteLink></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={cx(wrap, "mt-10 flex flex-col justify-between gap-2 border-t border-line pt-6 text-[13px] text-ink-3 sm:flex-row")}>
        <span>{`© 2026 ${SITE.legalName}, ${tr("made in India")}`}</span>
        <span>{tr("WhatsApp and Instagram are trademarks of Meta Platforms, Inc. Docket is not affiliated with Meta.")}</span>
      </div>
    </footer>
  );
}
