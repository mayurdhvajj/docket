import type { Metadata } from "next";
import { SiteLink } from "@/components/landing/SiteLink";
import { rich } from "@/lib/rich";
import { AccountForm } from "@/components/app/AccountForm";
import { Logo } from "@/components/Logo";
import { siteTr } from "@/server/site";

export const metadata: Metadata = { title: "Log in · Docket", robots: { index: false } };

export default function Page() {
  const tr = siteTr();
  return (
    <main className="mx-auto max-w-md px-5 py-10 sm:py-20">
      <Logo />
      <h1 className="mt-10 font-display text-[34px] font-medium leading-tight tracking-[-0.03em]">{tr("Log in")}</h1>
      <AccountForm
        action="/api/auth/login"
        submit={tr("Log in")}
        fields={[
          { name: "email", label: tr("Email"), type: "email", autoComplete: "username" },
          { name: "password", label: tr("Password"), type: "password", autoComplete: "current-password" },
        ]}
      />
      <p className="mt-8 text-[15px] text-ink-2">{rich(tr("Just looking? <a>Try the live demo</a>, no login needed."), { a: (t) => <SiteLink href="/demo" className="font-medium text-ink underline decoration-accent underline-offset-4">{t}</SiteLink> })}</p>
    </main>
  );
}
