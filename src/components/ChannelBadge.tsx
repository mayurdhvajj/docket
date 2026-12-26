"use client";

import { useTr } from "./app/Frame";

export function ChannelBadge({ ch, size = 16 }: { ch: "whatsapp" | "instagram" | "email" | "website"; size?: number }) {
  const tr = useTr();
  const s = { width: size, height: size };
  if (ch === "whatsapp")
    return (
      <span style={s} className="grid place-items-center rounded-full bg-[#25d366] text-white" title="WhatsApp">
        <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="currentColor" aria-hidden><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm4.6 12.6c-.2.6-1.1 1.1-1.6 1.2-.4 0-.9.1-2.9-.7-2.4-1-4-3.4-4.1-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.6-.3h.5c.2 0 .4 0 .6.4l.8 2c.1.2.1.3 0 .5l-.4.5c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.2.5.3 0 .1 0 .6-.1 1.1Z" /></svg>
      </span>
    );
  if (ch === "instagram")
    return (
      <span style={s} className="grid place-items-center rounded-[5px] bg-[linear-gradient(45deg,#f9a03f,#e1306c,#833ab4)] text-white" title="Instagram">
        <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /></svg>
      </span>
    );
  if (ch === "website")
    return (
      <span style={s} className="grid place-items-center rounded-full bg-ink text-white" title={tr("Website")}>
        <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 2.6 4 5.6 4 9s-1 6.4-4 9c-3-2.6-4-5.6-4-9s1-6.4 4-9Z" /></svg>
      </span>
    );
  return (
    <span style={s} className="grid place-items-center rounded-full bg-[#3b6fe0] text-white" title={tr("Email")}>
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" aria-hidden><rect x="2.5" y="4.5" width="19" height="15" rx="2.5" /><path d="m3 7 9 6 9-6" /></svg>
    </span>
  );
}
