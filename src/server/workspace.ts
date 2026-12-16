import "server-only";

// The live workspace: run commands against the stored state, then deliver any replies that became
// "sent" to WhatsApp / Instagram. Each transaction loads, changes and saves the state; the version check
// in saveWorkspace() makes a concurrent writer retry instead of overwriting.

import { randomBytes } from "node:crypto";
import { configureCommands, runCommand, type CommandArgs, type CommandName, type CommandResult } from "@/lib/commands";
import { setLiveClock, istNow } from "@/lib/dates";
import type { Message, State } from "@/lib/types";
import { config, instagramReady, whatsappReady } from "./config";
import { loadWorkspace, saveWorkspace } from "./db";
import { sendInstagramText, sendWhatsAppText } from "./meta";

configureCommands({
  quote: (t) => `${config.publicUrl()}/quote/${t}`,
  pay: (_orderId, t) => `${config.publicUrl()}/quote/${t}#pay`,
  token: () => randomBytes(9).toString("base64url"),
});

export type Job = { messageId: string; channel: "whatsapp" | "instagram"; to: string; text: string };

const WINDOW_MIN = 24 * 60;
const minutesSince = (ist?: string) => (ist ? (Date.now() - Date.parse(`${ist}:00+05:30`)) / 60_000 : Infinity);

/** Find replies that need to go out to a real channel and mark them queued. */
function collectOutbox(s: State): Job[] {
  const jobs: Job[] = [];
  const now = istNow();
  for (const m of s.messages) {
    if (m.from === "customer" || m.status !== "sent") continue;
    if (m.delivery && !(m.delivery.status === "queued" && minutesSince(m.delivery.at) > 2)) continue; // done, or still in flight
    const conv = s.conversations.find((c) => c.id === m.convId);
    if (!conv || (conv.channel !== "whatsapp" && conv.channel !== "instagram")) continue;
    const cust = s.customers.find((c) => c.id === conv.customerId);
    const to = conv.channel === "whatsapp" ? cust?.phone : cust?.igId;
    const ready = conv.channel === "whatsapp" ? whatsappReady() : instagramReady();
    if (!ready || !to) {
      m.delivery = { status: "not_connected", error: !to ? "No WhatsApp number / Instagram id for this customer" : `${conv.channel === "whatsapp" ? "WhatsApp" : "Instagram"} is not connected`, at: now };
      continue;
    }
    if (minutesSince(conv.lastInboundAt) > WINDOW_MIN) {
      m.delivery = { status: "failed", error: "More than 24 hours since the customer's last message: Meta only allows template messages now. Ask them to message you, or send an approved template from WhatsApp Manager.", at: now };
      continue;
    }
    m.delivery = { status: "queued", at: now };
    jobs.push({ messageId: m.id, channel: conv.channel, to, text: m.text });
  }
  return jobs;
}

export class ConflictError extends Error {}

/** Load → change → collect outbox → save, retrying if another process saved first. */
export async function transact<T>(fn: (draft: State) => T): Promise<{ state: State; version: number; result: T; jobs: Job[]; changed: boolean }> {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 20 + Math.random() * 60 * attempt));
    const { state, version } = await loadWorkspace();
    // The command runs synchronously from here to the save, so the live clock never leaks into other requests.
    const before = JSON.stringify(state);
    setLiveClock(true);
    let result: T;
    let jobs: Job[];
    try {
      result = fn(state);
      jobs = collectOutbox(state);
    } finally {
      setLiveClock(false);
    }
    if (JSON.stringify(state) === before) return { state, version, result, jobs, changed: false };
    const v = await saveWorkspace(state, version);
    if (v !== null) return { state, version: v, result, jobs, changed: true };
  }
  throw new ConflictError("The workspace is busy, please try again");
}

export function applyCommand<N extends CommandName>(name: N, args: CommandArgs<N>) {
  return transact((d) => runCommand(d, name, args) as CommandResult<N>);
}

/** Send queued replies and record the outcome. Call after the response with next/server after(). */
export async function deliver(jobs: Job[]) {
  for (const j of jobs) {
    const r = j.channel === "whatsapp" ? await sendWhatsAppText(j.to, j.text) : await sendInstagramText(j.to, j.text);
    const status: NonNullable<Message["delivery"]>["status"] = r.ok ? "sent" : "failed";
    try {
      const t = await transact((d) =>
        runCommand(d, "setDelivery", [{ messageId: j.messageId }, status, r.ok ? { externalId: `${j.channel === "whatsapp" ? "wa" : "ig"}:${r.externalId}` } : { error: r.error }]),
      );
      if (t.jobs.length) await deliver(t.jobs);
    } catch (e) {
      console.error("[docket] could not record delivery", e);
    }
    if (!r.ok) console.warn(`[docket] ${j.channel} send failed for ${j.messageId}: ${r.error}`);
  }
}

/* ---------------- what a customer may see ---------------- */

/** A trimmed copy of the workspace for one quote link: no costs, margins or other customers. */
export function portalView(s: State, token: string): State | null {
  const q = s.quotes.find((x) => x.token === token);
  if (!q || q.status === "draft") return null;
  const e = s.enquiries.find((x) => x.id === q.enquiryId);
  if (!e) return null;
  const c = s.customers.find((x) => x.id === e.customerId);
  const quotes = s.quotes.filter((x) => x.enquiryId === e.id && x.status !== "draft" && x.status !== "awaiting_approval");
  const order = s.orders.filter((o) => o.enquiryId === e.id);
  const ids = new Set(quotes.flatMap((x) => x.items.map((i) => i.productId)));
  const r = s.rules;
  return {
    version: s.version,
    business: { name: s.business.name, city: s.business.city, owner: "", plan: "", inboundEmail: "", upiId: s.business.upiId },
    rules: { ...r, minMargin: 0, maxAutoDiscount: 0, shippingCost: 0, wrapPerItem: 0, premiumBoxCost: 0, standardBoxCost: 0, labourBase: 0, labourPerItem: 0, approvalAbove: 0 },
    products: s.products.filter((p) => ids.has(p.id)).map((p) => ({ ...p, cost: 0, stock: 0, supplierId: "" })),
    suppliers: [],
    customers: c ? [{ id: c.id, name: c.name, language: c.language }] : [],
    conversations: [],
    messages: [],
    enquiries: [{ ...e, revisions: [], conflicts: [], quoteIds: quotes.map((x) => x.id), req: { ...e.req, notes: undefined } }],
    quotes: quotes.map((x) => ({ ...x, customerNotes: x.customerNotes })),
    orders: order.map((o) => ({ ...o, tasks: o.tasks.map((t) => ({ ...t, productId: undefined })) })),
    payments: s.payments.filter((p) => order.some((o) => o.id === p.orderId)),
    expenses: [],
    followUps: [],
    history: [],
    integrations: [],
    assistant: [],
    seq: s.seq,
  };
}
