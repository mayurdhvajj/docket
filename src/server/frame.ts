import "server-only";

import { cookies } from "next/headers";
import type { Draft } from "@/lib/desk";
import type { FrameInfo } from "@/lib/orders";
import { asLang, LANG_COOKIE } from "@/lib/tr";
import type { User } from "./auth";
import { indiaDay } from "./day";
import { getSettings } from "./desk";
import { getDb } from "./sql";
import { canTalk } from "./talk";

/** The language this browser chose for the app. */
export const ownerLang = async () => asLang((await cookies()).get(LANG_COOKIE)?.value);

/** What the sidebar and top bar show on every screen. */
export async function getFrame(u: User): Promise<FrameInfo> {
  const db = await getDb(), month = new Date(indiaDay(new Date()).slice(0, 7) + "-01T00:00:00+05:30").toISOString();
  const [s, waiting, [r]] = await Promise.all([
    getSettings(u.business_id),
    db.query<{ draft: string }>("SELECT draft FROM conversations WHERE business_id = ? AND draft IS NOT NULL", [u.business_id]),
    db.query<{ n: number; ai: number }>("SELECT CAST(COUNT(*) AS INTEGER) AS n, CAST(COALESCE(SUM(by_ai), 0) AS INTEGER) AS ai FROM messages WHERE business_id = ? AND direction = 'out' AND error IS NULL AND sent_at >= ?", [u.business_id, month]),
  ]);
  return { demo: u.demo, mode: s.mode, needs: waiting.length, quotes: waiting.filter((w) => (JSON.parse(w.draft) as Draft).action === "quote").length, replies: r.n, byDocket: r.ai, talk: canTalk(), lang: await ownerLang() };
}
