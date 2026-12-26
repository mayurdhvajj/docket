import { after, type NextRequest } from "next/server";
import { getFrame } from "@/server/frame";
import { asUser } from "@/server/guard";
import { json } from "@/server/http";
import { tellWebsite } from "@/server/site-sync";

export const GET = (req: NextRequest) => asUser(req, async (u) => {
  after(() => tellWebsite(u.business_id)); // tries again what didn't reach the shop's website
  return json(await getFrame(u));
});
