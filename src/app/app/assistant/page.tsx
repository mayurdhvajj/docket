import { Suspense } from "react";
import { AssistantView } from "@/components/app/views/Assistant";

export const metadata = { title: "Assistant · Docket" };

export default function Page() {
  return (
    <Suspense>
      <AssistantView />
    </Suspense>
  );
}
