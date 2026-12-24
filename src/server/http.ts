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

export const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
