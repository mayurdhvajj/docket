"use client";

import { CreditCard, FileSpreadsheet, Mail, Truck } from "lucide-react";
import { useStore } from "@/lib/store";
import { Page } from "../Shell";
import { ChannelBadge, PageHeader, Panel, Tag } from "../ui";

const LIVE: { id: "whatsapp" | "instagram"; how: string[] }[] = [
  {
    id: "whatsapp",
    how: [
      "Connects your WhatsApp Business number through Meta's official Cloud API.",
      "Messages arrive in the inbox within seconds; replies you approve are sent from your number.",
      "After 24 hours without a customer message, WhatsApp only allows approved template messages.",
    ],
  },
  {
    id: "instagram",
    how: ["Connects a professional Instagram account.", "DMs arrive in the same inbox, and replies go back as Instagram messages."],
  },
];

const PLANNED: { name: string; detail: string; icon: React.ReactNode }[] = [
  { name: "Razorpay", detail: "Payment links that confirm themselves when paid", icon: <CreditCard size={16} /> },
  { name: "Shiprocket", detail: "Shipping labels and tracking updates", icon: <Truck size={16} /> },
  { name: "Email enquiries", detail: "Corporate briefs sent by email", icon: <Mail size={16} /> },
  { name: "Google Sheets", detail: "Sync your catalogue from a sheet", icon: <FileSpreadsheet size={16} /> },
];

export function IntegrationsView() {
  const s = useStore();

  return (
    <Page>
      <PageHeader title="Integrations" sub="Where your customers already message you." />
      <section>
        <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Channels</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {LIVE.map(({ id, how }) => {
            const i = s.integrations.find((x) => x.id === id);
            return (
              <Panel key={id} className="p-4">
                <div className="flex items-start gap-3">
                  <ChannelBadge ch={id} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold">{i?.name ?? (id === "whatsapp" ? "WhatsApp Business" : "Instagram")}</p>
                    <p className="text-[12px] text-ink-3">{i?.detail}</p>
                  </div>
                  <Tag tone={i?.status === "connected" ? "ok" : "neutral"}>{i?.status === "connected" ? "Connected" : "Not connected"}</Tag>
                </div>
                <ul className="mt-3 space-y-1.5 text-[12.5px] text-ink-2">
                  {how.map((h) => <li key={h} className="rounded-lg bg-bg-2 px-3 py-2">{h}</li>)}
                </ul>
              </Panel>
            );
          })}
        </div>
        <p className="mt-2 text-[11.5px] text-ink-3">Demo: these show a sample business. In your own workspace you connect your real number and account.</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Planned</h2>
        <Panel>
          <ul className="divide-y divide-line-2">
            {PLANNED.map((p) => (
              <li key={p.name} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-bg-2 text-ink-3">{p.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">{p.name}</p>
                  <p className="text-[12px] text-ink-3">{p.detail}</p>
                </div>
                <Tag tone="neutral">Not available yet</Tag>
              </li>
            ))}
          </ul>
        </Panel>
      </section>
    </Page>
  );
}
