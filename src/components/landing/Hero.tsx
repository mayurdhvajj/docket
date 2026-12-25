import Link from "next/link";
import { ChannelBadge } from "@/components/ChannelBadge";
import { Soon } from "./ui";
import { btn, cx, wrap } from "./styles";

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
  return (
    <figure>
      <div className="grid gap-8 rounded-[28px] bg-accent p-4 sm:p-8 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-12 lg:p-12">
        <div className="flex flex-col gap-3">
          <Bubble>Hi! Need 28 T-shirts for our cricket team, logo on the front and each player&apos;s name on the back. Budget up to 5000 🙏</Bubble>
          <Bubble out>Sounds great, we can do that within your budget! When do you need them, where should we deliver, and what&apos;s the size split?</Bubble>
          <Bubble>
            <span className="mb-1 block text-[13px] text-ink-3">Voice note, 0:14</span>
            “Before the 25th, to the club. Ten medium, twelve large, six XL…”
          </Bubble>
          <Bubble out>28 team tees, logo front, names back, packed per player. <b className="font-semibold">₹4,999</b> incl. shipping 👕</Bubble>
        </div>

        <div className="slip bg-white px-5 py-7 sm:px-7 sm:py-8">
          <div className="flex items-baseline justify-between">
            <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">Order #1042</p>
            <p className="text-[14px] text-ink-3">Arjun K.</p>
          </div>
          <dl className="mt-4 border-t border-dashed border-ink/25 pt-2 text-[14.5px]">
            {ROWS.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-[7px]">
                <dt className="text-ink-3">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <dl className="mt-2 border-t border-dashed border-ink/25 pt-3 text-[14.5px] tabular-nums">
            <div className="flex justify-between py-1"><dt className="text-ink-3">Your cost</dt><dd>₹3,930</dd></div>
            <div className="flex justify-between py-1"><dt className="text-ink-3">Price</dt><dd>₹4,999</dd></div>
            <div className="mt-1 flex items-baseline justify-between">
              <dt className="font-medium">Your profit</dt>
              <dd className="font-display text-[30px] font-semibold leading-tight tracking-[-0.03em] text-ok">21.4%</dd>
            </div>
            <div className="text-right text-[13px] text-ink-3">More than your 20% minimum</div>
          </dl>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-[13.5px] text-ink-3">An example order. Prices are worked out from your own price list, never guessed by AI.</figcaption>
    </figure>
  );
}

export function Hero() {
  return (
    <section className="pb-10 pt-14 sm:pt-20">
      <div className={wrap}>
        <div className="mx-auto max-w-5xl text-center">
          <h1 className="font-display text-[clamp(36px,5.6vw,64px)] font-medium leading-[1.02] tracking-[-0.04em] text-balance">
            <span className="block text-balance">From chat to checkout.</span>{" "}
            <span className="block text-balance">The smarter way to manage orders.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-[18px] leading-relaxed text-ink-2 text-pretty sm:text-[19px]">
            Docket helps small shops that take custom orders on WhatsApp and Instagram. It reads your customer&apos;s messages, works out the price and keeps track of the order until it&apos;s delivered.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/demo" className={cx(btn.base, btn.primary, btn.lg)}>Try the live demo</Link>
            <Link href="/waitlist" className={cx(btn.base, btn.ghost, btn.lg)}>Join the pilot</Link>
          </div>
        </div>
        <div className="mt-12 sm:mt-16"><Demo /></div>
        <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[15px] text-ink-2">
          <li className="flex items-center gap-2"><ChannelBadge ch="whatsapp" size={20} />WhatsApp Business</li>
          <li className="flex items-center gap-2"><ChannelBadge ch="instagram" size={20} /><span>Instagram DMs<Soon /></span></li>
          <li className="flex items-center gap-2"><ChannelBadge ch="email" size={20} /><span>Email<Soon /></span></li>
          <li className="flex items-center gap-2"><ChannelBadge ch="website" size={20} /><span>Your website<Soon /></span></li>
        </ul>
      </div>
    </section>
  );
}
