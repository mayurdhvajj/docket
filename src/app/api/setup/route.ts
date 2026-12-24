import type { NextRequest } from "next/server";
import { allowAttempt, safeEqual, startSession } from "@/server/auth";
import { json, readJson, sameOrigin } from "@/server/http";
import { createFirstBusiness, setupOpen } from "@/server/setup";
import { checkNumber, subscribe, WhatsAppError } from "@/server/whatsapp";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  if (!(await setupOpen())) return json({ error: "Setup is already done. Log in instead." }, 404);
  if (!(await allowAttempt("setup", 20))) return json({ error: "Too many tries. Wait 15 minutes and try again." }, 429);
  const b = (await readJson<Record<string, unknown>>(req, 4_000)) ?? {};
  const get = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, 200) : "");
  if (!safeEqual(get("code"), process.env.DOCKET_SETUP_CODE!.trim())) return json({ error: "That setup code isn't right. Copy DOCKET_SETUP_CODE from your .env file." }, 403);

  const business = get("business"), email = get("email").toLowerCase(), phoneNumberId = get("phoneNumberId"), wabaId = get("wabaId");
  const password = typeof b.password === "string" ? b.password : "";
  if (!business) return json({ error: "Enter your business name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
  if (password.length < 10 || password.length > 200) return json({ error: "Use a password of at least 10 characters." }, 400);
  if (!/^\d{6,30}$/.test(phoneNumberId)) return json({ error: "The phone number ID is a long number from Meta's API setup page, not the phone number itself." }, 400);
  if (!/^\d{6,30}$/.test(wabaId)) return json({ error: "The WhatsApp Business Account ID is a long number from Meta's API setup page." }, 400);

  let displayPhone: string | null;
  try {
    displayPhone = await checkNumber(phoneNumberId);
    await subscribe(wabaId);
  } catch (e) {
    return json({ error: `Meta check failed. ${e instanceof WhatsAppError ? e.message : "Please try again."}` }, 502);
  }
  const user = await createFirstBusiness({ business, email, password, phoneNumberId, wabaId, displayPhone });
  if (!user) return json({ error: "Setup is already done. Log in instead." }, 404);
  await startSession(user);
  return json({ ok: true });
}
