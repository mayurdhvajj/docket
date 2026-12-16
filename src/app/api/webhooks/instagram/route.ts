import { after, type NextRequest } from "next/server";
import { runCommand } from "@/lib/commands";
import { config } from "@/server/config";
import { loadWorkspace, recordEvent } from "@/server/db";
import { instagramProfile, parseInstagram, validSignature, verifyHandshake } from "@/server/meta";
import { deliver, transact } from "@/server/workspace";

// Instagram Messaging webhook. In Meta App Dashboard → Instagram → Webhooks (or Messenger → Instagram settings) set:
//   Callback URL: <PUBLIC_BASE_URL>/api/webhooks/instagram   Verify token: META_VERIFY_TOKEN
// and subscribe to the "messages" field (plus "messaging_seen" for read receipts).

export function GET(req: NextRequest) {
  const challenge = verifyHandshake(req.nextUrl.searchParams);
  return challenge ? new Response(challenge, { headers: { "content-type": "text/plain" } }) : new Response("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"), config.instagram.appSecret())) {
    return new Response("Invalid signature", { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const { messages, echoes, reads } = parseInstagram(body);
  if (!messages.length && !echoes.length && !reads.length) return new Response("ok");
  try {
    // Look up names for people messaging for the first time (outside the transaction: it's a network call).
    const known = new Set((await loadWorkspace()).state.customers.map((c) => c.igId).filter(Boolean));
    const fresh = [...new Set(messages.map((m) => m.from).filter((id) => !known.has(id)))];
    const profiles = new Map(await Promise.all(fresh.map(async (id) => [id, await instagramProfile(id)] as const)));
    for (const m of messages) {
      const p = profiles.get(m.from);
      if (p) { m.name = p.name || (p.username ? `@${p.username}` : undefined); m.handle = p.username; }
    }
    const t = await transact((d) => {
      for (const m of messages) runCommand(d, "ingestInbound", [m]);
      for (const e of echoes) runCommand(d, "recordEcho", [e.to, e.text, e.externalId]);
      for (const r of reads) runCommand(d, "setDelivery", [{ externalId: r.externalId }, "read"]);
    });
    for (const m of messages) await recordEvent(m.externalId, "instagram", `message:${m.kind}`, { text: m.text.slice(0, 80) });
    for (const e of echoes) await recordEvent(`${e.externalId}:echo`, "instagram", "echo", {});
    if (t.jobs.length) after(() => deliver(t.jobs));
    return new Response("ok");
  } catch (e) {
    console.error("[docket] Instagram webhook failed", e);
    return new Response("Error", { status: 500 });
  }
}
