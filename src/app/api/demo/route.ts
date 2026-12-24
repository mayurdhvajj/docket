import { after, type NextRequest } from "next/server";
import { currentUser, startSession } from "@/server/auth";
import { cleanDemos, createDemo } from "@/server/demo";
import { clientIp, json, sameOrigin } from "@/server/http";

/** Opens a private demo shop and logs the visitor in to it for a day. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  const user = await currentUser();
  if (user && !user.demo) return json({ error: "You're logged in to your own shop. Open the demo in a private window, or log out first." }, 409);
  const r = await createDemo(clientIp(req));
  if (!r.ok) return json({ error: r.error }, r.status);
  await startSession(r.user, 1);
  after(() => cleanDemos().catch((e) => console.error("[docket] couldn't remove old demos", e instanceof Error ? e.message : e)));
  return json({ ok: true });
}
