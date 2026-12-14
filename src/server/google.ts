import "server-only";

// "Sign in with Google" on the website forms.
// The browser gets an ID token from Google; we ask Google to check it before trusting the email in it.

export type GoogleUser = { sub: string; email: string; name: string | null; picture: string | null };

export const googleClientId = () => process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

/** Returns the verified Google user, or null if the token is invalid, expired, for another app, or the email isn't verified. */
export async function verifyGoogleToken(idToken: string): Promise<GoogleUser | null> {
  const clientId = googleClientId();
  if (!clientId || !idToken || idToken.length > 4096) return null;
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const t = (await res.json()) as Record<string, string | undefined>;
    const issuerOk = t.iss === "accounts.google.com" || t.iss === "https://accounts.google.com";
    const fresh = Number(t.exp) * 1000 > Date.now();
    if (t.aud !== clientId || !issuerOk || !fresh || t.email_verified !== "true" || !t.email || !t.sub) return null;
    return { sub: t.sub, email: t.email.toLowerCase(), name: t.name ?? null, picture: t.picture ?? null };
  } catch {
    return null;
  }
}
