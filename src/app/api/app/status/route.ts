import type { NextRequest } from "next/server";
import { config, instagramReady, whatsappReady } from "@/server/config";
import { recentEvents } from "@/server/db";
import { checkInstagram, checkWhatsApp } from "@/server/meta";
import { json, owner, unauthorized } from "@/server/http";

/** Connection status for the Integrations page. Never returns secrets, only whether they are set. */
export async function GET(req: NextRequest) {
  if (!owner(req)) return unauthorized();
  const check = req.nextUrl.searchParams.get("check") === "1";
  const base = config.publicUrl();
  const [wa, ig] = check ? await Promise.all([checkWhatsApp(), checkInstagram()]) : [null, null];
  return json({
    publicUrl: base,
    publicUrlSet: !!process.env.PUBLIC_BASE_URL,
    verifyTokenSet: !!config.verifyToken(),
    whatsapp: {
      webhookUrl: `${base}/api/webhooks/whatsapp`,
      tokenSet: !!config.whatsapp.token(),
      phoneNumberIdSet: !!config.whatsapp.phoneNumberId(),
      appSecretSet: !!config.whatsapp.appSecret(),
      ready: whatsappReady(),
      check: wa,
      events: await recentEvents("whatsapp"),
    },
    instagram: {
      webhookUrl: `${base}/api/webhooks/instagram`,
      tokenSet: !!config.instagram.token(),
      appSecretSet: !!config.instagram.appSecret(),
      host: config.instagram.host(),
      ready: instagramReady(),
      check: ig,
      events: await recentEvents("instagram"),
    },
  });
}
