import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";
import { listQuotes } from "@/server/orders";

export const GET = (req: NextRequest) => asUser(req, async (u) => json({ quotes: await listQuotes(u.business_id) }));
