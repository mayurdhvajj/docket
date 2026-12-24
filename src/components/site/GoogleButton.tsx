"use client";

import { useEffect, useRef, useState } from "react";
import { useNear } from "@/lib/useNear";

/**
 * Google's official "Sign in with Google" button (Google Identity Services).
 * Gives back an ID token; the server checks it with Google before trusting the email.
 * Renders nothing until NEXT_PUBLIC_GOOGLE_CLIENT_ID is set.
 */

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export type GoogleProfile = { credential: string; email: string; name: string; picture?: string };

type Gsi = {
  accounts: {
    id: {
      initialize(o: { client_id: string; callback: (r: { credential: string }) => void; auto_select?: boolean; context?: string; ux_mode?: string; use_fedcm_for_prompt?: boolean }): void;
      renderButton(el: HTMLElement, o: Record<string, unknown>): void;
      disableAutoSelect(): void;
    };
  };
};
declare global {
  interface Window { google?: Gsi }
}

let loader: Promise<Gsi> | null = null;
function loadGsi(): Promise<Gsi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  loader ??= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("Google sign-in unavailable")));
    s.onerror = () => { loader = null; reject(new Error("Google sign-in unavailable")); };
    document.head.appendChild(s);
  });
  return loader;
}

/** Reads the name and email inside Google's token, only to fill the form. The server verifies the token itself. */
function decode(credential: string): GoogleProfile | null {
  try {
    const part = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(Array.from(atob(part), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join(""));
    const p = JSON.parse(json) as { email?: string; name?: string; picture?: string };
    return p.email ? { credential, email: p.email, name: p.name ?? "", picture: p.picture } : null;
  } catch {
    return null;
  }
}

export function GoogleButton({ onSignIn, text = "continue_with", theme = "outline", width = 320 }: { onSignIn: (p: GoogleProfile) => void; text?: "continue_with" | "signup_with" | "signin_with"; theme?: "outline" | "filled_black" | "filled_blue"; width?: number }) {
  // Google's script loads only when the button is about to be seen.
  const [ref, near] = useNear<HTMLDivElement>();
  const cb = useRef(onSignIn);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    cb.current = onSignIn;
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !near) return;
    let alive = true;
    loadGsi()
      .then((g) => {
        if (!alive || !ref.current) return;
        g.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (r) => { const p = decode(r.credential); if (p) cb.current(p); },
          context: "signup",
          use_fedcm_for_prompt: true,
        });
        g.accounts.id.renderButton(ref.current, { type: "standard", theme, size: "large", shape: "pill", text, logo_alignment: "left", width });
      })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [near, ref, text, theme, width]);

  if (!GOOGLE_CLIENT_ID || failed) return null;
  return <div ref={ref} className="flex min-h-[44px] justify-center" />;
}
