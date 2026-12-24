import type { NextRequest } from "next/server";
import { currentUser } from "@/server/auth";
import { json } from "@/server/http";
import { templatesFor } from "@/server/inbox";
import { WhatsAppError } from "@/server/whatsapp";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/inbox/[id]/templates">) {
  const user = await currentUser();
  if (!user) return json({ error: "Please log in again." }, 401);
  try {
    const templates = await templatesFor(user.business_id, (await ctx.params).id);
    return templates ? json({ templates }) : json({ error: "That conversation wasn't found." }, 404);
  } catch (e) {
    return json({ error: e instanceof WhatsAppError ? e.message : "Couldn't load your templates." }, 502);
  }
}
