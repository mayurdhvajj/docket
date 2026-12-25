import type { NextRequest } from "next/server";
import { aiOn } from "@/server/desk";
import { aiOff, asUser } from "@/server/guard";
import { json } from "@/server/http";
import { canTalk, openCall } from "@/server/talk";

/** Opens a call with Docket for the logged-in owner. The API key stays here: the browser gets an address that works once. */
export async function POST(req: NextRequest) {
  return asUser(req, async (u) => {
    if (!canTalk()) return json({ error: "Talking to Docket isn't switched on yet." }, 503);
    if (!(await aiOn(u.business_id))) return aiOff();
    const r = await openCall(u);
    return "error" in r ? json({ error: r.error }, r.status) : json(r);
  });
}
