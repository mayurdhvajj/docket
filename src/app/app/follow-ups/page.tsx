import { Suspense } from "react";
import { FollowUpsView } from "@/components/app/views/FollowUps";

export const metadata = { title: "Follow-ups · Docket" };

export default function Page() {
  return (
    <Suspense>
      <FollowUpsView />
    </Suspense>
  );
}
