import { Dashboard } from "@/components/dashboard/Dashboard";
import type { View } from "@/components/dashboard/data";
import { ScaledFrame } from "@/components/ScaledFrame";

export default function DashboardPreview(p: { view: View; onViewChange: (v: View) => void }) {
  return (
    <ScaledFrame width={1280} height={780} phone={0.55} skip={212}>
      <Dashboard {...p} className="h-[780px] w-[1280px]" />
    </ScaledFrame>
  );
}
