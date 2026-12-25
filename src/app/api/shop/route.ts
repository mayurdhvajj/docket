import type { NextRequest } from "next/server";
import { MAX_NOTES, MODES, type Mode } from "@/lib/desk";
import { getSettings, listItems, setAbout, setMode, setRules } from "@/server/desk";
import { asUser } from "@/server/guard";
import { json, readJson } from "@/server/http";

export const GET = (req: NextRequest) => asUser(req, async (u) => json({ settings: await getSettings(u.business_id), items: await listItems(u.business_id) }));

/** Change the mode, the rules or the notes about the shop: { mode } or { rules } or { about }. */
export async function PATCH(req: NextRequest) {
  return asUser(req, async (u) => {
    const b = await readJson<{ mode?: unknown; rules?: unknown; about?: unknown }>(req, 20_000);
    if (typeof b?.mode === "string" && (b.mode === "off" || Object.hasOwn(MODES, b.mode))) {
      if (b.mode !== "off" && !(await getSettings(u.business_id)).canAi) return json({ error: "Add SARVAM_API_KEY on the server first." }, 409);
      await setMode(u.business_id, b.mode as Mode);
    } else if (b?.rules && typeof b.rules === "object") {
      // A demo shop can't ask for money: its quote pages are public.
      const wrong = await setRules(u.business_id, { ...(b.rules as Record<string, unknown>), ...(u.demo ? { upi: "" } : {}) });
      if (wrong) return json({ error: wrong }, 400);
    } else if (typeof b?.about === "string") {
      if (b.about.length > MAX_NOTES) return json({ error: "Keep the notes under 4,000 characters." }, 400);
      await setAbout(u.business_id, b.about.trim());
    } else return json({ error: "Please try again." }, 400);
    return json({ settings: await getSettings(u.business_id) });
  });
}
