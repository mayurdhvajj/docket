"use client";

import { useMemo, useState } from "react";
import { Bot, Check, Hand, Minus, Rocket, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { updateRules } from "@/lib/actions";
import { extract } from "@/lib/engine/extract";
import { buildCombination, calcQuote, checkRules, sendDecision } from "@/lib/engine/pricing";
import { cx, inr, pct } from "@/lib/format";
import type { Mode, Rules } from "@/lib/types";
import { MODE_LABEL, Page } from "../Shell";
import { Field, Input, PageHeader, Panel, PanelHead, Select, Tag, Textarea, Toggle, toast } from "../ui";

const MODES: { id: Mode; icon: typeof Bot; blurb: string }[] = [
  { id: "copilot", icon: Hand, blurb: "AI drafts every reply and quote. You approve each one. Best for week one." },
  { id: "semi", icon: ShieldCheck, blurb: "AI answers simple questions and collects details itself. Quotes, discounts and payment links wait for you." },
  { id: "autopilot", icon: Rocket, blurb: "AI sends quotes that pass every rule, follows up and verifies payments. It escalates only exceptions." },
];

const MATRIX: { task: string; copilot: 0 | 1 | 2; semi: 0 | 1 | 2; autopilot: 0 | 1 | 2 }[] = [
  { task: "Answer FAQs (price range, delivery areas)", copilot: 1, semi: 2, autopilot: 2 },
  { task: "Ask for missing details", copilot: 1, semi: 2, autopilot: 2 },
  { task: "Send quotes within margin rules", copilot: 1, semi: 1, autopilot: 2 },
  { task: "Discounts up to your auto limit", copilot: 0, semi: 1, autopilot: 2 },
  { task: "Send payment links", copilot: 1, semi: 1, autopilot: 2 },
  { task: "Follow-ups and reminders", copilot: 1, semi: 2, autopilot: 2 },
  { task: "Orders above the approval limit", copilot: 1, semi: 1, autopilot: 1 },
  { task: "Refunds", copilot: 0, semi: 0, autopilot: 1 },
];

const SAMPLES = [
  "Hi, 15 gifts for my boyfriend, budget 3000, deliver by 28 December to 395007",
  "Bhaiya 10 gifts chahiye 1200 mein, kal tak chahiye",
  "Mare 20 gifts joie che 6000 sudhi, 30 December, PIN 380015",
];

export function AutomationsView() {
  const s = useStore();
  const r = s.rules;
  const set = (patch: Partial<Rules>) => updateRules(patch);
  const num = (k: keyof Rules) => ({ value: String(r[k]), onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: Number(e.target.value) || 0 } as Partial<Rules>), type: "number", inputMode: "numeric" as const });
  const [test, setTest] = useState(SAMPLES[0]);

  const sim = useMemo(() => {
    const x = extract(test);
    const req = { likes: [], include: [], exclude: [], ...x.req };
    const combo = buildCombination(req, s.products, r, "balanced");
    const q = { items: combo.items, packaging: req.packaging ?? "standard", individuallyWrapped: !!req.individuallyWrapped, price: combo.price, discountPct: 0 } as const;
    const calc = calcQuote(q, s.products, r);
    const checks = checkRules(calc, q, req, r);
    return { x, calc, checks, d: sendDecision(checks, r.mode) };
  }, [test, s.products, r]);

  return (
    <Page>
      <PageHeader title="Automations & AI rules" sub="You decide what the AI may do alone. Prices, margins, stock and payment checks always run as fixed rules, never as AI guesses." />

      <div className="grid gap-3 md:grid-cols-3">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => { set({ mode: m.id }); toast(`${MODE_LABEL[m.id]} on`); }} className={cx("rounded-2xl border p-4 text-left transition", r.mode === m.id ? "border-ink bg-ink text-white shadow-float" : "border-line bg-surface hover:border-ink/30")}>
            <div className="flex items-center justify-between">
              <span className={cx("grid h-9 w-9 place-items-center rounded-xl", r.mode === m.id ? "bg-white/10" : "bg-bg-2")}><m.icon size={17} /></span>
              {r.mode === m.id && <Tag tone="accent">Active</Tag>}
            </div>
            <p className="mt-3 font-display text-[18px] font-semibold tracking-[-0.02em]">{MODE_LABEL[m.id]}</p>
            <p className={cx("mt-1 text-[12.5px] leading-relaxed", r.mode === m.id ? "text-white/70" : "text-ink-3")}>{m.blurb}</p>
          </button>
        ))}
      </div>

      <Panel className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[12.5px]">
          <thead><tr className="border-b border-line text-[11px] text-ink-3"><th className="px-4 py-2.5 font-semibold">What the AI does</th>{MODES.map((m) => <th key={m.id} className={cx("px-4 py-2.5 text-center font-semibold", r.mode === m.id && "text-ink")}>{MODE_LABEL[m.id]}</th>)}</tr></thead>
          <tbody>
            {MATRIX.map((row) => (
              <tr key={row.task} className="border-b border-line-2 last:border-0">
                <td className="px-4 py-2">{row.task}</td>
                {MODES.map((m) => {
                  const v = row[m.id];
                  return (
                    <td key={m.id} className={cx("px-4 py-2 text-center", r.mode === m.id && "bg-bg")}>
                      {v === 2 ? <Tag tone="ok"><Check size={11} /> Auto</Tag> : v === 1 ? <Tag tone="accent">You approve</Tag> : <span className="inline-flex text-ink-3"><Minus size={14} /></span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <Panel>
            <PanelHead title="Pricing & margin" sub="Every quote is checked against these before it can be sent" />
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Minimum margin (%)" hint="Quotes below this are blocked"><Input {...num("minMargin")} /></Field>
              <Field label="Max auto discount (%)" hint="Bigger discounts need you"><Input {...num("maxAutoDiscount")} /></Field>
              <Field label="Approval above (₹)" hint="Bigger orders always come to you"><Input {...num("approvalAbove")} /></Field>
              <Field label="Minimum order (₹)"><Input {...num("minOrderValue")} /></Field>
              <Field label="Advance required (%)"><Input {...num("advancePct")} /></Field>
              <Field label="Premium packaging charge (₹)"><Input {...num("premiumPackagingCharge")} /></Field>
            </div>
          </Panel>
          <Panel>
            <PanelHead title="Costs Docket adds to every quote" sub="So margins are real, not just product cost vs price" />
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Premium box (₹)"><Input {...num("premiumBoxCost")} /></Field>
              <Field label="Standard box (₹)"><Input {...num("standardBoxCost")} /></Field>
              <Field label="Wrap per item (₹)"><Input {...num("wrapPerItem")} /></Field>
              <Field label="Shipping cost (₹)"><Input {...num("shippingCost")} /></Field>
              <Field label="Labour base (₹)"><Input {...num("labourBase")} /></Field>
              <Field label="Labour per item (₹)"><Input {...num("labourPerItem")} /></Field>
              <Field label="Shipping charged (₹)"><Input {...num("shippingCharge")} /></Field>
              <Field label="Free shipping above (₹)"><Input {...num("freeShippingAbove")} /></Field>
            </div>
          </Panel>
          <Panel>
            <PanelHead title="Delivery & timing" />
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <Field label="Preparation time (days)" hint="Normal lead time for a custom box"><Input {...num("prepDays")} /></Field>
              <Field label="Never promise delivery within (days)" hint="Rush requests come to you"><Input {...num("noRushDays")} /></Field>
            </div>
          </Panel>
          <Panel>
            <PanelHead title="Conversation" />
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <Field label="Tone"><Select value={r.tone} onChange={(e) => set({ tone: e.target.value as Rules["tone"] })}><option value="friendly">Friendly & warm</option><option value="formal">Formal</option><option value="playful">Playful (emojis)</option></Select></Field>
              <Field label="Reply language"><Select value={r.languages} onChange={(e) => set({ languages: e.target.value as Rules["languages"] })}><option value="auto">Same as customer (auto)</option><option value="gu">Always Gujarati</option><option value="hi">Always Hindi</option><option value="en">Always English</option></Select></Field>
            </div>
            <ul className="divide-y divide-line-2 border-t border-line-2">
              {([
                ["autoReply", "AI replies to customers", "Turn off to read-only: AI still extracts and drafts"],
                ["autoQuote", "AI prepares quotes automatically", "As soon as quantity, budget and date are known"],
                ["refundsNeedApproval", "Refunds always need my approval", "Recommended"],
              ] as const).map(([k, l, h]) => (
                <li key={k} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div><p className="text-[13px] font-medium">{l}</p><p className="text-[11.5px] text-ink-3">{h}</p></div>
                  <Toggle checked={r[k]} onChange={(v) => set({ [k]: v } as Partial<Rules>)} label={l} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="xl:sticky xl:top-4 xl:self-start">
          <Panel>
            <PanelHead title="Test your rules" sub={`What would ${MODE_LABEL[r.mode]} do with this message?`} />
            <div className="space-y-3 p-4">
              <Textarea rows={3} value={test} onChange={(e) => setTest(e.target.value)} aria-label="Test message" />
              <div className="flex flex-wrap gap-1.5">
                {SAMPLES.map((x, i) => <button key={i} onClick={() => setTest(x)} className="rounded-full bg-bg-2 px-2.5 py-1 text-[11px] hover:bg-line">Sample {i + 1}</button>)}
              </div>
              <div className="rounded-xl bg-bg p-3 text-[12px]">
                <p className="font-semibold">Understood</p>
                <p className="mt-1 text-ink-2">{sim.x.summary.join(" · ") || "Nothing specific yet"}</p>
                <p className="mt-2 font-semibold">Suggested quote</p>
                <p className="mt-1 text-ink-2">{sim.calc.itemCount} gifts · {inr(sim.calc.finalPrice)} · margin {pct(sim.calc.margin)}</p>
              </div>
              <ul className="space-y-1.5">
                {sim.checks.map((c) => (
                  <li key={c.id} className="flex items-start gap-2 text-[12px]">
                    <span className={cx("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white", c.ok ? "bg-ok" : c.blocking ? "bg-bad" : "bg-warn")}>{c.ok ? "✓" : c.blocking ? "✕" : "!"}</span>
                    <span><b className="font-semibold">{c.label}</b> <span className="text-ink-3">{c.detail}</span></span>
                  </li>
                ))}
              </ul>
              <div className={cx("rounded-xl p-3 text-[12.5px] font-semibold", sim.d.auto ? "bg-ok-soft text-ok" : "bg-accent-soft text-accent-ink")}>
                {sim.d.auto ? "✓ Would send automatically" : `Would wait for you: ${sim.d.reason}`}
              </div>
              <p className="text-[11.5px] text-ink-3">Changes save automatically.</p>
            </div>
          </Panel>
        </div>
      </div>
    </Page>
  );
}
