import { Suspense } from "react";
import { EnquiriesView } from "@/components/app/views/Enquiries";

export const metadata = { title: "Enquiries · Docket" };

export default function Page() {
  return (
    <Suspense>
      <EnquiriesView />
    </Suspense>
  );
}
