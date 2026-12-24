import type { NextRequest } from "next/server";
import { endSession } from "@/server/auth";
import { json, sameOrigin } from "@/server/http";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  await endSession();
  return json({ ok: true });
}
