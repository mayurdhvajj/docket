import { Suspense } from "react";
import { InboxView } from "@/components/app/views/Inbox";

export const metadata = { title: "Inbox · Docket" };

export default function Page() {
  return (
    <Suspense>
      <InboxView />
    </Suspense>
  );
}
