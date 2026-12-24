import type { NextRequest } from "next/server";
import { connection } from "next/server";

/** Opens the visitor's email app. The address comes from the server's settings, so it isn't written on any page or in the code. */
export async function GET(req: NextRequest) {
  await connection();
  const to = process.env.CONTACT_EMAIL?.trim() ?? "";
  if (!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]{2,}$/.test(to)) {
    console.error("[docket] CONTACT_EMAIL is not set, so the email button can't work");
    return Response.redirect(new URL("/waitlist", req.url), 302);
  }
  const subject = req.nextUrl.searchParams.get("about") === "data" ? "Data request" : "Question about Docket";
  return new Response(null, { status: 302, headers: { location: `mailto:${to}?subject=${encodeURIComponent(subject)}`, "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
