import type { NextRequest } from "next/server";
import { loadWorkspace, workspaceVersion } from "@/server/db";
import { json, owner, unauthorized } from "@/server/http";

export async function GET(req: NextRequest) {
  if (!owner(req)) return unauthorized();
  const since = req.nextUrl.searchParams.get("v");
  if (since !== null && Number(since) === (await workspaceVersion())) return json({ unchanged: true, version: Number(since) });
  const { state, version } = await loadWorkspace();
  return json({ state, version });
}
