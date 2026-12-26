import type { NextRequest } from "next/server";
import { allowAttempt } from "@/server/auth";
import { catchUp } from "@/server/catchup";
import { aiOn } from "@/server/desk";
import { ownerLang } from "@/server/frame";
import { aiOff, asUser, slowDown } from "@/server/guard";
import { json } from "@/server/http";
import { allowAi } from "@/server/orders";

export const maxDuration = 60;

/** The three things to do first, chosen by the Cowork agent. Only reads. Sending goes through the chat, one tap each. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    const until = Date.now() + 45_000;
    if (!(await aiOn(u.business_id))) return aiOff();
    if (!(await allowAttempt(`catchup:${u.business_id}`, 6)) || !(await allowAi(u.business_id))) return slowDown();
    return json(await catchUp(u.business_id, until, await ownerLang()));
  });
}
