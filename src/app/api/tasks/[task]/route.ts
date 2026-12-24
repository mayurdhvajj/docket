import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { finishTask } from "@/server/quotes";

/** Tick a task off, or untick it: { done }. */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/tasks/[task]">) {
  return asUser(req, async (u) => {
    const done = (await readJson<{ done?: unknown }>(req, 1_000))?.done;
    if (typeof done !== "boolean") return json({ error: "Please try again." }, 400);
    return (await finishTask(u.business_id, (await ctx.params).task, done)) ? json({ ok: true }) : json({ error: "That task wasn't found." }, 404);
  });
}
