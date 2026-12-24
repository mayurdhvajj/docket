import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";

export const metadata: Metadata = { title: "Contact · Docket", description: "Get in touch with the Docket team." };

export default function Page() {
  const cards = [
    { t: "Email", d: "Opens your email app, ready to write to us.", href: "/email", cta: "Write to us" },
    { t: "Live demo", d: "Order from a sample shop and watch Docket work.", href: "/demo", cta: "Try the demo" },
    { t: "Try Docket", d: "Join the pilot and we'll set it up with you.", href: "/waitlist", cta: "Join the waitlist" },
  ];
  return (
    <PageShell narrow={false} eyebrow="Contact" title="Talk to a real person." lede="Questions about Docket, the pilot, pricing or your data? We usually reply within one working day.">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <a key={c.t} href={c.href} className="group rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-ink/30">
            <p className="font-display text-[20px] font-medium">{c.t}</p>
            <p className="mt-1 break-words text-[14.5px] text-ink-3">{c.d}</p>
            <p className="mt-4 text-[14px] font-semibold text-accent-ink group-hover:underline">{c.cta}</p>
          </a>
        ))}
      </div>
      <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-ink-2">To access, correct or delete your data, <a href="/email?about=data" className="font-medium text-ink underline decoration-accent underline-offset-4">email us a data request</a> or see <Link href="/data-deletion" className="font-medium text-ink underline decoration-accent underline-offset-4">how to delete your data</Link>.</p>
    </PageShell>
  );
}
