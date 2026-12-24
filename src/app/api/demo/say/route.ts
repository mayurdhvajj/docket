import { after, type NextRequest } from "next/server";
import { handleNewMessages } from "@/server/agent";
import { MOST_BYTES, sayAsCustomer } from "@/server/demo";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";

export const maxDuration = 60;

/** A message from the demo's pretend phone: { text }, or a photo or voice note as the body. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    if (!u.demo) return json({ error: "This only works in the demo." }, 404);
    const mime = (req.headers.get("content-type") ?? "").split(";")[0];
    let input: { text: string } | { mime: string; data: Buffer };
    if (mime === "application/json") {
      const text = (await readJson<{ text?: unknown }>(req, 10_000))?.text;
      if (typeof text !== "string" || !text.trim()) return json({ error: "Write a message first." }, 400);
      input = { text: text.trim().slice(0, 1000) };
    } else {
      if (Number(req.headers.get("content-length") ?? 0) > MOST_BYTES) return json({ error: "This file is too big for the demo." }, 413);
      input = { mime, data: Buffer.from(await req.arrayBuffer()) };
    }
    const r = await sayAsCustomer(u.business_id, input);
    if (!r.ok) return json({ error: r.error }, r.status);
    after(() => handleNewMessages([r.arrived]));
    return json({ ok: true });
  });
}
