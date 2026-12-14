import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { SignupForm } from "@/components/site/SignupForm";

export const metadata: Metadata = {
  title: "Sign up · Docket",
  description: "Create your Docket workspace: AI that turns WhatsApp, Instagram and email chats into priced, trackable custom orders.",
};

export default function Page() {
  return (
    <PageShell narrow={false} eyebrow="Get started" title={<>Set up Docket for <span className="font-serif font-normal italic text-accent">your business.</span></>} lede="Tell us about your business. We set up every pilot workspace with you on a short WhatsApp call, connect your number and import your catalogue.">
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <SignupForm />
        <aside className="space-y-4">
          {[
            { icon: Sparkles, t: "Free during the pilot", d: "No card needed. Pricing starts only when you decide Docket is worth it." },
            { icon: MessageCircle, t: "We connect it with you", d: "Your WhatsApp Business number and Instagram, through Meta's official API." },
            { icon: ShieldCheck, t: "You stay in control", d: "Every reply waits for your approval until you choose to let Docket handle more." },
            { icon: CheckCircle2, t: "Your data stays yours", d: "Costs and margins are never shown to customers. We never sell your data." },
          ].map((x) => (
            <div key={x.t} className="flex gap-3.5 rounded-2xl border border-line bg-surface p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink"><x.icon size={18} /></span>
              <div>
                <p className="font-semibold">{x.t}</p>
                <p className="mt-0.5 text-[14px] leading-relaxed text-ink-3">{x.d}</p>
              </div>
            </div>
          ))}
          <p className="px-1 text-[14px] text-ink-3">Already have a workspace? <Link href="/login" className="font-semibold text-ink underline decoration-accent underline-offset-4">Log in</Link></p>
        </aside>
      </div>
    </PageShell>
  );
}
