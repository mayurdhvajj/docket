import { Suspense } from "react";
import { QuotesView } from "@/components/app/views/Quotes";

export const metadata = { title: "Quotes · Docket" };

export default function Page() {
  return (
    <Suspense>
      <QuotesView />
    </Suspense>
  );
}
