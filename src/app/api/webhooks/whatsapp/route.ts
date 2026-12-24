import { createHmac } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { safeEqual } from "@/server/auth";
import { saveWebhook } from "@/server/incoming";
import { handleNewMessages } from "@/server/agent";

export const maxDuration = 60; // reading a long voice note happens after we answer Meta

// Meta calls this address: GET once to check it's ours, POST for every message and delivery update.

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const expected = process.env.META_VERIFY_TOKEN?.trim();
  if (!expected || q.get("hub.mode") !== "subscribe" || !safeEqual(q.get("hub.verify_token") ?? "", expected)) return new Response("Forbidden", { status: 403 });
  return new Response(q.get("hub.challenge") ?? "", { headers: { "content-type": "text/plain" } });
}

const MAX = 3 * 1024 * 1024; // Meta's largest payload

export async function POST(req: NextRequest) {
  const secret = process.env.META_APP_SECRET?.trim();
  if (!secret) {
    console.error("[docket] META_APP_SECRET is not set, so WhatsApp messages can't be checked or saved");
    return new Response("Not configured", { status: 503 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return new Response("Too large", { status: 413 });
  const raw = Buffer.from(await req.arrayBuffer());
  if (raw.length > MAX) return new Response("Too large", { status: 413 });
  const expected = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  if (!safeEqual(req.headers.get("x-hub-signature-256") ?? "", expected)) {
    console.warn("[docket] rejected a webhook with a wrong signature. If it came from Meta, check META_APP_SECRET.");
    return new Response("Forbidden", { status: 403 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw.toString("utf8"));
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  try {
    const arrived = await saveWebhook(payload);
    // Meta gets its answer straight away. AI reads the chat afterwards, and the inbox works the same if it can't.
    if (arrived.length) after(() => handleNewMessages(arrived));
  } catch (e) {
    console.error("[docket] could not save a webhook, Meta will retry", e instanceof Error ? e.message : e);
    return new Response("Try again", { status: 500 });
  }
  return new Response("OK");
}
