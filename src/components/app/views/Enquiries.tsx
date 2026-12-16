"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, CalendarDays, Camera, Columns3, FileText, History, LayoutList, Link2, MessageCircle, Ruler, Sparkles, Split, Star, Wand2 } from "lucide-react";
import { useStore, base, quoteUrl, quotePath } from "@/lib/store";
import { generateQuote, resolveConflict, sendOwnerReply, setStage, updateRequirements } from "@/lib/actions";
import { calcQuote, missingInfo, STYLE_LABEL, type MissingField } from "@/lib/engine/pricing";
import { insightsFor, threeOptions } from "@/lib/engine/learning";
import { LANG_LABEL } from "@/lib/engine/replies";
import { TODAY, daysBetween, fmtDate, fmtTime, relDays } from "@/lib/dates";
import { cx, inr, pct, plural } from "@/lib/format";
import type { Enquiry, Lang, Requirements, Stage, State } from "@/lib/types";
import { Page } from "../Shell";
import { Button, ChannelBadge, Drawer, Empty, Field, Input, MarginBar, PageHeader, Panel, PanelHead, Segmented, Select, Stat, Tag, Textarea, Toggle, toast, type Tone } from "../ui";

const STAGES: { id: Stage; label: string; tone: Tone }[] = [
  { id: "new", label: "New", tone: "accent" },
  { id: "collecting", label: "Collecting details", tone: "warn" },
  { id: "quoted", label: "Quoted", tone: "neutral" },
  { id: "confirmed", label: "Confirmed", tone: "ok" },
  { id: "preparing", label: "Preparing", tone: "ok" },
  { id: "dispatched", label: "Dispatched", tone: "neutral" },
  { id: "delivered", label: "Delivered", tone: "ok" },
  { id: "lost", label: "Lost", tone: "bad" },
];
const STAGE_LABEL = Object.fromEntries(STAGES.map((x) => [x.id, x])) as Record<Stage, (typeof STAGES)[number]>;
const OPEN: Stage[] = ["new", "collecting", "quoted"];

const latestQuote = (s: State, e: Enquiry) => s.quotes.filter((q) => e.quoteIds.includes(q.id) && q.status !== "superseded").at(-1);
const valueOf = (s: State, e: Enquiry) => {
  const o = e.orderId ? s.orders.find((x) => x.id === e.orderId) : undefined;
  if (o) return o.total;
  const q = latestQuote(s, e);
  return q ? calcQuote(q, s.products, s.rules).finalPrice : e.req.budget ?? 0;
};
const minutes = (a: string, b: string) => daysBetween(a.slice(0, 10), b.slice(0, 10)) * 1440 + (Number(b.slice(11, 13)) * 60 + Number(b.slice(14, 16))) - (Number(a.slice(11, 13)) * 60 + Number(a.slice(14, 16)));

