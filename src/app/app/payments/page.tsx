import { Suspense } from "react";
import { PaymentsView } from "@/components/app/views/Payments";

export const metadata = { title: "Payments · Docket" };

export default function Page() {
  return (
    <Suspense>
      <PaymentsView />
    </Suspense>
  );
}
