import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountForm } from "@/components/app/AccountForm";
import { FormSkeleton } from "@/components/app/Skeleton";
import { Logo } from "@/components/Logo";
import { setupOpen } from "@/server/setup";

export const metadata: Metadata = { title: "Set up · Docket", robots: { index: false } };

async function Form() {
  await connection();
  if (!(await setupOpen())) redirect("/login");
  return (
    <AccountForm
      action="/api/setup"
      submit="Connect WhatsApp"
      fields={[
        { name: "code", label: "Setup code", hint: "DOCKET_SETUP_CODE in your .env file.", type: "password" },
        { name: "business", label: "Business name", autoComplete: "organization" },
        { name: "email", label: "Email", type: "email", autoComplete: "username" },
        { name: "password", label: "Choose a password", type: "password", hint: "At least 10 characters.", autoComplete: "new-password" },
        { name: "phoneNumberId", label: "Phone number ID", hint: "From Meta's API setup page, under the From number. It isn't the phone number." },
        { name: "wabaId", label: "WhatsApp Business Account ID", hint: "On the same page, next to the phone number ID." },
      ]}
    />
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-md px-5 py-10 sm:py-16">
      <Logo />
      <h1 className="mt-10 font-display text-[34px] font-medium leading-tight tracking-[-0.03em]">Set up Docket</h1>
      <p className="mt-3 text-[16px] leading-relaxed text-ink-2">Create your login and connect your WhatsApp number. This page works once, then closes.</p>
      <Suspense fallback={<FormSkeleton fields={6} />}><Form /></Suspense>
    </main>
  );
}
