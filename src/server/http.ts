import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { isOwner } from "./auth";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
export const unauthorized = () => json({ error: "Please log in" }, 401);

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

export const owner = (req: NextRequest) => isOwner(req);
