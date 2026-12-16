import type { NextRequest } from "next/server";
import { loadWorkspace } from "@/server/db";
import { json } from "@/server/http";
import { portalView } from "@/server/workspace";

// Public: anyone with the quote link. Returns only that quote's customer-safe data.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{6,32}$/.test(token)) return json({ error: "Not found" }, 404);
  const { state, version } = await loadWorkspace();
  const view = portalView(state, token);
  if (!view) return json({ error: "This quote link is not valid" }, 404);
  return json({ state: view, version });
}