export function EnquiriesView() {
  const s = useStore();
  const params = useSearchParams();
  const [view, setView] = useState<"board" | "list">("board");
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  const selId = openId === undefined ? params.get("e") : openId;
  const sel = selId ? s.enquiries.find((e) => e.id === selId) : undefined;

  const stats = useMemo(() => {
    const open = s.enquiries.filter((e) => OPEN.includes(e.stage));
    const month = s.history.filter((h) => h.date.startsWith(TODAY.slice(0, 7)));
    const conv = month.length ? (month.filter((h) => h.converted).length / month.length) * 100 : 0;
    const times = s.enquiries
      .map((e) => {
        const first = s.quotes.filter((q) => e.quoteIds.includes(q.id) && q.sentAt).sort((a, b) => a.sentAt!.localeCompare(b.sentAt!))[0];
        return first ? minutes(e.createdAt, first.sentAt!) : undefined;
      })
      .filter((x): x is number => x !== undefined && x >= 0);
    const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    return { openValue: open.reduce((a, e) => a + valueOf(s, e), 0), openCount: open.length, conv, avg };
  }, [s]);

  const cards = useMemo(
    () =>
      s.enquiries.map((e) => {
        const q = latestQuote(s, e);
        return { e, cust: s.customers.find((c) => c.id === e.customerId)!, value: valueOf(s, e), missing: missingInfo(e.req, q?.items ?? [], s.products).length, conflicts: e.conflicts.filter((c) => !c.resolved).length };
      }),
    [s],
  );

  return (
    <Page>
      <PageHeader
        title="Enquiries"
        sub="Every conversation becomes a structured order. Changes across days are tracked, and conflicts are flagged before they become mistakes."
        actions={<Segmented value={view} onChange={setView} options={[{ value: "board", label: <span className="flex items-center gap-1"><Columns3 size={12} /> Board</span> }, { value: "list", label: <span className="flex items-center gap-1"><LayoutList size={12} /> List</span> }]} />}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open pipeline" value={inr(stats.openValue)} sub={`${plural(stats.openCount, "open enquiry", "open enquiries")}`} />
        <Stat label="Conversion this month" value={pct(stats.conv, 0)} sub="from enquiry to paid order" />
        <Stat label="Avg. time to quote" value={stats.avg < 60 ? `${Math.round(stats.avg)} min` : `${(stats.avg / 60).toFixed(1)} h`} sub="first quote sent" />
        <Stat label="Need a decision" value={cards.filter((c) => c.conflicts).length} sub="unresolved conflicts" tone={cards.some((c) => c.conflicts) ? "bad" : undefined} />
      </div>

      {view === "board" ? (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          {STAGES.map((st) => {
            const list = cards.filter((c) => c.e.stage === st.id);
            return (
              <div key={st.id} className="flex w-[272px] shrink-0 flex-col rounded-2xl bg-bg-2/70 p-2">
                <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold"><Tag tone={st.tone}>{list.length}</Tag> {st.label}</p>
                  <span className="text-[11px] font-medium text-ink-3">{inr(list.reduce((a, c) => a + c.value, 0))}</span>
                </div>
                <div className="space-y-2">
                  {list.map((c) => <Card key={c.e.id} {...c} onOpen={() => setOpenId(c.e.id)} />)}
                  {!list.length && <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[11.5px] text-ink-3">Nothing here</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[12.5px]">
            <thead className="text-left text-[11px] uppercase tracking-wide text-ink-3">
              <tr className="border-b border-line">{["Customer", "Enquiry", "Stage", "Budget", "Value", "Deliver by", "Missing", ""].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {[...cards].sort((a, b) => b.e.updatedAt.localeCompare(a.e.updatedAt)).map(({ e, cust, value, missing, conflicts }) => (
                <tr key={e.id} onClick={() => setOpenId(e.id)} className="cursor-pointer border-b border-line-2 hover:bg-bg">
                  <td className="px-4 py-2.5"><span className="flex items-center gap-2 font-semibold"><ChannelBadge ch={e.channel} size={15} /> {cust.name}</span></td>
                  <td className="px-4 py-2.5">{e.title}{conflicts > 0 && <Tag tone="bad" className="ml-1.5">conflict</Tag>}</td>
                  <td className="px-4 py-2.5"><Tag tone={STAGE_LABEL[e.stage].tone}>{STAGE_LABEL[e.stage].label}</Tag></td>
                  <td className="px-4 py-2.5 tabular-nums">{e.req.budget ? inr(e.req.budget) : "-"}</td>
                  <td className="px-4 py-2.5 font-semibold tabular-nums">{value ? inr(value) : "-"}</td>
                  <td className="px-4 py-2.5">{e.req.deliverBy ? fmtDate(e.req.deliverBy) : "-"}</td>
                  <td className="px-4 py-2.5">{missing ? <Tag tone="warn">{missing}</Tag> : <span className="text-ok">✓</span>}</td>
                  <td className="px-4 py-2.5 text-right"><ArrowRight size={14} className="inline text-ink-3" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      {sel && <EnquiryDrawer key={sel.id} e={sel} onClose={() => setOpenId(null)} />}
    </Page>
  );
}

function Card({ e, cust, value, missing, conflicts, onOpen }: { e: Enquiry; cust: State["customers"][number]; value: number; missing: number; conflicts: number; onOpen: () => void }) {
  const days = e.req.deliverBy ? daysBetween(TODAY, e.req.deliverBy) : undefined;
  return (
    <button onClick={onOpen} className={cx("w-full rounded-xl border bg-surface p-3 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-float", conflicts ? "border-warn/50" : "border-line")}>
      <div className="flex items-center gap-2">
        <ChannelBadge ch={e.channel} size={15} />
        <span className="truncate text-[12.5px] font-semibold">{cust.name}</span>
        <span className="ml-auto shrink-0 text-[10.5px] text-ink-3">{fmtTime(e.updatedAt)}</span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-ink-2">{e.title}</p>
      <div className="mt-2 flex items-end justify-between">
        <div>
          <p className="font-display text-[16px] font-semibold tracking-[-0.02em]">{value ? inr(value) : "-"}</p>
          {e.req.budget && value !== e.req.budget && <p className="text-[10.5px] text-ink-3">budget {inr(e.req.budget)}</p>}
        </div>
        {e.req.deliverBy && (
          <span className={cx("flex items-center gap-1 text-[11px] font-medium", days !== undefined && days < 7 && !["delivered", "lost"].includes(e.stage) ? "text-bad" : "text-ink-3")}>
            <CalendarDays size={11} /> {fmtDate(e.req.deliverBy)}
          </span>
        )}
      </div>
      {(missing > 0 || conflicts > 0) && !["delivered", "lost", "dispatched"].includes(e.stage) && (
        <div className="mt-2 flex flex-wrap gap-1">
          {conflicts > 0 && <Tag tone="bad"><Split size={10} /> {plural(conflicts, "conflict")}</Tag>}
          {missing > 0 && <Tag tone="warn">{missing} missing</Tag>}
        </div>
      )}
    </button>
  );
}

/* ---------------- drawer ---------------- */

function EnquiryDrawer({ e, onClose }: { e: Enquiry; onClose: () => void }) {
  const s = useStore();
  const cust = s.customers.find((c) => c.id === e.customerId)!;
  const q = latestQuote(s, e);
  const [tab, setTab] = useState<"details" | "history" | "collect" | "learn">(e.conflicts.some((c) => !c.resolved) ? "details" : "details");

  return (
    <Drawer
      open
      onClose={onClose}
      width={680}
      title={e.title}
      sub={
        <span className="flex flex-wrap items-center gap-1.5">
          <ChannelBadge ch={e.channel} size={14} /> {cust.name} · {LANG_LABEL[e.req.language ?? cust.language]} · opened {fmtTime(e.createdAt)}
          <Tag tone={STAGE_LABEL[e.stage].tone}>{STAGE_LABEL[e.stage].label}</Tag>
        </span>
      }
      footer={<StageControls e={e} />}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "details", label: "Order details" },
            { value: "history", label: `History ${e.revisions.length}` },
            { value: "collect", label: "Info collection" },
            { value: "learn", label: "Learn from history" },
          ]}
        />
        <div className="ml-auto flex gap-1.5">
          {e.convId && <Link href={`${base()}/inbox?c=${e.convId}`}><Button size="sm"><MessageCircle size={12} /> Conversation</Button></Link>}
          {q && <Link href={`${base()}/quotes?q=${q.id}`}><Button size="sm"><FileText size={12} /> Quote v{q.version}</Button></Link>}
        </div>
      </div>

      <Conflicts e={e} />
      {tab === "details" && <ReqEditor key={e.updatedAt} e={e} />}
      {tab === "history" && <Timeline e={e} />}
      {tab === "collect" && <Collect e={e} />}
      {tab === "learn" && <Learn e={e} />}
    </Drawer>
  );
}

function Conflicts({ e }: { e: Enquiry }) {
  const open = e.conflicts.filter((c) => !c.resolved);
  if (!open.length) return null;
  return (
    <div className="mb-4 space-y-2">
      {open.map((c) => (
        <div key={c.id} className="rounded-2xl border border-warn/40 bg-warn-soft/60 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-warn"><AlertTriangle size={14} /> Conflict in {c.field.toLowerCase()} · {fmtTime(c.at)}</p>
          <p className="mt-1 text-[12.5px] text-ink-2">{c.message}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {c.options.map((o, i) => <Button key={o} size="sm" variant={i === 0 ? "primary" : "ghost"} onClick={() => { resolveConflict(e.id, c.id, o); toast(`Decided: ${o}`); }}>{o}</Button>)}
          </div>
        </div>
      ))}
    </div>
  );
}

type Form = {
  occasion: string; recipient: string; quantity: string; budget: string; packaging: "" | "standard" | "premium"; individuallyWrapped: boolean; location: string; pin: string; address: string; deliverBy: string;
  personalisation: boolean; recipientName: string; message: string; sizes: string; notes: string;
};
const toForm = (r: Requirements): Form => ({
  occasion: r.occasion ?? "", recipient: r.recipient ?? "", quantity: r.quantity ? String(r.quantity) : "", budget: r.budget ? String(r.budget) : "", packaging: r.packaging ?? "", individuallyWrapped: !!r.individuallyWrapped,
  location: r.location ?? "", pin: r.pin ?? "", address: r.address ?? "", deliverBy: r.deliverBy ?? "", personalisation: !!r.personalisation, recipientName: r.recipientName ?? "", message: r.message ?? "", sizes: r.sizes ?? "", notes: r.notes ?? "",
});

function ReqEditor({ e }: { e: Enquiry }) {
  const s = useStore();
  const [f, setF] = useState<Form>(() => toForm(e.req));
  const base = toForm(e.req);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const patch: Partial<Requirements> = {};
  (Object.keys(f) as (keyof Form)[]).forEach((k) => {
    if (f[k] === base[k]) return;
    const v = f[k];
    if (k === "quantity" || k === "budget") (patch as Record<string, unknown>)[k] = v === "" ? undefined : Number(v);
    else if (k === "packaging") patch.packaging = v === "" ? undefined : (v as "standard" | "premium");
    else (patch as Record<string, unknown>)[k] = v === "" ? undefined : v;
  });
  const dirty = Object.keys(patch).length > 0;
  const pname = (id: string) => s.products.find((p) => p.id === id)?.name ?? id;
  const days = f.deliverBy ? daysBetween(TODAY, f.deliverBy) : undefined;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Occasion"><Input value={f.occasion} onChange={(ev) => set("occasion", ev.target.value)} placeholder="Birthday, anniversary…" /></Field>
        <Field label="Recipient"><Input value={f.recipient} onChange={(ev) => set("recipient", ev.target.value)} placeholder="Husband, sister, team…" /></Field>
        <Field label="Number of gifts"><Input type="number" min={1} value={f.quantity} onChange={(ev) => set("quantity", ev.target.value)} /></Field>
        <Field label="Budget (₹)"><Input type="number" min={0} step={100} value={f.budget} onChange={(ev) => set("budget", ev.target.value)} /></Field>
        <Field label="Deliver by" hint={days !== undefined ? `${relDays(f.deliverBy)}${days < s.rules.prepDays ? ` · under your ${s.rules.prepDays}-day prep time` : ""}` : undefined}>
          <Input type="date" value={f.deliverBy} onChange={(ev) => set("deliverBy", ev.target.value)} />
        </Field>
        <Field label="Packaging">
          <Select value={f.packaging} onChange={(ev) => set("packaging", ev.target.value as Form["packaging"])}>
            <option value="">Not decided</option>
            <option value="standard">Standard box</option>
            <option value="premium">Premium box</option>
          </Select>
        </Field>
        <Field label="City / area"><Input value={f.location} onChange={(ev) => set("location", ev.target.value)} /></Field>
        <Field label="PIN code"><Input value={f.pin} onChange={(ev) => set("pin", ev.target.value)} inputMode="numeric" maxLength={6} /></Field>
        <Field label="Delivery address" className="sm:col-span-2"><Input value={f.address} onChange={(ev) => set("address", ev.target.value)} /></Field>
        <Field label="Recipient's name"><Input value={f.recipientName} onChange={(ev) => set("recipientName", ev.target.value)} /></Field>
        <Field label="Clothing size"><Input value={f.sizes} onChange={(ev) => set("sizes", ev.target.value)} placeholder="M / L / 40" /></Field>
        <Field label="Card message" className="sm:col-span-2"><Textarea rows={2} value={f.message} onChange={(ev) => set("message", ev.target.value)} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea rows={2} value={f.notes} onChange={(ev) => set("notes", ev.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-5 text-[12.5px]">
        <label className="flex items-center gap-2"><Toggle checked={f.individuallyWrapped} onChange={(v) => set("individuallyWrapped", v)} label="Individually wrapped" /> Each gift wrapped</label>
        <label className="flex items-center gap-2"><Toggle checked={f.personalisation} onChange={(v) => set("personalisation", v)} label="Personalised" /> Personalised items</label>
      </div>
      {(e.req.likes.length > 0 || e.req.include.length > 0 || e.req.exclude.length > 0) && (
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-ink-2">Preferences picked up from the chat</p>
          <div className="flex flex-wrap gap-1">
            {e.req.likes.map((l) => <Tag key={l}>♥ {l}</Tag>)}
            {e.req.include.map((id) => <Tag key={id} tone="ok">+ {pname(id)}</Tag>)}
            {e.req.exclude.map((id) => <Tag key={id} tone="bad"><span className="line-through">{pname(id)}</span></Tag>)}
          </div>
        </div>
      )}
      <div className="sticky bottom-0 -mx-5 flex items-center justify-end gap-2 border-t border-line bg-bg/95 px-5 py-3 backdrop-blur">
        {dirty && <span className="mr-auto text-[11.5px] text-ink-3">{plural(Object.keys(patch).length, "change")} will be logged in the history</span>}
        <Button disabled={!dirty} onClick={() => setF(base)}>Undo</Button>
        <Button variant="primary" disabled={!dirty} onClick={() => { updateRequirements(e.id, patch); toast("Saved and logged", "ok"); }}>Save changes</Button>
      </div>
    </div>
  );
}

function Timeline({ e }: { e: Enquiry }) {
  const revs = [...e.revisions].sort((a, b) => a.at.localeCompare(b.at));
  if (!revs.length) return <Empty title="No changes yet" sub="Every time the customer changes their mind, it's recorded here with the message it came from." />;
  const byDay = revs.reduce<Record<string, typeof revs>>((acc, r) => ((acc[r.at.slice(0, 10)] ??= []).push(r), acc), {});
  const resolved = e.conflicts.filter((c) => c.resolved);
  return (
    <div>
      <p className="mb-4 text-[12.5px] text-ink-3">The customer changed this order {plural(revs.length, "time")} over {plural(Object.keys(byDay).length, "day")}. Docket kept the latest version and the full history, so nothing gets lost in the chat.</p>
      <ol className="relative space-y-5 border-l-2 border-line pl-5">
        {Object.entries(byDay).map(([day, list]) => (
          <li key={day}>
            <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full border-2 border-surface bg-accent" />
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3">{fmtDate(day, { dow: true })}</p>
            <ul className="mt-2 space-y-1.5">
              {list.map((r) => (
                <li key={r.id} className="rounded-xl border border-line bg-surface px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold">{r.field}</p>
                    <span className="shrink-0 text-[10.5px] text-ink-3">{r.at.slice(11, 16)} · from {r.source}</span>
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px]">
                    {!["-", "\u2014"].includes(r.from) && <span className="text-ink-3 line-through">{r.from}</span>}
                    {!["-", "\u2014"].includes(r.from) && <ArrowRight size={12} className="text-ink-3" />}
                    <span className="font-medium text-ink">{r.to}</span>
                  </p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {resolved.length > 0 && (
        <div className="mt-5 space-y-1.5">
          <p className="text-[12px] font-semibold text-ink-2">Decisions made</p>
          {resolved.map((c) => <p key={c.id} className="rounded-lg bg-ok-soft px-3 py-1.5 text-[12px] text-ok">✓ {c.field}: {c.resolved}</p>)}
        </div>
      )}
    </div>
  );
}

const FORM_COPY: Record<Lang, string> = {
  en: "Hi! To get your box ready, please fill in a few quick details here (takes 1 minute): ",
  hi: "Hi! Aapka box ready karne ke liye yahan kuch details bhar dijiye (1 minute lagega): ",
  gu: "Hi! Tamaru box tayar karva mate ahiya thodi details bhari do (1 minute lagse): ",
};

function fieldIcon(m: MissingField) {
  if (m.key === "photos") return Camera;
  if (m.key === "size") return Ruler;
  if (m.key === "deliverBy") return CalendarDays;
  return FileText;
}

function Collect({ e }: { e: Enquiry }) {
  const s = useStore();
  const cust = s.customers.find((c) => c.id === e.customerId)!;
  const q = latestQuote(s, e);
  const missing = missingInfo(e.req, q?.items ?? [], s.products);
  const lang = e.req.language ?? cust.language;
  const link = q ? quoteUrl(q.token) : `docket.in/f/${e.id}`;
  const always: MissingField[] = [];
  if (q && q.items.some((i) => s.products.find((p) => p.id === i.productId)?.needsPhoto) && !missing.some((m) => m.key === "photos")) always.push({ key: "photos", label: "Photographs", why: `${e.req.photosReceived ?? 0} received` });
  const fields = [...missing, ...always];

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHead title="What's still missing" sub="Docket checks the order against the items in the quote and your rules" right={missing.length ? <Tag tone="warn">{missing.length}</Tag> : <Tag tone="ok">complete</Tag>} />
        <ul className="mt-2 divide-y divide-line-2">
          {missing.map((m) => {
            const I = fieldIcon(m);
            return (
              <li key={m.key} className="flex items-center gap-3 px-4 py-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-warn-soft text-warn"><I size={14} /></span>
                <span className="flex-1 text-[13px] font-medium">{m.label}</span>
                <span className="text-right text-[11.5px] text-ink-3">{m.why}</span>
              </li>
            );
          })}
          {!missing.length && <li className="px-4 py-4 text-[12.5px] text-ok">Everything needed to produce and ship this order is collected ✓</li>}
        </ul>
      </Panel>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="rounded-[26px] border-[6px] border-ink bg-bg p-3 shadow-float">
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">{s.business.name}</p>
            <p className="mt-1 font-display text-[17px] font-semibold tracking-[-0.02em]">A few details for your box</p>
            <p className="mt-0.5 text-[11.5px] text-ink-3">Form generated automatically from this order</p>
            <div className="mt-3 space-y-2.5">
              {fields.length ? fields.map((m) => (
                <div key={m.key}>
                  <p className="mb-1 text-[11.5px] font-medium text-ink-2">{m.label}</p>
                  {m.key === "photos" ? (
                    <div className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map((i) => <div key={i} className="grid aspect-square place-items-center rounded-lg border border-dashed border-line text-ink-3"><Camera size={14} /></div>)}</div>
                  ) : m.key === "size" ? (
                    <div className="flex gap-1">{["S", "M", "L", "XL"].map((z) => <span key={z} className="rounded-md border border-line px-2.5 py-1 text-[11.5px]">{z}</span>)}</div>
                  ) : (
                    <div className="h-8 rounded-lg border border-line bg-bg" />
                  )}
                </div>
              )) : <p className="text-[12px] text-ink-3">No fields needed.</p>}
            </div>
            <div className="mt-4 rounded-lg bg-ink py-2 text-center text-[12px] font-semibold text-white">Submit details</div>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-[12.5px] text-ink-2">Instead of 6 back-and-forth messages, the customer gets one link with only the fields this order needs.</p>
          <p className="flex items-center gap-1.5 rounded-lg bg-bg-2 px-2.5 py-1.5 font-mono text-[11px]"><Link2 size={12} /> {link}</p>
          <Button
            variant="accent"
            className="w-full"
            disabled={!e.convId || !fields.length}
            onClick={() => { sendOwnerReply(e.convId!, FORM_COPY[lang] + link); toast(`Form link sent in ${LANG_LABEL[lang]}`, "ok"); }}
          >
            <Sparkles size={13} /> Send form link
          </Button>
          {q && <Link href={quotePath(q.token)} target="_blank" className="block text-center text-[12px] font-semibold text-accent-ink hover:underline">Preview customer page →</Link>}
        </div>
      </div>
    </div>
  );
}

function Learn({ e }: { e: Enquiry }) {
  const s = useStore();
  const ins = useMemo(() => insightsFor(e.req, s.history), [e.req, s.history]);
  const opts = useMemo(() => threeOptions(e.req, s.products, s.rules, s.history), [e.req, s.products, s.rules, s.history]);
  const [made, setMade] = useState<Record<string, string>>({});
  const pname = (id: string) => s.products.find((p) => p.id === id)?.name ?? id;
  const canBuild = !!(e.req.quantity && e.req.budget);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <MiniStat label="Similar past orders" value={String(ins.sampleSize)} />
        <MiniStat label="Converted" value={pct(ins.conversionRate, 0)} />
        <MiniStat label="Best-selling style" value={STYLE_LABEL[ins.topStyle as keyof typeof STYLE_LABEL] ?? ins.topStyle} />
        <MiniStat label="Avg. margin" value={pct(ins.avgMargin)} />
      </div>
      <div className="rounded-xl bg-accent-soft/60 px-3.5 py-2.5 text-[12.5px] text-ink-2">
        <Wand2 size={13} className="mr-1 inline text-accent" />
        For {e.req.recipient?.toLowerCase() ?? "similar"} orders around {e.req.budget ? inr(e.req.budget) : "this budget"}, customers most often kept {ins.favourites.slice(0, 3).map(pname).join(", ") || "personalised items"}.
        {ins.oftenReplaced && <> They often asked to swap out <b>{pname(ins.oftenReplaced)}</b>, so it&apos;s left out of the first draft.</>}
      </div>

      {!canBuild ? (
        <Empty title="Need quantity and budget first" sub="Once the customer shares how many gifts and their budget, Docket builds three options from what has worked before." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {opts.map((o) => {
            const gifts = o.combo.items.filter((i) => i.productId !== "p25");
            const filler = o.combo.items.find((i) => i.productId === "p25");
            return (
              <div key={o.style} className={cx("flex flex-col rounded-2xl border bg-surface p-3.5", o.recommended ? "border-accent shadow-float" : "border-line")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-[15px] font-semibold">{o.label}</p>
                  {o.recommended && <Tag tone="accent"><Star size={10} /> Recommended</Tag>}
                </div>
                <p className="mt-1 font-display text-[22px] font-semibold tracking-[-0.02em]">{inr(o.calc.finalPrice)}</p>
                <p className="mb-2 text-[11px] text-ink-3">{o.calc.itemCount} gifts · profit {inr(o.calc.profit)}</p>
                <MarginBar margin={o.calc.margin} floor={s.rules.minMargin} />
                <ul className="mt-2.5 flex-1 space-y-0.5 text-[12px]">
                  {gifts.slice(0, 7).map((i) => <li key={i.productId} className="flex justify-between gap-2"><span className="truncate">{s.products.find((p) => p.id === i.productId)?.emoji} {pname(i.productId)}</span>{i.qty > 1 && <span className="text-ink-3">×{i.qty}</span>}</li>)}
                  {gifts.length > 7 && <li className="text-ink-3">+{gifts.length - 7} more</li>}
                  {filler && <li className="text-ink-3">+ {filler.qty} small surprises</li>}
                </ul>
                {made[o.style] ? (
                  <Link href={`${base()}/quotes?q=${made[o.style]}`} className="mt-3"><Button size="sm" variant="ok" className="w-full">Quote created · open →</Button></Link>
                ) : (
                  <Button
                    size="sm"
                    variant={o.recommended ? "accent" : "ghost"}
                    className="mt-3 w-full"
                    onClick={() => {
                      const id = generateQuote(e.id, o.style, o.label, o.combo.items, o.combo.price);
                      setMade((m) => ({ ...m, [o.style]: id }));
                      toast(`${o.label} quote drafted`, "ok");
                    }}
                  >
                    Use this
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className="flex items-center gap-1.5 text-[11px] text-ink-3"><History size={12} /> Based on {s.history.length} past enquiries. Prices and margins are calculated by code against your current costs and rules.</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2">
      <p className="text-[10.5px] text-ink-3">{label}</p>
      <p className="truncate text-[15px] font-semibold">{value}</p>
    </div>
  );
}

function StageControls({ e }: { e: Enquiry }) {
  const router = useRouter();
  const [reason, setReason] = useState<NonNullable<Enquiry["lostReason"]>>("price");
  const [losing, setLosing] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[12px] text-ink-3">Stage</span>
      <Select value={e.stage} onChange={(ev) => { setStage(e.id, ev.target.value as Stage); toast(`Moved to ${STAGE_LABEL[ev.target.value as Stage].label}`); }} className="!w-auto" aria-label="Stage">
        {STAGES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </Select>
      {e.stage !== "lost" && (losing ? (
        <>
          <Select value={reason} onChange={(ev) => setReason(ev.target.value as typeof reason)} className="!w-auto" aria-label="Lost reason">
            <option value="price">Price too high</option>
            <option value="timing">Couldn&apos;t meet date</option>
            <option value="no_reply">Stopped replying</option>
            <option value="other">Other</option>
          </Select>
          <Button variant="danger" size="sm" onClick={() => { setStage(e.id, "lost", reason); setLosing(false); toast("Marked as lost. Docket will learn from it."); }}>Confirm lost</Button>
        </>
      ) : (
        <Button variant="danger" size="sm" onClick={() => setLosing(true)}>Mark lost</Button>
      ))}
      {e.lostReason && e.stage === "lost" && <Tag tone="bad">lost: {e.lostReason.replace("_", " ")}</Tag>}
      <div className="ml-auto">
        {!e.orderId && e.quoteIds.length === 0 && e.req.quantity && e.req.budget ? (
          <Button size="sm" variant="primary" onClick={() => { const id = generateQuote(e.id); router.push(`${base()}/quotes?q=${id}`); }}><Sparkles size={12} /> Build quote</Button>
        ) : null}
      </div>
    </div>
  );
}
