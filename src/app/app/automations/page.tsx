import { Suspense } from "react";
import { AutomationsView } from "@/components/app/views/Automations";

export const metadata = { title: "Automations · Docket" };

export default function Page() {
  return (
    <Suspense>
      <AutomationsView />
    </Suspense>
  );
}
