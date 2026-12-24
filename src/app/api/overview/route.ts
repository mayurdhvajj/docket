import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";
import { overview } from "@/server/orders";

export const GET = (req: NextRequest) => asUser(req, async (u) => json(await overview(u.business_id)));
