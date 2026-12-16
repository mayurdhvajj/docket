import { after, type NextRequest } from "next/server";
import { runCommand } from "@/lib/commands";
import { config } from "@/server/config";
import { recordEvent } from "@/server/db";
import { parseWhatsApp, validSignature, verifyHandshake } from "@/server/meta";
import { deliver, transact } from "@/server/workspace";

// WhatsApp Cloud API webhook. In Meta App Dashboard → WhatsApp → Configuration set:
//   Callback URL: <PUBLIC_BASE_URL>/api/webhooks/whatsapp   Verify token: META_VERIFY_TOKEN
// and subscribe to the "messages" field.

export function GET(req: NextRequest) {
  const challenge = verifyHandshake(req.nextUrl.searchParams);
  return challenge ? new Response(challenge, { headers: { "content-type": "text/plain" } }) : new Response("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"), config.whatsapp.appSecret())) {
    return new Response("Invalid signature", { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const { messages, statuses } = parseWhatsApp(body);
  if (!messages.length && !statuses.length) return new Response("ok");
  try {
    // Duplicates (Meta retries) are ignored inside ingestInbound by message id.
    const t = await transact((d) => {
      for (const m of messages) runCommand(d, "ingestInbound", [m]);
      for (const s of statuses) runCommand(d, "setDelivery", [{ externalId: s.externalId }, s.status, { error: s.error }]);
    });
    for (const m of messages) await recordEvent(m.externalId, "whatsapp", `message:${m.kind}`, { from: m.from.slice(0, 4) + "…", text: m.text.slice(0, 80) });
    for (const s of statuses) await recordEvent(`${s.externalId}:${s.status}`, "whatsapp", `status:${s.status}`, { error: s.error });
    if (t.jobs.length) after(() => deliver(t.jobs));
    return new Response("ok");
  } catch (e) {
    console.error("[docket] WhatsApp webhook failed", e);
    return new Response("Error", { status: 500 }); // Meta will retry
  }
}
