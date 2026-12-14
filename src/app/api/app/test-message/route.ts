import type { NextRequest } from "next/server";
import { sendInstagramText, sendWhatsAppText } from "@/server/meta";
import { json, owner, readJson, unauthorized } from "@/server/http";

/** Send one message straight to a number / Instagram id to test the connection. */
export async function POST(req: NextRequest) {
  if (!owner(req)) return unauthorized();
  const b = await readJson<{ channel?: string; to?: string; text?: string }>(req, 8_000);
  const to = (b?.to ?? "").trim();
  const text = (b?.text ?? "").trim() || "Test message from Docket ✅";
  if (b?.channel === "whatsapp") {
    const digits = to.replace(/\D/g, "");
    if (digits.length < 10) return json({ error: "Enter the number with country code, e.g. 919876543210" }, 400);
    const r = await sendWhatsAppText(digits, text);
    return r.ok ? json({ ok: true, id: r.externalId }) : json({ error: r.error }, 502);
  }
  if (b?.channel === "instagram") {
    if (!to) return json({ error: "Enter the Instagram-scoped id (IGSID) of someone who has messaged you" }, 400);
    const r = await sendInstagramText(to, text);
    return r.ok ? json({ ok: true, id: r.externalId }) : json({ error: r.error }, 502);
  }
  return json({ error: "Choose WhatsApp or Instagram" }, 400);
}
