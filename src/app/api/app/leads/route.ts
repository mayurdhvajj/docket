import type { NextRequest } from "next/server";
import { deleteLead, leadStore, listLeads } from "@/server/leads";
import { json, owner, readJson, unauthorized } from "@/server/http";

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // stop spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: NextRequest) {
  if (!owner(req)) return unauthorized();
  const leads = await listLeads();
  if (req.nextUrl.searchParams.get("format") === "csv") {
    const cols = ["created_at", "kind", "name", "business", "phone", "email", "verified", "category", "city", "channels", "volume", "message", "source"] as const;
    const body = [cols.join(","), ...leads.map((l) => cols.map((c) => csvCell(l[c])).join(","))].join("\n");
    return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="docket-signups.csv"`, "cache-control": "no-store" } });
  }
  return json({ leads, store: leadStore() });
}

export async function DELETE(req: NextRequest) {
  if (!owner(req)) return unauthorized();
  const b = await readJson<{ id?: string }>(req, 500);
  if (!b?.id) return json({ error: "Missing id" }, 400);
  await deleteLead(b.id);
  return json({ ok: true });
}
