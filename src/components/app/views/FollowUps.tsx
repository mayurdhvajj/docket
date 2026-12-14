"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeIndianRupee, Camera, Clock, MessageCircleQuestion, PackageX, Send, Star, Truck, X } from "lucide-react";
import { useStore, base } from "@/lib/store";
import { followUpAction } from "@/lib/actions";
import { computeFollowUps, type FollowUp } from "@/lib/engine/followups";
import { LANG_LABEL } from "@/lib/engine/replies";
import { cx, plural } from "@/lib/format";
import { fmtTime } from "@/lib/dates";
import { Page } from "../Shell";
import { Button, Empty, PageHeader, Panel, Segmented, Tag, Textarea, toast } from "../ui";

const KIND: Record<FollowUp["kind"], { label: string; icon: typeof Clock }> = {
  quote_no_reply: { label: "Quote, no reply", icon: MessageCircleQuestion },
  approved_unpaid: { label: "Approved, unpaid", icon: BadgeIndianRupee },
  photos_missing: { label: "Photos missing", icon: Camera },
  supplier_unconfirmed: { label: "Supplier unconfirmed", icon: PackageX },
  shipment_delayed: { label: "Shipment delayed", icon: Truck },
  feedback: { label: "Ask for feedback", icon: Star },
  details_missing: { label: "Details missing", icon: Clock },
};

export function FollowUpsView() {
  const s = useStore();
  const list = useMemo(() => computeFollowUps(s), [s]);
  const [filter, setFilter] = useState<"all" | "customers" | "suppliers">("all");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const shown = list.filter((f) => filter === "all" || (filter === "suppliers" ? f.kind === "supplier_unconfirmed" : f.kind !== "supplier_unconfirmed"));
  const handled = s.followUps.slice().reverse();

  return (
    <Page>
      <PageHeader
        title="Follow-ups"
        sub="Docket watches every conversation and order, then drafts the nudge in the customer's language. You approve, or let Autopilot send."
        actions={<Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: `All ${list.length}` }, { value: "customers", label: "Customers" }, { value: "suppliers", label: "Suppliers" }]} />}
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          {shown.map((f) => {
            const K = KIND[f.kind];
            const text = edits[f.key] ?? f.draft;
            return (
              <Panel key={f.key} className="p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", f.priority === "high" ? "bg-bad-soft text-bad" : f.priority === "medium" ? "bg-warn-soft text-warn" : "bg-bg-2 text-ink-2")}><K.icon size={16} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold">{f.who}</p>
                      <Tag tone={f.priority === "high" ? "bad" : f.priority === "medium" ? "warn" : "neutral"}>{K.label}</Tag>
                      {f.ageDays > 0 && <span className="text-[11.5px] text-ink-3">{plural(f.ageDays, "day")} waiting</span>}
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-ink-2">{f.detail}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {f.orderId && <Link href={`${base()}/orders?o=${encodeURIComponent(f.orderId)}`}><Button size="sm" variant="subtle">{f.orderId}</Button></Link>}
                    {f.convId && <Link href={`${base()}/inbox?c=${f.convId}`}><Button size="sm" variant="subtle">Chat</Button></Link>}
                  </div>
                </div>
                <div className="mt-3 rounded-xl bg-wa/60 p-3">
                  <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink-3">Draft · {f.kind === "supplier_unconfirmed" ? "WhatsApp to supplier" : LANG_LABEL[f.lang]}</p>
                  <Textarea value={text} onChange={(e) => setEdits({ ...edits, [f.key]: e.target.value })} rows={2} className="border-transparent bg-white" aria-label={`Follow-up draft for ${f.who}`} />
                </div>
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => { followUpAction(f.key, "dismissed"); toast("Dismissed"); }}><X size={13} /> Dismiss</Button>
                  <Button size="sm" variant="ghost" onClick={() => { followUpAction(f.key, "snoozed"); toast("Snoozed until tomorrow"); }}><Clock size={13} /> Snooze</Button>
                  <Button size="sm" variant="accent" onClick={() => { followUpAction(f.key, "sent", { convId: f.convId, text }); toast(`Sent to ${f.who}`, "ok"); }}><Send size={13} /> Send</Button>
                </div>
              </Panel>
            );
          })}
          {!shown.length && <Empty title="You're all caught up" sub="New follow-ups appear when quotes go quiet, payments are pending, photos are missing, suppliers haven't confirmed or deliveries need feedback." />}
        </div>
        <div className="space-y-4">
          <Panel className="p-4">
            <p className="text-[13px] font-semibold">What Docket watches</p>
            <ul className="mt-2 space-y-1.5 text-[12.5px] text-ink-2">
              {Object.values(KIND).map((k) => <li key={k.label} className="flex items-center gap-2"><k.icon size={13} className="text-ink-3" />{k.label}</li>)}
            </ul>
            <p className="mt-3 text-[11.5px] text-ink-3">In Autopilot, low-risk nudges send automatically within your business hours. Payment and refund messages always follow your rules.</p>
          </Panel>
          <Panel className="p-4">
            <p className="text-[13px] font-semibold">Handled</p>
            <ul className="mt-2 space-y-1.5 text-[12px]">
              {handled.slice(0, 10).map((h) => (
                <li key={h.key + h.at} className="flex justify-between gap-2"><span className="truncate text-ink-2">{h.key.replace(/^\w+:/, "")}</span><span className="shrink-0 text-ink-3">{h.status} · {fmtTime(h.at)}</span></li>
              ))}
              {!handled.length && <li className="text-ink-3">Nothing yet.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </Page>
  );
}
