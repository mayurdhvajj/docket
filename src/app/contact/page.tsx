import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { rich } from "@/lib/rich";
import { sitePath } from "@/lib/tr";
import { siteTr } from "@/server/site";

export const metadata: Metadata = { title: "Contact · Docket", description: "Get in touch with the Docket team." };

export default function Page() {
  const tr = siteTr();
  const cards = [
    { t: tr("Email"), d: tr("Opens your email app, ready to write to us."), href: "/email", cta: tr("Write to us") },
    { t: tr("Live demo"), d: tr("Order from a sample shop and watch Docket work."), href: "/demo", cta: tr("Try the demo") },
    { t: tr("Try Docket"), d: tr("Join the pilot and we'll set it up with you."), href: "/waitlist", cta: tr("Join the waitlist") },
  ];
  return (
    <PageShell narrow={false} eyebrow={tr("Contact")} title={tr("Talk to a real person.")} lede={tr("Questions about Docket, the pilot, pricing or your data? We usually reply within one working day.")}>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <a key={c.t} href={sitePath(tr.lang, c.href)} className="group rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-ink/30">
            <p className="font-display text-[20px] font-medium">{c.t}</p>
            <p className="mt-1 break-words text-[14.5px] text-ink-3">{c.d}</p>
            <p className="mt-4 text-[14px] font-semibold text-accent-ink group-hover:underline">{c.cta}</p>
          </a>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- /email opens the email app, it isn't a page */}
      <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-ink-2">{rich(tr("To access, correct or delete your data, <a>email us a data request</a> or see <b>how to delete your data</b>."), { a: (t) => <a href="/email?about=data" className="font-medium text-ink underline decoration-accent underline-offset-4">{t}</a>, b: (t) => <Link href="/data-deletion" className="font-medium text-ink underline decoration-accent underline-offset-4">{t}</Link> })}</p>
    </PageShell>
  );
}
