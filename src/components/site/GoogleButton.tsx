"use client";

import { useEffect, useRef, useState } from "react";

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
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onSignIn);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    cb.current = onSignIn;
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !ref.current) return;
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
  }, [text, theme, width]);

  if (!GOOGLE_CLIENT_ID || failed) return null;
  return <div ref={ref} className="flex min-h-[44px] justify-center" />;
}

/** A small "signed in as" chip with a way to undo. */
export function GoogleChip({ profile, onClear, dark = false }: { profile: GoogleProfile; onClear: () => void; dark?: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-3 text-[13.5px] ${dark ? "bg-white/15 text-white" : "border border-line bg-bg-2 text-ink"}`}>
      {profile.picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- Google-hosted avatar, tiny
        <img src={profile.picture} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" />
      ) : (
        <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-[12px] font-bold text-white">{profile.name.slice(0, 1) || "G"}</span>
      )}
      <span className="min-w-0 flex-1 truncate">
        <b className="font-semibold">{profile.name || profile.email}</b> <span className={dark ? "text-white/75" : "text-ink-3"}>· {profile.email}</span>
      </span>
      <span className={`rounded px-1.5 py-px text-[11px] font-semibold ${dark ? "bg-white/20" : "bg-ok-soft text-ok"}`}>Verified</span>
      <button type="button" onClick={onClear} className={`text-[12px] font-semibold underline-offset-2 hover:underline ${dark ? "text-white/80" : "text-ink-3"}`}>Change</button>
    </div>
  );
}
