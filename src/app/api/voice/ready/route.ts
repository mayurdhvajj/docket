import type { NextRequest } from "next/server";
import { aiOn } from "@/server/desk";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { allowAi } from "@/server/orders";
import { getReady } from "@/server/ready";

export const maxDuration = 30;

/** { said }: what the owner just said on a call. Answers with the orders to show a button for. Changes nothing. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    const b = await readJson<{ said?: unknown }>(req, 5_000), said = typeof b?.said === "string" ? b.said.trim().slice(0, 500) : "";
    if (!said) return json({ error: "Please try again." }, 400);
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAi(u.business_id))) return slowDown();
    return json(await getReady(u.business_id, said));
  });
}
