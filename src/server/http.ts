import "server-only";
import { NextResponse, type NextRequest } from "next/server";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

/** Read a JSON body with a size cap. */
export async function readJson<T>(req: NextRequest, max = 256_000): Promise<T | null> {
  const raw = await req.text();
  if (raw.length > max) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Read a body as plain text. Null when it is longer than `max`. */
export async function readText(req: NextRequest, max: number): Promise<string | null> {
  const raw = await req.text();
  return raw.length > max ? null : raw;
}

/** Reads an uploaded photo, PDF or recording. Null when it's empty or bigger than `max` bytes. */
export async function readFile(req: NextRequest, max: number): Promise<{ mime: string; data: Buffer } | null> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  const data = Buffer.from(await req.arrayBuffer());
  return data.length && data.length <= max ? { mime: (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase(), data } : null;
}

export const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

/** True when a write comes from our own pages, not from another website using the visitor's cookie. */
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return !!origin && new URL(origin).host === host;
  } catch {
    return false;
  }
}
