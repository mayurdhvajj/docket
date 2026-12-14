import { Suspense } from "react";
import { CatalogueView } from "@/components/app/views/Catalogue";

export const metadata = { title: "Catalogue · Docket" };

export default function Page() {
  return (
    <Suspense>
      <CatalogueView />
    </Suspense>
  );
}
