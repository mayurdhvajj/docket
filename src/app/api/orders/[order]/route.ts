import { after, type NextRequest } from "next/server";
import { STAGES, type Stage } from "@/lib/orders";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";
import { moveOrder, setPaid } from "@/server/orders";
import { tellWebsite } from "@/server/site-sync";

/** Move an order to another stage: { status }. Or enter the money received so far: { paid }. */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/orders/[order]">) {
  return asUser(req, async (u) => {
    after(() => tellWebsite(u.business_id)); // a website order changes on the shop's website too
    const b = await readJson<{ status?: Stage; paid?: unknown }>(req, 1_000), status = b?.status, paid = b?.paid;
    if (Number.isInteger(paid) && (paid as number) >= 0 && (paid as number) <= 100_000_000)
      return (await setPaid(u.business_id, (await ctx.params).order, paid as number)) ? json({ ok: true }) : json({ error: "That order wasn't found." }, 404);
    if (!status || !STAGES.includes(status)) return json({ error: "Please try again." }, 400);
    const r = await moveOrder(u.business_id, (await ctx.params).order, status);
    return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
  });
}
