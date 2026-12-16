import { after, type NextRequest } from "next/server";
import { json, readJson } from "@/server/http";
import { applyCommand, ConflictError, deliver, portalView } from "@/server/workspace";
import { loadWorkspace } from "@/server/db";

// Public: what a customer can do from their quote link. Every argument is checked here, so a customer
// can never change prices, other quotes or anything outside their own order.

const DETAIL_KEYS = new Set(["Delivery address", "PIN code", "Recipient's name", "Personal message", "Clothing size", "Phone", "Notes"]);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

function clean(name: string, args: unknown[], token: string): unknown[] | null {
  if (args[0] !== token) return null;
  switch (name) {
    case "acceptQuoteByToken":
      return [token];
    case "customerClaimPayment":
      return [token, str(args[1], 100)];
    case "customerSubmitDetails": {
      const d = (args[1] ?? {}) as Record<string, unknown>;
      const details: Record<string, string> = {};
      for (const [k, v] of Object.entries(d)) if (DETAIL_KEYS.has(k) && typeof v === "string" && v.trim()) details[k] = v.slice(0, 1000);
      const photos = Math.max(0, Math.min(20, Math.floor(Number(args[2]) || 0)));
      return [token, details, photos];
    }
    case "customerUpdateQuote": {
      const p = (args[1] ?? {}) as Record<string, unknown>;
      const patch: Record<string, unknown> = {};
      if (p.packaging === "standard" || p.packaging === "premium") patch.packaging = p.packaging;
      if (typeof p.individuallyWrapped === "boolean") patch.individuallyWrapped = p.individuallyWrapped;
      if (typeof p.customerNotes === "string") patch.customerNotes = p.customerNotes.slice(0, 2000);
      const it = p.itemStatus as Record<string, unknown> | undefined;
      if (it && typeof it.productId === "string" && ["accepted", "rejected", "replace"].includes(String(it.status))) {
        patch.itemStatus = { productId: it.productId, status: it.status, note: str(it.note, 500) };
      }
      return [token, patch];
    }
    default:
      return null;
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await readJson<{ name?: string; args?: unknown[] }>(req, 32_000);
  if (!body?.name || !Array.isArray(body.args)) return json({ error: "Bad request" }, 400);
  const args = clean(body.name, body.args, token);
  if (!args) return json({ error: "Not allowed" }, 403);
  const q = (await loadWorkspace()).state.quotes.find((x) => x.token === token);
  if (!q || q.status === "draft" || q.status === "awaiting_approval") return json({ error: "This quote link is not valid" }, 404);
  if (body.name === "customerUpdateQuote") {
    if (q.status !== "sent") return json({ error: "This quote can no longer be changed" }, 409);
    // Packaging upgrades change the price by your premium packaging charge, worked out here, never by the browser.
    const patch = args[1] as { packaging?: string; price?: number };
    if (patch.packaging && patch.packaging !== q.packaging) {
      const charge = (await loadWorkspace()).state.rules.premiumPackagingCharge;
      patch.price = patch.packaging === "premium" ? q.price + charge : Math.max(0, q.price - charge);
    }
  }
  try {
    const t = await applyCommand(body.name as "acceptQuoteByToken", args as [string]);
    if (t.jobs.length) after(() => deliver(t.jobs));
    return json({ state: portalView(t.state, token), version: t.version });
  } catch (e) {
    if (e instanceof ConflictError) return json({ error: e.message }, 409);
    return json({ error: "Could not save" }, 400);
  }
}
