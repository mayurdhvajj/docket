import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in · Docket", robots: { index: false } };

export default function Page() {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
