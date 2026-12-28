import "./look.css";
import { LookSwitch } from "./LookSwitch";
import { SiteLink } from "./SiteLink";
import { ChannelBadge } from "@/components/ChannelBadge";
import { Soon } from "./ui";
import { btn, cx, wrap } from "./styles";
import { rich } from "@/lib/rich";
import { siteTr } from "@/server/site";

/* One order, from chat to slip. Static HTML: it is the first thing people see, so it paints with the page. */

const ROWS: [string, string][] = [
  ["Product", "Printed team T-shirts"],
  ["Quantity", "28 pieces"],
  ["Print", "Logo front, names back"],
  ["Sizes", "10 M, 12 L, 6 XL"],
  ["Deliver", "Club address, before 25 Dec"],
  ["Budget", "Up to ₹5,000"],
];

function Bubble({ out, children }: { out?: boolean; children: React.ReactNode }) {
  return (
    <div className={cx("max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-snug", out ? "self-end rounded-br-md bg-wa" : "self-start rounded-bl-md bg-white")}>
      {children}
    </div>
  );
}

function Demo() {
  const tr = siteTr();
  return (
    <figure>
      <div className="grid gap-8 rounded-[28px] bg-accent p-4 sm:p-8 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-12 lg:p-12">
        <div className="flex flex-col gap-3">
          <Bubble>{tr("Hi! Need 28 T-shirts for our cricket team, logo on the front and each player's name on the back. Budget up to 5000 🙏")}</Bubble>
          <Bubble out>{tr("Sounds great, we can do that within your budget! When do you need them, where should we deliver, and what's the size split?")}</Bubble>
          <Bubble>
            <span className="mb-1 block text-[13px] text-ink-3">{tr("Voice note, 0:14")}</span>{tr("“Before the 25th, to the club. Ten medium, twelve large, six XL…”")}</Bubble>
          <Bubble out>{rich(tr("28 team tees, logo front, names back, packed per player. <b>₹4,999</b> incl. shipping 👕"), { b: (t) => <b className="font-semibold">{t}</b> })}</Bubble>
        </div>

        <div className="slip bg-white px-5 py-7 sm:px-7 sm:py-8">
          <div className="flex items-baseline justify-between">
            <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">{tr("Order #1042")}</p>
            <p className="text-[14px] text-ink-3">Arjun K.</p>
          </div>
          <dl className="mt-4 border-t border-dashed border-ink/25 pt-2 text-[14.5px]">
            {ROWS.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-[7px]">
                <dt className="text-ink-3">{tr(k)}</dt>
                <dd className="text-right font-medium">{tr(v)}</dd>
              </div>
            ))}
          </dl>
          <dl className="mt-2 border-t border-dashed border-ink/25 pt-3 text-[14.5px] tabular-nums">
            <div className="flex justify-between py-1"><dt className="text-ink-3">{tr("Your cost")}</dt><dd>₹3,930</dd></div>
            <div className="flex justify-between py-1"><dt className="text-ink-3">{tr("Price")}</dt><dd>₹4,999</dd></div>
            <div className="mt-1 flex items-baseline justify-between">
              <dt className="font-medium">{tr("Your profit")}</dt>
              <dd className="font-display text-[30px] font-semibold leading-tight tracking-[-0.03em] text-ok">21.4%</dd>
            </div>
            <div className="text-right text-[13px] text-ink-3">{tr("More than your 20% minimum")}</div>
          </dl>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-[13.5px] text-ink-3">{tr("An example order. Prices are worked out from your own price list, never guessed by AI.")}</figcaption>
    </figure>
  );
}

export function Hero() {
  const tr = siteTr();
  return (
    <section className="pb-10 pt-6 sm:pt-8">
      <div className={wrap}>
        <div className="mb-8 flex justify-center sm:mb-12"><LookSwitch now="classic" /></div>
        <div className="mx-auto max-w-5xl text-center">
          <h1 className={cx("font-display font-semibold", tr.lang === "en" ? "text-[clamp(44px,9vw,108px)] leading-[1] tracking-[-0.045em]" : "text-[clamp(36px,7vw,84px)] leading-[1.2] tracking-[-0.02em]")}>
            <span className="block text-balance">{tr("Selling in DMs?")}</span>{" "}
            <span className="block text-balance text-accent">{tr("Try Docket.")}</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-[20px] leading-snug text-ink-2 text-balance sm:text-[24px]">{rich(tr("It takes the order, sends the price, tracks the payment and remembers the date. <b>You just pack.</b>"), { b: (t) => <b className="inline-block font-semibold text-ink">{t}</b> })}</p>
          <p className="mt-4 text-[16px] text-ink-3">{tr("AI-first order management. You decide how much it does alone.")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <SiteLink href="/demo" className={cx(btn.base, btn.primary, btn.lg)}>{tr("Try the live demo")}</SiteLink>
            <SiteLink href="/waitlist" className={cx(btn.base, btn.ghost, btn.lg)}>{tr("Join the pilot")}</SiteLink>
          </div>
          <p className="mt-3 text-[15px]"><SiteLink href="/demo#own" className="inline-block py-2 font-medium underline decoration-accent underline-offset-4">{tr("Or try it with a photo of your own price list")}</SiteLink></p>
        </div>
        <div className="mt-12 sm:mt-16"><Demo /></div>
        <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[15px] text-ink-2">
          <li className="flex items-center gap-2"><ChannelBadge ch="whatsapp" size={20} />{tr("WhatsApp Business")}</li>
          <li className="flex items-center gap-2"><ChannelBadge ch="instagram" size={20} />{tr("Instagram DMs")}</li>
          <li className="flex items-center gap-2"><ChannelBadge ch="email" size={20} /><span>{tr("Email")}<Soon /></span></li>
          <li className="flex items-center gap-2"><ChannelBadge ch="website" size={20} />{tr("Your website")}</li>
        </ul>
      </div>
    </section>
  );
}
