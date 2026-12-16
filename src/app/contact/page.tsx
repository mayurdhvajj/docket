import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Rocket } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { SITE, waLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact · Docket", description: "Get in touch with the Docket team." };

export default function Page() {
  const wa = waLink("Hi Docket! I'd like to know more.");
  const cards = [
    ...(SITE.email ? [{ icon: Mail, t: "Email", d: SITE.email, href: `mailto:${SITE.email}`, cta: "Write to us" }] : []),
    ...(wa ? [{ icon: MessageCircle, t: "WhatsApp", d: `+${SITE.phone}`, href: wa, cta: "Chat with us" }] : []),
    { icon: Rocket, t: "Try Docket", d: "Join the pilot and we'll set it up with you.", href: "/waitlist", cta: "Join the waitlist" },
  ];
  return (
    <PageShell narrow={false} eyebrow="Contact" title={<>Talk to a <span className="font-serif font-normal italic text-accent">real person.</span></>} lede="Questions about Docket, the pilot, pricing or your data? We usually reply within one working day.">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <a key={c.t} href={c.href} className="group rounded-3xl border border-line bg-surface p-6 transition hover:-translate-y-0.5 hover:shadow-card">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-accent-ink"><c.icon size={19} /></span>
            <p className="mt-5 font-display text-[20px] font-semibold">{c.t}</p>
            <p className="mt-1 break-words text-[14.5px] text-ink-3">{c.d}</p>
            <p className="mt-4 text-[14px] font-semibold text-accent-ink group-hover:underline">{c.cta} →</p>
          </a>
        ))}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-line bg-surface p-6">
          <p className="flex items-center gap-2 font-semibold"><MapPin size={16} className="text-accent" /> Business details</p>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
            {SITE.legalName}
            <br />{SITE.address || SITE.city}
          </p>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6">
          <p className="font-semibold">Privacy &amp; data requests</p>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">To access, correct or delete your data, see <Link href="/data-deletion" className="font-medium text-ink underline decoration-accent underline-offset-4">how to delete your data</Link> or email {SITE.email}.</p>
        </div>
      </div>
    </PageShell>
  );
}
