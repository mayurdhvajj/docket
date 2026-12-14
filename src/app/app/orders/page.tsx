import { Suspense } from "react";
import { OrdersView } from "@/components/app/views/Orders";

export const metadata = { title: "Orders · Docket" };

export default function Page() {
  return (
    <Suspense>
      <OrdersView />
    </Suspense>
  );
}
