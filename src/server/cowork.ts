import "server-only";

// Agents in Sarvam Cowork, made and talked to from code through Managed Agents (https://docs.sarvam.ai/managed-agents).
// The first use makes the agent and puts it live. After that it's found by its name, and it also shows up in the owner's Cowork workspace.

import { createHash, randomUUID } from "node:crypto";
import { AiError, key } from "./sarvam";

export type AgentSpec = { name: string; description: string; instructions: string; settings: Record<string, unknown> };
export type Ask = { toolCallId: string; name: string; arguments: Record<string, unknown> };
type Status = { status: string; requiredActions?: (Ask & { type: string; requestId: string })[] };

function base() {
  const fake = process.env.SARVAM_URL; // only for tests on this computer, as in sarvam.ts
  return fake && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(fake) ? fake : "https://chat.sarvamclaw.sarvam.ai";
}
class Refused extends AiError { constructor(public status: number) { super("The Cowork agent couldn't do this right now. Please try again."); } }

async function call<T>(method: string, path: string, body?: object, more: Record<string, string> = {}): Promise<T> {
  if (!key()) throw new AiError("The Sarvam API key isn't set on the server.");
  let res: Response;
  try {
    res = await fetch(base() + path, { method, headers: { Authorization: `Bearer ${key()}`, "X-Panja-Origin": "managed_agents", ...(body ? { "content-type": "application/json" } : {}), ...more }, body: body && JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(20_000) });
  } catch { throw new AiError("Sarvam didn't answer. Please try again."); }
  if (!res.ok) { console.error("[docket] Cowork agent error", method, path.replace(/[\w-]{20,}/g, "…"), res.status); throw new Refused(res.status); }
  return (await res.json().catch(() => ({}))) as T;
}

const live = new Map<string, Promise<string>>();
/** The name ends in a mark of the instructions, so changing them here makes a new agent instead of using the old one. */
function agentId(spec: AgentSpec): Promise<string> {
  const name = `${spec.name}-${createHash("sha256").update(JSON.stringify(spec)).digest("hex").slice(0, 6)}`;
  let id = live.get(name);
  if (!id) {
    id = (async () => {
      const { data = [] } = await call<{ data?: { id: string; name: string; liveVersion?: unknown }[] }>("GET", "/v2/agents?limit=100");
      const agent = data.find((a) => a.name === name) ?? (await call<{ id: string; name: string; liveVersion?: unknown }>("POST", "/v2/agents", { ...spec, name }));
      if (!agent.liveVersion) {
        await call("POST", `/v2/agents/${agent.id}/versions`, { note: "Made by Docket" }).catch((e) => { if (!(e instanceof Refused) || e.status !== 409) throw e; }); // 409: already saved
        await call("POST", `/v2/agents/${agent.id}/deploy`, {});
      }
      return agent.id;
    })();
    live.set(name, id);
    id.catch(() => live.delete(name));
  }
  return id;
}

/** Gives the agent one job in a session of its own. While it works it can call our functions, which run here. Returns what it wrote. */
export async function giveJob(spec: AgentSpec, job: string, run: (a: Ask) => Promise<unknown>, until: number): Promise<string> {
  const { id } = await call<{ id: string }>("POST", "/v1/conversations", { agentId: await agentId(spec) });
  const at = `/v1/conversations/${id}`;
  try {
    let { responseId } = await call<{ responseId: string }>("POST", "/v1/responses", { id, stream: false, message: { id: randomUUID(), role: "user", parts: [{ type: "text", text: job }] } });
    const answered = new Set<string>();
    for (let wait = 500; Date.now() < until; wait = Math.min(1500, wait * 1.2)) {
      await new Promise((r) => setTimeout(r, wait));
      const s = await call<Status>("GET", `${at}/responses/${responseId}/status`);
      if (s.status === "completed") {
        const { output = [] } = await call<{ output?: { role: string; parts?: { type: string; text?: string }[] }[] }>("GET", `${at}/responses/${responseId}`);
        return output.filter((m) => m.role === "assistant").flatMap((m) => m.parts ?? []).filter((p) => p.type === "text").map((p) => p.text ?? "").join("").trim();
      }
      if (s.status === "requires_action") {
        const asks = (s.requiredActions ?? []).filter((a) => a.type === "function_call"), request = asks[0]?.requestId;
        if (!request) break;
        if (answered.has(request)) continue;
        answered.add(request);
        const results = await Promise.all(asks.map(async (a) => ({ toolCallId: a.toolCallId, output: JSON.stringify(await run(a)), isError: false })));
        // The same key makes a repeat harmless.
        const next = await call<{ responseId?: string }>("POST", `${at}/tool-results`, { requestId: request, results, stream: false }, { "Idempotency-Key": request });
        responseId = next.responseId ?? responseId;
        wait = 400;
      } else if (s.status !== "in_progress") break;
    }
    throw new AiError("The Cowork agent didn't finish. Please try again.");
  } finally {
    // The shop's chats shouldn't stay in the workspace after the job.
    void call("DELETE", at).catch(() => {});
  }
}
