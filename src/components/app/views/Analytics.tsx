"use client";

import { useMemo, useState } from "react";
import { Lightbulb } from "lucide-react";
import { useStore } from "@/lib/store";
import { budgetBands, lostReasons, monthly, productMarginImpact, supplierStats } from "@/lib/engine/metrics";
import { inr, pct } from "@/lib/format";
import type { Channel } from "@/lib/types";
import { Page } from "../Shell";
import { BarChart, ChannelBadge, HBar, PageHeader, Panel, PanelHead, Segmented, Stat, Tag } from "../ui";

const kfmt = (v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : v >= 1000 ? `₹${Math.round(v / 1000)}k` : inr(v));

export function AnalyticsView() {
  const s = useStore();
  const [metric, setMetric] = useState<"revenue" | "profit" | "margin" | "orders">("revenue");
  const m = useMemo(() => monthly(s), [s]);
  const bands = useMemo(() => budgetBands(s.history), [s.history]);
  const lost = useMemo(() => lostReasons(s.history), [s.history]);
  const impact = useMemo(() => productMarginImpact(s), [s]);
  const sups = useMemo(() => supplierStats(s).sort((a, b) => b.supplier.onTimeRate - a.supplier.onTimeRate), [s]);

  const h = s.history;
  const conv = h.filter((x) => x.converted);
  const totals = {
    revenue: m.reduce((a, x) => a + x.revenue, 0),
    profit: m.reduce((a, x) => a + x.profit, 0),
    conversion: (conv.length / Math.max(1, h.length)) * 100,
    aov: conv.reduce((a, x) => a + x.price, 0) / Math.max(1, conv.length),
    prep: conv.reduce((a, x) => a + x.prepHours, 0) / Math.max(1, conv.length),
  };

  const byChannel = (["whatsapp", "instagram"] as Channel[]).map((c) => {
    const all = h.filter((x) => x.channel === c);
    const won = all.filter((x) => x.converted);
    return { c, total: all.length, won: won.length, revenue: won.reduce((a, x) => a + x.price, 0), rate: (won.length / Math.max(1, all.length)) * 100 };
  });
  const byOccasion = Object.entries(conv.reduce<Record<string, number>>((a, x) => ((a[x.occasion] = (a[x.occasion] ?? 0) + x.price), a), {})).sort((a, b) => b[1] - a[1]);
  const byStyle = (["romantic", "personalised", "premium", "fun", "corporate"] as const).map((st) => {
    const won = conv.filter((x) => x.style === st);
    return { st, count: won.length, margin: won.reduce((a, x) => a + (x.price - x.cost) / x.price, 0) / Math.max(1, won.length) * 100 };
  });
  const popular = Object.entries(conv.flatMap((x) => x.productIds).reduce<Record<string, number>>((a, id) => ((a[id] = (a[id] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const name = (id: string) => s.products.find((p) => p.id === id)?.name ?? id;
  const bestBand = [...bands].sort((a, b) => b.rate - a.rate)[0];
  const bestStyle = [...byStyle].filter((x) => x.st !== "corporate").sort((a, b) => b.margin - a.margin)[0];
  const priceLost = lost.find((l) => l.key === "price")!;

  const chartData = m.map((x) => ({
    label: x.label,
    value: metric === "revenue" ? x.revenue : metric === "profit" ? x.profit : metric === "margin" ? Math.round(x.margin * 10) / 10 : x.orders,
    sub: metric === "orders" ? `${x.enquiries} enquiries` : `${pct(x.margin)} margin`,
  }));

  return (
    <Page>
      <PageHeader title="Analytics" sub="Last 6 months · Jul–Dec 2026 · sample data" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Revenue" value={kfmt(totals.revenue)} />
        <Stat label="Gross profit" value={kfmt(totals.profit)} sub={pct((totals.profit / totals.revenue) * 100) + " margin"} tone="ok" />
        <Stat label="Enquiry → order" value={pct(totals.conversion, 0)} />
        <Stat label="Avg order value" value={inr(totals.aov)} />
        <Stat label="Orders" value={conv.length} sub={`from ${h.length} enquiries`} />
        <Stat label="Avg prep time" value={`${totals.prep.toFixed(1)}h`} sub="per order" />
      </div>

      <Panel className="mt-4 border-accent/30 bg-accent-soft/40 p-4">
        <p className="flex items-center gap-2 text-[13px] font-semibold"><Lightbulb size={15} className="text-accent" /> What your last 6 months show</p>
        <ul className="mt-2 grid gap-2 text-[12.5px] text-ink-2 md:grid-cols-3">
          <li><b className="text-ink">{bestBand.label}</b> converts best ({pct(bestBand.rate, 0)}). Lead with that range when customers are unsure.</li>
          <li><b className="text-ink">{priceLost.count} enquiries</b> were lost on price. Offering a smaller box before they go quiet may keep some of them.</li>
          <li><b className="text-ink capitalize">{bestStyle.st}</b> boxes earn the best margin ({pct(bestStyle.margin)}). {impact[0].product.name} has the thinnest margin, so swap it first.</li>
        </ul>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHead title="Monthly trend" right={<Segmented size="sm" value={metric} onChange={setMetric} options={[{ value: "revenue", label: "Revenue" }, { value: "profit", label: "Profit" }, { value: "margin", label: "Margin %" }, { value: "orders", label: "Orders" }]} />} />
          <div className="px-4 pb-3 pt-2"><BarChart label={`Monthly ${metric}`} data={chartData} format={metric === "margin" ? (v) => `${v}%` : metric === "orders" ? (v) => String(Math.round(v)) : kfmt} /></div>
        </Panel>
        <Panel>
          <PanelHead title="Why enquiries were lost" sub={`${h.filter((x) => !x.converted).length} lost of ${h.length}`} />
          <div className="p-4"><HBar rows={lost.map((l) => ({ label: l.reason, value: l.count, sub: `${kfmt(l.value)} of budget` }))} color="var(--color-bad)" /></div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel>
          <PanelHead title="Conversion by budget" sub="Which price ranges turn into orders" />
          <div className="px-4 pb-3 pt-2"><BarChart label="Conversion rate by budget" height={170} data={bands.map((b) => ({ label: b.label, value: Math.round(b.rate), sub: `${b.converted}/${b.total} enquiries` }))} format={(v) => `${v}%`} /></div>
        </Panel>
        <Panel>
          <PanelHead title="Channels" sub="Where enquiries come from and how well they convert" />
          <ul className="space-y-3 p-4">
            {byChannel.map((c) => (
              <li key={c.c} className="flex items-center gap-3">
                <ChannelBadge ch={c.c} size={22} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-[12.5px]"><span className="font-semibold capitalize">{c.c}</span><span className="tabular-nums text-ink-2">{c.total} · {pct(c.rate, 0)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-bg-2"><div className="h-full rounded-full bg-ink" style={{ width: `${(c.total / Math.max(...byChannel.map((x) => x.total))) * 100}%` }} /></div>
                </div>
                <span className="w-14 text-right text-[12px] font-semibold tabular-nums">{kfmt(c.revenue)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHead title="Revenue by occasion" />
          <div className="p-4"><HBar rows={byOccasion.slice(0, 6).map(([k, v]) => ({ label: k, value: v }))} format={kfmt} color="var(--color-accent)" /></div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHead title="Products and margins" sub="The thinnest unit margins first. These items cost you the most when they fill a box." />
          <div className="overflow-x-auto p-2">
            <table className="w-full text-left text-[12.5px]">
              <thead className="text-[11px] text-ink-3"><tr><th className="px-3 py-2 font-semibold">Product</th><th className="px-3 py-2 text-right font-semibold">Cost</th><th className="px-3 py-2 text-right font-semibold">Price</th><th className="px-3 py-2 text-right font-semibold">Unit margin</th><th className="px-3 py-2 text-right font-semibold">Orders</th><th className="px-3 py-2 text-right font-semibold">Swapped out</th></tr></thead>
              <tbody>
                {impact.slice(0, 8).map((r) => (
                  <tr key={r.product.id} className="border-t border-line-2">
                    <td className="px-3 py-2"><span className="mr-1.5">{r.product.emoji}</span>{r.product.name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{inr(r.product.cost)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{inr(r.product.price)}</td>
                    <td className="px-3 py-2 text-right"><Tag tone={r.unitMargin < 45 ? "bad" : r.unitMargin < 52 ? "warn" : "ok"}>{pct(r.unitMargin, 0)}</Tag></td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.used}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.replacedCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel>
            <PanelHead title="Most-loved items" sub="Included in won orders" />
            <div className="p-4"><HBar rows={popular.map(([id, n]) => ({ label: name(id), value: n }))} /></div>
          </Panel>
          <Panel>
            <PanelHead title="Margin by box style" />
            <div className="p-4"><HBar rows={byStyle.map((x) => ({ label: x.st[0].toUpperCase() + x.st.slice(1), value: Math.round(x.margin * 10) / 10, sub: `${x.count} orders` }))} format={(v) => `${v}%`} color="var(--color-ok)" /></div>
          </Panel>
        </div>
      </div>

      <Panel className="mt-4">
        <PanelHead title="Supplier reliability" sub="On-time delivery rate. Late suppliers make up most production risk." />
        <div className="grid gap-x-8 gap-y-3 p-4 md:grid-cols-2">
          {sups.map((x) => (
            <div key={x.supplier.id}>
              <div className="flex justify-between text-[12.5px]"><span>{x.supplier.name}</span><span className="font-semibold tabular-nums">{pct(x.supplier.onTimeRate * 100, 0)} on time · {x.late} late in 6 months</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-bg-2"><div className={`h-full rounded-full ${x.supplier.onTimeRate < 0.8 ? "bg-bad" : x.supplier.onTimeRate < 0.9 ? "bg-warn" : "bg-ok"}`} style={{ width: `${x.supplier.onTimeRate * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </Panel>
    </Page>
  );
}
