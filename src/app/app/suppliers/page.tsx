import { Suspense } from "react";
import { SuppliersView } from "@/components/app/views/Suppliers";

export const metadata = { title: "Suppliers · Docket" };

export default function Page() {
  return (
    <Suspense>
      <SuppliersView />
    </Suspense>
  );
}
