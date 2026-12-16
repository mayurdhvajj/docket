"use client";

import { useMemo, useState } from "react";
import { Award, CheckCircle2, Copy, Pencil, Plus, Send, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { confirmSupplier, upsertSupplier } from "@/lib/actions";
import { supplierStats } from "@/lib/engine/metrics";
import { TODAY, addDays, fmtDate } from "@/lib/dates";
import { cx, inr } from "@/lib/format";
import type { Supplier } from "@/lib/types";
import { Page } from "../Shell";
import { Button, Drawer, Field, Input, Modal, PageHeader, Panel, PanelHead, Progress, Select, Tag, Textarea, toast } from "../ui";

export function SuppliersView() {
  const s = useStore();
  const stats = useMemo(() => supplierStats(s).sort((a, b) => b.score - a.score), [s]);
  const best = stats[0]?.supplier.id;
  const [edit, setEdit] = useState<Supplier | null>(null);
  const [po, setPo] = useState<Supplier | null>(null);

  return (
    <Page>
      <PageHeader
        title="Suppliers"
        sub="Who delivers on time, what you spend with each, and who to order from next"
        actions={<Button variant="primary" onClick={() => setEdit({ id: `s${s.seq + 1}`, name: "", city: "", phone: "", categories: [], onTimeRate: 0.9, avgLeadDays: 2, rating: 4, pendingConfirmations: 0 })}><Plus size={14} /> Add supplier</Button>}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-3 md:grid-cols-2">
          {stats.map(({ supplier: sup, late, spend, products }) => {
            const ot = Math.round(sup.onTimeRate * 100);
            return (
              <Panel key={sup.id} className={cx("flex flex-col p-4", sup.id === best && "ring-1 ring-ok/40")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold">{sup.name}</p>
                    <p className="text-[11.5px] text-ink-3">{sup.city} · {sup.phone}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {sup.id === best && <Tag tone="ok"><Award size={11} /> Recommended</Tag>}
                    {sup.onTimeRate < 0.8 && <Tag tone="bad">Often late</Tag>}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">{sup.categories.map((c) => <Tag key={c}>{c}</Tag>)}</div>
                <div className="mt-3">
                  <div className="flex justify-between text-[11.5px]"><span className="text-ink-3">On time</span><span className={cx("font-semibold", ot < 80 ? "text-bad" : "text-ink")}>{ot}%</span></div>
                  <Progress value={ot} tone={ot < 80 ? "bad" : ot < 90 ? "warn" : "ok"} className="mt-1" />
                </div>
                <dl className="mt-3 grid grid-cols-4 gap-2 text-[11.5px]">
                  <div><dt className="text-ink-3">Lead</dt><dd className="font-semibold">{sup.avgLeadDays}d</dd></div>
                  <div><dt className="text-ink-3">Rating</dt><dd className="flex items-center gap-0.5 font-semibold"><Star size={11} className="fill-current text-warn" />{sup.rating}</dd></div>
                  <div><dt className="text-ink-3">Spend</dt><dd className="font-semibold">{inr(spend)}</dd></div>
                  <div><dt className="text-ink-3">Late</dt><dd className={cx("font-semibold", late > 3 && "text-bad")}>{late}×</dd></div>
                </dl>
                <p className="mt-2 truncate text-[11.5px] text-ink-3">{products.length ? products.map((p) => `${p.emoji} ${p.name}`).join(" · ") : "No products linked"}</p>
                {sup.pendingConfirmations > 0 && (
                  <p className="mt-2 rounded-lg bg-warn-soft px-2 py-1 text-[11.5px] text-warn">{sup.pendingConfirmations} purchase request{sup.pendingConfirmations > 1 ? "s" : ""} not confirmed yet</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2 pt-1">
                  {sup.pendingConfirmations > 0 && <Button size="sm" variant="ok" onClick={() => { confirmSupplier(sup.id); toast(`${sup.name} confirmed stock`, "ok"); }}><CheckCircle2 size={12} /> Confirm stock</Button>}
                  <Button size="sm" onClick={() => setPo(sup)}><Send size={12} /> Purchase request</Button>
                  <Button size="sm" variant="subtle" onClick={() => setEdit(sup)}><Pencil size={12} /> Edit</Button>
                </div>
              </Panel>
            );
          })}
        </div>
        <aside><WhichSupplier /></aside>
      </div>

      {edit && <SupplierDrawer key={edit.id} initial={edit} onClose={() => setEdit(null)} />}
      {po && <PurchaseModal key={po.id} sup={po} onClose={() => setPo(null)} />}
    </Page>
  );
}

function WhichSupplier() {
  const s = useStore();
  const stats = useMemo(() => supplierStats(s), [s]);
  const options = useMemo(() => {
    const cats = Array.from(new Set(s.suppliers.flatMap((x) => x.categories))).sort();
    return { cats, products: s.products.filter((p) => p.category !== "filler") };
  }, [s]);
  const [pick, setPick] = useState(`p:${options.products.find((p) => p.category === "personalised")?.id ?? options.products[0]?.id}`);

  const ranked = useMemo(() => {
    const [kind, val] = [pick.slice(0, 1), pick.slice(2)];
    const matches = stats.filter(({ supplier, products }) =>
      kind === "c" ? supplier.categories.includes(val) : products.some((p) => p.id === val) || supplier.categories.some((c) => s.products.find((p) => p.id === val)?.name.toLowerCase().includes(c.toLowerCase().replace(/s$/, ""))),
    );
    return (matches.length ? matches : stats).sort((a, b) => b.score - a.score);
  }, [pick, stats, s.products]);

  const reason = (x: (typeof ranked)[number], i: number) => {
    const ot = Math.round(x.supplier.onTimeRate * 100);
    if (i === 0) return `${ot}% on time with a ${x.supplier.avgLeadDays}-day lead. Order by ${fmtDate(addDays(TODAY, 1))} for this week's dispatches.`;
    if (x.supplier.onTimeRate < 0.8) return `Only ${ot}% on time and ${x.late} late deliveries. If you use them, order 1 day early.`;
    return `${ot}% on time, rated ${x.supplier.rating}. A good backup.`;
  };

  return (
    <Panel>
      <PanelHead title="Which supplier should I order from?" sub="Ranked by on-time rate, rating and lead time from your history" />
      <div className="p-4 pb-2">
        <Select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Product or category">
          <optgroup label="Products">{options.products.map((p) => <option key={p.id} value={`p:${p.id}`}>{p.emoji} {p.name}</option>)}</optgroup>
          <optgroup label="Categories">{options.cats.map((c) => <option key={c} value={`c:${c}`}>{c}</option>)}</optgroup>
        </Select>
      </div>
      <ol className="space-y-2 px-4 pb-4">
        {ranked.slice(0, 4).map((x, i) => (
          <li key={x.supplier.id} className={cx("rounded-xl border p-3", i === 0 ? "border-ok/40 bg-ok-soft/40" : "border-line")}>
            <div className="flex items-center justify-between gap-2 text-[12.5px]">
              <span className="font-semibold">{i + 1}. {x.supplier.name}</span>
              <span className="font-mono text-[11px] text-ink-3">score {Math.round(x.score)}</span>
            </div>
            <p className="mt-0.5 text-[11.5px] text-ink-2">{reason(x, i)}</p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function PurchaseModal({ sup, onClose }: { sup: Supplier; onClose: () => void }) {
  const s = useStore();
  const items = s.products.filter((p) => p.supplierId === sup.id && p.stock <= 10);
  const [text, setText] = useState(
    `Hi ${sup.name.split(" ")[0]} team 🙏\nPlease send:\n${(items.length ? items : s.products.filter((p) => p.supplierId === sup.id).slice(0, 2)).map((p) => `• ${p.name} × ${Math.max(5, 15 - p.stock)}`).join("\n")}\nNeed it by ${fmtDate(addDays(TODAY, sup.avgLeadDays))}. Please confirm stock and rate.\nThanks,\n${s.business.name}`,
  );
  return (
    <Modal
      open
      onClose={onClose}
      title={`Purchase request · ${sup.name}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => { navigator.clipboard?.writeText(text); toast("Message copied. Paste it in your WhatsApp chat with the supplier.", "ok"); onClose(); }}><Copy size={13} /> Copy message</Button>
        </>
      }
    >
      <p className="mb-2 text-[12px] text-ink-3">Drafted from low stock and upcoming orders. Edit it, copy it, and send it from your own WhatsApp.</p>
      <div className="rounded-xl bg-wa p-3">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="border-0 bg-white shadow-sm" aria-label="Message" />
      </div>
    </Modal>
  );
}

function SupplierDrawer({ initial, onClose }: { initial: Supplier; onClose: () => void }) {
  const s = useStore();
  const [x, setX] = useState<Supplier>(initial);
  const isNew = !s.suppliers.some((y) => y.id === initial.id);
  const set = <K extends keyof Supplier>(k: K, v: Supplier[K]) => setX((p) => ({ ...p, [k]: v }));
  return (
    <Drawer
      open
      onClose={onClose}
      title={isNew ? "Add supplier" : x.name}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!x.name.trim()} onClick={() => { upsertSupplier({ ...x, name: x.name.trim() }); toast("Supplier saved", "ok"); onClose(); }}>Save</Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name" className="col-span-2"><Input value={x.name} onChange={(e) => set("name", e.target.value)} autoFocus /></Field>
        <Field label="City"><Input value={x.city} onChange={(e) => set("city", e.target.value)} /></Field>
        <Field label="WhatsApp"><Input value={x.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="Categories" hint="Comma separated" className="col-span-2"><Input value={x.categories.join(", ")} onChange={(e) => set("categories", e.target.value.split(",").map((c) => c.trim()).filter(Boolean))} /></Field>
        <Field label="Avg lead (days)"><Input type="number" value={x.avgLeadDays} onChange={(e) => set("avgLeadDays", Number(e.target.value))} /></Field>
        <Field label="Rating (1–5)"><Input type="number" step="0.1" min={1} max={5} value={x.rating} onChange={(e) => set("rating", Number(e.target.value))} /></Field>
        <Field label="On-time rate (%)" hint="Updated automatically from deliveries" className="col-span-2"><Input type="number" min={0} max={100} value={Math.round(x.onTimeRate * 100)} onChange={(e) => set("onTimeRate", Number(e.target.value) / 100)} /></Field>
      </div>
    </Drawer>
  );
}
