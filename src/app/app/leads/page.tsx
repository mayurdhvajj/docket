import { Suspense } from "react";
import { LeadsView } from "@/components/app/views/Leads";

export const metadata = { title: "Sign-ups · Docket" };

export default function Page() {
  return (
    <Suspense>
      <LeadsView />
    </Suspense>
  );
}
