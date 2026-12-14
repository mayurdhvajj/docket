import { Suspense } from "react";
import { ProductionView } from "@/components/app/views/Production";

export const metadata = { title: "Production · Docket" };

export default function Page() {
  return (
    <Suspense>
      <ProductionView />
    </Suspense>
  );
}
