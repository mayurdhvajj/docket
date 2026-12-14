import { Suspense } from "react";
import { AnalyticsView } from "@/components/app/views/Analytics";

export const metadata = { title: "Analytics · Docket" };

export default function Page() {
  return (
    <Suspense>
      <AnalyticsView />
    </Suspense>
  );
}
