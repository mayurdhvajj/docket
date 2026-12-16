import { after, type NextRequest } from "next/server";
import { COMMANDS, type CommandName } from "@/lib/commands";
import { applyCommand, ConflictError, deliver } from "@/server/workspace";
import { json, owner, readJson, unauthorized } from "@/server/http";

// Commands only the server itself may run (they come from Meta webhooks, not from the dashboard).
const SERVER_ONLY = new Set<string>(["ingestInbound", "recordEcho", "setDelivery"]);

export async function POST(req: NextRequest) {
  if (!owner(req)) return unauthorized();
  const body = await readJson<{ name?: string; args?: unknown[] }>(req, 1_000_000);
  if (!body?.name || !Array.isArray(body.args) || !(body.name in COMMANDS) || SERVER_ONLY.has(body.name)) return json({ error: "Unknown command" }, 400);
  try {
    const t = await applyCommand(body.name as CommandName, body.args as never);
    if (t.jobs.length) after(() => deliver(t.jobs));
    return json({ state: t.state, version: t.version, result: t.result ?? null });
  } catch (e) {
    if (e instanceof ConflictError) return json({ error: e.message }, 409);
    console.error("[docket] command failed", body.name, e);
    return json({ error: "That change could not be saved" }, 400);
  }
}
