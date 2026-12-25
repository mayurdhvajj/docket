import "server-only";
import type { NextRequest } from "next/server";
import { currentUser, type User } from "./auth";
import { json, sameOrigin } from "./http";
import { AiError } from "./sarvam";
import { WhatsAppError } from "./whatsapp";

/** Runs an app API route for the logged-in person. Writes must come from our own pages. */
export async function asUser(req: NextRequest, run: (u: User) => Promise<Response>): Promise<Response> {
  if (req.method !== "GET" && !sameOrigin(req)) return json({ error: "Not allowed" }, 403);
  const user = await currentUser();
  if (!user) return json({ error: "Please log in again." }, 401);
  try {
    return await run(user);
  } catch (e) {
    if (e instanceof AiError || e instanceof WhatsAppError) return json({ error: e.message }, 502);
    throw e;
  }
}
export const aiOff = () => json({ error: "Turn on AI help under Rules & automation first." }, 409);
export const slowDown = () => json({ error: "That's a lot of AI requests. Wait a few minutes and try again." }, 429);
