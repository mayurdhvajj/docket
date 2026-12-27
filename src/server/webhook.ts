import "server-only";

// What every webhook from Meta has in common: GET once to check the address is ours, POST for every message, signed with our app's secret.

import { createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { safeEqual } from "./auth";

const MAX = 3 * 1024 * 1024; // Meta's largest payload

export function handshake(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const expected = process.env.META_VERIFY_TOKEN?.trim();
  if (!expected || q.get("hub.mode") !== "subscribe" || !safeEqual(q.get("hub.verify_token") ?? "", expected)) return new Response("Forbidden", { status: 403 });
  return new Response(q.get("hub.challenge") ?? "", { headers: { "content-type": "text/plain" } });
}

/** Checks the signature against each secret, then hands over what Meta sent. */
export async function receive(req: NextRequest, names: string[], save: (payload: unknown) => Promise<void>) {
  const secrets = names.map((n) => process.env[n]?.trim()).filter((s): s is string => !!s);
  if (!secrets.length) {
    console.error(`[docket] ${names[0]} is not set, so messages from Meta can't be checked or saved`);
    return new Response("Not configured", { status: 503 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return new Response("Too large", { status: 413 });
  const raw = Buffer.from(await req.arrayBuffer());
  if (raw.length > MAX) return new Response("Too large", { status: 413 });
  const given = req.headers.get("x-hub-signature-256") ?? "";
  if (!secrets.some((s) => safeEqual(given, "sha256=" + createHmac("sha256", s).update(raw).digest("hex")))) {
    console.warn(`[docket] rejected a webhook with a wrong signature. If it came from Meta, check ${names.join(" or ")}.`);
    return new Response("Forbidden", { status: 403 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw.toString("utf8"));
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  try {
    await save(payload);
  } catch (e) {
    console.error("[docket] could not save a webhook, Meta will retry", e instanceof Error ? e.message : e);
    return new Response("Try again", { status: 500 });
  }
  return new Response("OK");
}
