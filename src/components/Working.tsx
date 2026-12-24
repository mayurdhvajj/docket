import { Loader2 } from "lucide-react";

/** A small spinner beside a button's words while it works. */
export const Working = ({ children }: { children: React.ReactNode }) => (
  <span role="status" className="inline-flex items-center justify-center gap-2"><Loader2 size={16} aria-hidden className="shrink-0 animate-spin" />{children}</span>
);
