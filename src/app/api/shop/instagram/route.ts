import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";
import { canConnect, connect, connectedTo } from "@/server/instagram";

/** { can, account }: whether this shop can connect Instagram here, and the account it has connected. */
export const GET = (req: NextRequest) => asUser(req, async (u) => json({ can: canConnect() && !u.demo, account: await connectedTo(u.business_id) }));

/** Connect the Instagram account whose token is on the server. */
export const POST = (req: NextRequest) =>
  asUser(req, async (u) => {
    // Anyone can open a demo shop, so those can't take the shop's own Instagram.
    if (u.demo) return json({ error: "A demo shop can't connect Instagram." }, 403);
    const wrong = await connect(u.business_id);
    return wrong ? json({ error: wrong }, 409) : json({ can: true, account: await connectedTo(u.business_id) });
  });
