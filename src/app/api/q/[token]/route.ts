import type { NextRequest } from "next/server";
import { approvedOnLink } from "@/server/agent";
import { allowAttempt } from "@/server/auth";
import { getSettings } from "@/server/desk";
import { clientIp, json, sameOrigin } from "@/server/http";
import { customerApproved, forCustomer, quoteByToken } from "@/server/quotes";

/** The customer approves their quote. The link itself is the key, and it only works while the quote is open. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/q/[token]">) {
  if (!sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  if (!(await allowAttempt(`q:${clientIp(req)}`, 30))) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const { token } = await ctx.params;
  const q = await quoteByToken(token);
  if (!q) return json({ error: "This quote wasn't found." }, 404);
  const { rules } = await getSettings(q.business_id);
  const was = forCustomer(q, rules).status;
  if (was === "expired" || was === "replaced") return json({ error: "This quote is no longer open. Please ask the shop for a new one." }, 409);
  if (was === "open" && (await customerApproved(q.id))) await approvedOnLink(q.business_id, q.conversation_id, { id: q.id, total: q.total, due: q.due, number: q.number });
  const after = await quoteByToken(token);
  return json({ quote: after && forCustomer(after, rules) });
}
