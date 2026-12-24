import { currentUser } from "@/server/auth";
import { json } from "@/server/http";
import { listConversations } from "@/server/inbox";

export async function GET() {
  const user = await currentUser();
  if (!user) return json({ error: "Please log in again." }, 401);
  return json({ conversations: await listConversations(user.business_id) });
}
