import { LogoMark } from "@/components/Logo";

/**
 * The first thing a visit shows: an order slip being printed, while the page gets ready behind it. Then it's torn away.
 * app/layout.tsx says whether this is the first page of the visit, LivelyRoot says when the page is ready, and look.css hides it after two seconds whatever happens.
 */
export const FirstLoad = () => (
  <div aria-hidden className="l-first"><div className="l-printer"><p><LogoMark size={36} /><span>docket</span></p><b /><div><div>{[62, 34, 78, 50, 40].map((w, i) => <i key={i} style={{ width: `${w}%`, animationDelay: `${0.55 - i * 0.1}s` }} />)}</div></div></div></div>
);
