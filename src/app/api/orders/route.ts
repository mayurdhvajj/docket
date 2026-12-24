import type { NextRequest } from "next/server";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";
import { listOrders } from "@/server/orders";

export const GET = (req: NextRequest) => asUser(req, async (u) => json({ orders: await listOrders(u.business_id) }));
