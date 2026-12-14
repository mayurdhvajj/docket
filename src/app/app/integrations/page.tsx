import { Suspense } from "react";
import { LiveIntegrationsView } from "@/components/app/views/LiveIntegrations";

export const metadata = { title: "Integrations & setup · Docket" };

export default function Page() {
  return (
    <Suspense>
      <LiveIntegrationsView />
    </Suspense>
  );
}
