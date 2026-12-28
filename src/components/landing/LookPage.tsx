import { ViewTransition, type ReactNode } from "react";

const slide = { "look-next": "look-next", "look-back": "look-back", default: "none" };

/** Around everything on a homepage, in either look, so one can slide out as the other slides in. */
export const LookPage = ({ children }: { children: ReactNode }) => <ViewTransition name="look-page" share={slide} default="none">{children}</ViewTransition>;
