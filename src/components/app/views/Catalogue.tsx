"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Camera, FileSpreadsheet, Plus, Ruler, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { importCsv, newProductId, upsertProduct } from "@/lib/actions";
import { productMarginImpact } from "@/lib/engine/metrics";
import { unitMargin } from "@/lib/engine/ops-helpers";
import { cx, inr, pct } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Page } from "../Shell";
import { Button, Drawer, Field, Input, Modal, PageHeader, Panel, PanelHead, Segmented, Select, Tag, Textarea, Toggle, toast } from "../ui";

type Cat = "all" | Product["category"];
const CAT_LABEL: Record<Product["category"], string> = { gift: "Gifts", personalised: "Personalised", packaging: "Packaging", corporate: "Corporate", filler: "Fillers" };

const SAMPLE_CSV = `name,cost,price,stock,tags,category
Resin keychain,55,149,30,cute;useful,personalised
Mini photo album,160,349,12,memories;romantic,personalised
Brass diya set,140,299,20,festive;home,gift`;

export function CatalogueView() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("all");
  const [edit, setEdit] = useState<Product | null>(null);
  const [importing, setImporting] = useState(false);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return s.products.filter((p) => (cat === "all" || p.category === cat) && (!t || p.name.toLowerCase().includes(t) || p.tags.some((x) => x.includes(t))));
  }, [s.products, q, cat]);
  const impact = useMemo(() => productMarginImpact(s).slice(0, 5), [s]);
  const lowStock = s.products.filter((p) => p.active && p.stock <= 5);

  return (
    <Page>
      <PageHeader
        title="Catalogue"
        sub="Costs, prices and stock the AI uses for every quote. It never quotes an item you don't have."
        actions={
          <>
            <Button onClick={() => setImporting(true)}><FileSpreadsheet size={14} /> Import from Excel / CSV</Button>
            <Button variant="primary" onClick={() => setEdit({ id: newProductId(), name: "", emoji: "🎁", category: "gift", cost: 0, price: 0, stock: 0, tags: [], supplierId: s.suppliers[0].id, leadDays: 2, active: true })}><Plus size={14} /> Add product</Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-[260px]">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or tag" className="pl-8" aria-label="Search products" />
            </div>
            <Segmented<Cat> value={cat} onChange={setCat} size="sm" options={[{ value: "all", label: `All ${s.products.length}` }, ...(Object.keys(CAT_LABEL) as Product["category"][]).map((k) => ({ value: k, label: CAT_LABEL[k] }))]} />
          </div>

          <Panel className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[820px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-3">
                  <th className="px-4 py-2.5">Product</th><th className="px-3 py-2.5 text-right">Cost</th><th className="px-3 py-2.5 text-right">Price</th><th className="px-3 py-2.5 text-right">Margin</th><th className="px-3 py-2.5 text-right">Stock</th><th className="px-3 py-2.5">Tags</th><th className="px-3 py-2.5">Supplier</th><th className="px-4 py-2.5 text-right">Lead</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {shown.map((p) => {
                  const m = unitMargin(p);
                  const sup = s.suppliers.find((x) => x.id === p.supplierId);
                  return (
                    <tr key={p.id} onClick={() => setEdit(p)} className={cx("cursor-pointer hover:bg-bg", !p.active && "opacity-50")}>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-bg-2 text-[17px]">{p.emoji}</span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{p.name}</span>
                            <span className="flex items-center gap-1 text-[11px] text-ink-3">
                              {CAT_LABEL[p.category]}
                              {p.needsPhoto && <span className="inline-flex items-center gap-0.5 text-warn"><Camera size={10} /> photo</span>}
                              {p.needsSize && <span className="inline-flex items-center gap-0.5 text-warn"><Ruler size={10} /> size</span>}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{inr(p.cost)}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{p.price ? inr(p.price) : "-"}</td>
                      <td className={cx("px-3 py-2.5 text-right tabular-nums", p.price > 0 && m < s.rules.minMargin + 15 && "font-semibold text-warn")}>{p.price ? pct(m, 0) : "-"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        <span className={cx(p.stock <= 5 && "font-semibold text-bad")}>{p.stock}</span>
                        {p.stock <= 5 && <AlertTriangle size={11} className="ml-1 inline text-bad" />}
                      </td>
                      <td className="max-w-[160px] px-3 py-2.5"><span className="block truncate text-[11.5px] text-ink-3">{p.tags.join(", ")}</span></td>
                      <td className="max-w-[150px] px-3 py-2.5"><span className="block truncate text-[11.5px]">{sup?.name ?? "-"}</span></td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-ink-2">{p.leadDays}d</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
        </div>

        <aside className="space-y-4">
          <Panel>
            <PanelHead title="Margin watch" sub="Thinnest unit margins, and how often they're used" />
            <ul className="mt-2 divide-y divide-line-2">
              {impact.map(({ product: p, unitMargin: m, used, replacedCount }) => (
                <li key={p.id} className="flex items-center gap-2 px-4 py-2 text-[12.5px]">
                  <span>{p.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="text-[11px] text-ink-3">in {used} orders{replacedCount ? ` · swapped out ${replacedCount}×` : ""}</span>
                  </span>
                  <Tag tone={m < 40 ? "bad" : "warn"}>{pct(m, 0)}</Tag>
                </li>
              ))}
            </ul>
            <p className="px-4 pb-3 pt-1 text-[11px] text-ink-3">The quote engine swaps these out first when you ask it to raise margin.</p>
          </Panel>
          {lowStock.length > 0 && (
            <Panel>
              <PanelHead title="Low stock" sub="At or below 5 units" right={<Tag tone="bad">{lowStock.length}</Tag>} />
              <ul className="mt-2 space-y-1 px-4 pb-4 text-[12.5px]">
                {lowStock.map((p) => <li key={p.id} className="flex justify-between"><span>{p.emoji} {p.name}</span><span className="font-semibold text-bad">{p.stock} left</span></li>)}
              </ul>
            </Panel>
          )}
        </aside>
      </div>

      {edit && <ProductDrawer key={edit.id} initial={edit} onClose={() => setEdit(null)} />}
      <ImportModal open={importing} onClose={() => setImporting(false)} />
    </Page>
  );
}

function ProductDrawer({ initial, onClose }: { initial: Product; onClose: () => void }) {
  const s = useStore();
  const [p, setP] = useState<Product>(initial);
  const isNew = !s.products.some((x) => x.id === initial.id);
  const m = unitMargin(p);
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  return (
    <Drawer
      open
      onClose={onClose}
      title={isNew ? "Add product" : p.name || "Edit product"}
      sub={p.price ? <>Unit margin <b className={m < s.rules.minMargin ? "text-bad" : "text-ok"}>{pct(m)}</b> · profit {inr(p.price - p.cost)} each</> : "Packaging items have a cost but no customer price"}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!p.name.trim()} onClick={() => { upsertProduct({ ...p, name: p.name.trim() }); toast(isNew ? `${p.name} added` : `${p.name} saved`, "ok"); onClose(); }}>Save</Button>
        </div>
      }
    >
      <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-3">
        <Field label="Icon"><Input value={p.emoji} onChange={(e) => set("emoji", e.target.value)} className="text-center text-[18px]" /></Field>
        <Field label="Name"><Input value={p.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Leather wallet" autoFocus /></Field>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field label="Category">
          <Select value={p.category} onChange={(e) => set("category", e.target.value as Product["category"])}>
            {(Object.keys(CAT_LABEL) as Product["category"][]).map((k) => <option key={k} value={k}>{CAT_LABEL[k]}</option>)}
          </Select>
        </Field>
        <Field label="Supplier">
          <Select value={p.supplierId} onChange={(e) => set("supplierId", e.target.value)}>
            {s.suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        </Field>
        <Field label="Your cost (₹)"><Input type="number" value={p.cost} onChange={(e) => set("cost", Number(e.target.value))} /></Field>
        <Field label="Selling price (₹)"><Input type="number" value={p.price} onChange={(e) => set("price", Number(e.target.value))} /></Field>
        <Field label="Stock"><Input type="number" value={p.stock} onChange={(e) => set("stock", Number(e.target.value))} /></Field>
        <Field label="Lead time (days)" hint="Used to plan production backwards"><Input type="number" value={p.leadDays} onChange={(e) => set("leadDays", Number(e.target.value))} /></Field>
      </div>
      <Field label="Tags" hint="Comma separated. The AI matches these to what customers say they like." className="mt-3">
        <Input value={p.tags.join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))} placeholder="romantic, men, cricket" />
      </Field>
      <div className="mt-4 space-y-3 rounded-xl border border-line bg-surface p-3 text-[13px]">
        <label className="flex items-center justify-between gap-3"><span>Needs customer photos<span className="block text-[11px] text-ink-3">Adds a photo-collection step to the checklist</span></span><Toggle checked={!!p.needsPhoto} onChange={(v) => set("needsPhoto", v)} label="Needs photos" /></label>
        <label className="flex items-center justify-between gap-3"><span>Needs a size<span className="block text-[11px] text-ink-3">The AI asks for it before confirming</span></span><Toggle checked={!!p.needsSize} onChange={(v) => set("needsSize", v)} label="Needs size" /></label>
        <label className="flex items-center justify-between gap-3"><span>Active<span className="block text-[11px] text-ink-3">Inactive products are never quoted</span></span><Toggle checked={p.active} onChange={(v) => set("active", v)} label="Active" /></label>
      </div>
    </Drawer>
  );
}

function parseCsv(csv: string) {
  const rows = csv.trim().split(/\r?\n/).filter(Boolean);
  if (!rows.length) return [];
  const head = rows[0].toLowerCase().split(",").map((h) => h.trim());
  const hasHeader = head.includes("name");
  const idx = (k: string, i: number) => (hasHeader ? head.indexOf(k) : i);
  return (hasHeader ? rows.slice(1) : rows).map((r) => {
    const c = r.split(",").map((x) => x.trim());
    const cost = Number(c[idx("cost", 1)]) || 0;
    return { name: c[idx("name", 0)] ?? "", cost, price: Number(c[idx("price", 2)]) || Math.round(cost * 1.8), stock: Number(c[idx("stock", 3)]) || 0, tags: c[idx("tags", 4)] ?? "" };
  }).filter((r) => r.name);
}

function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const rows = parseCsv(csv);
  return (
    <Modal
      open={open}
      onClose={onClose}
      width={640}
      title="Import products"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!rows.length} onClick={() => { const r = importCsv(csv); toast(`${r.added} added, ${r.updated} updated`, "ok"); onClose(); }}>Import {rows.length} rows</Button>
        </>
      }
    >
      <p className="text-[12.5px] text-ink-2">Paste rows from Excel or Google Sheets. Columns: <span className="font-mono">name, cost, price, stock, tags, category</span>. Tags are separated by <span className="font-mono">;</span>. Existing names are updated, new ones added. A missing price defaults to cost × 1.8.</p>
      <Textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={6} className="mt-3 font-mono text-[12px]" aria-label="CSV" />
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3">Preview</p>
      <div className="mt-1 overflow-hidden rounded-xl border border-line bg-surface">
        <table className="w-full text-[12px]">
          <tbody className="divide-y divide-line-2">
            {rows.map((r, i) => {
              const exists = s.products.some((p) => p.name.toLowerCase() === r.name.toLowerCase());
              return (
                <tr key={i}>
                  <td className="px-3 py-1.5 font-medium">{r.name}</td>
                  <td className="px-3 py-1.5 text-right font-mono">{inr(r.cost)}</td>
                  <td className="px-3 py-1.5 text-right font-mono">{inr(r.price)}</td>
                  <td className="px-3 py-1.5 text-right">{r.stock}</td>
                  <td className="px-3 py-1.5 text-ink-3">{r.tags}</td>
                  <td className="px-3 py-1.5 text-right"><Tag tone={exists ? "warn" : "ok"}>{exists ? "update" : "new"}</Tag></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td className="px-3 py-3 text-ink-3">No valid rows yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}


