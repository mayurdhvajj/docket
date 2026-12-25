import type { NextRequest } from "next/server";
import { getFrame } from "@/server/frame";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";

export const GET = (req: NextRequest) => asUser(req, async (u) => json(await getFrame(u)));
