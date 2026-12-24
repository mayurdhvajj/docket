import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/app/AccountForm";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Log in · Docket", robots: { index: false } };

export default function Page() {
  return (
    <main className="mx-auto max-w-md px-5 py-10 sm:py-20">
      <Logo />
      <h1 className="mt-10 font-display text-[34px] font-medium leading-tight tracking-[-0.03em]">Log in</h1>
      <AccountForm
        action="/api/auth/login"
        submit="Log in"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "username" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      <p className="mt-8 text-[15px] text-ink-2">Just looking? <Link href="/demo" className="font-medium text-ink underline decoration-accent underline-offset-4">Try the live demo</Link>, no login needed.</p>
    </main>
  );
}
