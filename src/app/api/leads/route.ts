import type { NextRequest } from "next/server";
import { clientIp } from "@/server/auth";
import { json, readJson } from "@/server/http";
import { saveLead, type LeadInput } from "@/server/leads";
import { verifyGoogleToken } from "@/server/google";

// Public: waitlist and sign-up forms on the website.

const CHANNELS = ["WhatsApp", "Instagram", "Email", "Website"];
const VOLUMES = ["Under 20", "20–100", "100–500", "500+"];

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ").slice(0, max) : null);

// 6 submissions per 10 minutes per address.
const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length <= 6;
}

export async function POST(req: NextRequest) {
  const b = await readJson<Record<string, unknown>>(req, 12_000);
  if (!b) return json({ error: "Please check the form and try again" }, 400);
  if (typeof b.website === "string" && b.website) return json({ ok: true }); // honeypot field, filled only by bots
  if (!allowed(clientIp(req))) return json({ error: "Too many attempts. Please try again in a few minutes." }, 429);

  const kind = b.kind === "signup" ? "signup" : "waitlist";
  const digits = typeof b.phone === "string" ? b.phone.replace(/\D/g, "") : "";
  const phone = digits.length === 10 ? `91${digits}` : digits.length >= 11 && digits.length <= 15 ? digits : null;
  // "Continue with Google": Google confirms the email, so it replaces whatever the form sent.
  const google = typeof b.googleCredential === "string" && b.googleCredential ? await verifyGoogleToken(b.googleCredential) : null;
  if (b.googleCredential && !google) return json({ error: "Google sign-in expired or couldn't be checked. Please sign in again or type your email." }, 400);
  const email = google?.email ?? text(b.email, 200)?.toLowerCase() ?? null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Please enter a valid email address" }, 400);
  const business = text(b.business, 120);
  // Signed in with Google: that's enough to reach them, everything else is optional.
  // Without Google: we need a business name and a WhatsApp number.
  if (digits && !phone) return json({ error: "Please enter a valid WhatsApp number" }, 400);
  if (!google) {
    if (!business) return json({ error: "Please enter your business name" }, 400);
    if (!phone) return json({ error: "Please enter a valid WhatsApp number" }, 400);
  }

  const lead: LeadInput = {
    kind,
    business,
    phone,
    email,
    name: text(b.name, 100) ?? (google?.name ? text(google.name, 100) : null),
    category: text(b.category, 80),
    city: text(b.city, 80),
    channels: Array.isArray(b.channels) ? b.channels.filter((c) => CHANNELS.includes(String(c))).join(", ") || null : null,
    volume: VOLUMES.includes(String(b.volume)) ? String(b.volume) : null,
    message: text(b.message, 1500),
    source: text(b.source, 60),
    google_id: google?.sub ?? null,
    verified: google ? "google" : null,
  };
  if (kind === "signup") {
    if (!lead.name) return json({ error: "Please enter your name" }, 400);
    if (!email) return json({ error: "Please enter your email" }, 400);
    if (b.consent !== true) return json({ error: "Please agree to the Terms and Privacy Policy" }, 400);
  }
  try {
    const r = await saveLead(lead);
    return json({ ok: true, status: r });
  } catch (e) {
    console.error("[docket] could not save lead", e);
    return json({ error: "Something went wrong on our side. Please try again, or message us on WhatsApp." }, 500);
  }
}
