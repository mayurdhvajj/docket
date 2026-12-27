import type { NextRequest } from "next/server";
import { findFile, openFile, writeOut } from "@/server/files";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json } from "@/server/http";
import { aiOn } from "@/server/desk";
import { allowAi } from "@/server/orders";

export const maxDuration = 60;

type Ctx = RouteContext<"/api/inbox/[id]/files/[message]">;
const missing = () => json({ error: "That file wasn't found." }, 404);

// Customers can send any file, so only plain photos, recordings and videos open in the page. Everything else downloads.
const SHOWN = /^(image\/(jpeg|png|webp)|audio\/(ogg|mpeg|mp4|x-m4a|aac|amr|opus|wav)|video\/(mp4|3gpp))$/;

export async function GET(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const { id, message } = await ctx.params;
    const m = await findFile(u.business_id, id, message);
    if (!m) return missing();
    const { data, mime } = await openFile(m);
    const type = mime.split(";")[0].trim().toLowerCase();
    const shown = SHOWN.test(type);
    const headers: Record<string, string> = {
      "content-type": shown ? type : "application/octet-stream",
      "content-disposition": shown ? "inline" : `attachment; filename="${type === "application/pdf" ? "document.pdf" : "document"}"`,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "cache-control": "private, max-age=86400",
      "accept-ranges": "bytes",
    };
    // Phones ask for recordings and videos in pieces.
    const r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
    const from = r ? Number(r[1]) : 0, to = r?.[2] ? Math.min(Number(r[2]), data.length - 1) : data.length - 1;
    if (r && from > to) return new Response(null, { status: 416, headers: { "content-range": `bytes */${data.length}` } });
    const part = data.subarray(from, to + 1);
    // Streamed because Vercel limits how large an ordinary response can be.
    let at = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(c) {
        if (at >= part.length) return c.close();
        c.enqueue(new Uint8Array(part.subarray(at, (at += 65_536))));
      },
    });
    return new Response(body, { status: r ? 206 : 200, headers: { ...headers, "content-length": String(part.length), ...(r ? { "content-range": `bytes ${from}-${to}/${data.length}` } : {}) } });
  });
}

/** Write out a voice note. */
export async function POST(req: NextRequest, ctx: Ctx) {
  return asUser(req, async (u) => {
    const { id, message } = await ctx.params;
    const m = await findFile(u.business_id, id, message);
    if (!m) return missing();
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAi(u.business_id))) return slowDown();
    return json({ transcript: await writeOut(m) });
  });
}
