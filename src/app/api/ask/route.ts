import type { NextRequest } from "next/server";
import { ask, type Turn } from "@/server/ask";
import { aiOn } from "@/server/desk";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { allowAi } from "@/server/orders";

export const maxDuration = 60;

/** Ask about your own orders: { turns: [{ role, content }] }, ending with a question. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    const raw = (await readJson<{ turns?: unknown }>(req, 40_000))?.turns;
    const turns: Turn[] = (Array.isArray(raw) ? raw.slice(-9) : []).filter((t) => (t?.role === "user" || t?.role === "assistant") && typeof t.content === "string" && t.content.trim()).map((t) => ({ role: t.role, content: t.content.slice(0, 2000) }))
      // What was said on a call can arrive as several pieces from the same speaker.
      .reduce<Turn[]>((all, t) => { const last = all.at(-1); if (last && last.role === t.role) last.content += `\n${t.content}`; else all.push(t); return all; }, []);
    while (turns[0]?.role === "assistant") turns.shift();
    if (turns.at(-1)?.role !== "user") return json({ error: "Write a question first." }, 400);
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAi(u.business_id))) return slowDown();
    return json(await ask(u.business_id, turns));
  });
}
