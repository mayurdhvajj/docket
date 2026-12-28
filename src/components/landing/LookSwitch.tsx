"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { use, useEffect, useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { createPortal } from "react-dom";
import { useTr } from "@/components/app/Frame";
import { LOOK_COOKIE, sitePath } from "@/lib/tr";
import { LookSkeleton, type Look } from "./LookSkeleton";
import { cx } from "./styles";

function keep(look: Look) { document.cookie = `${LOOK_COOKIE}=${look}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`; }

const LOOKS = [["lively", "/", "Lively"], ["classic", "/classic", "Classic"]] as const;
const SLIDE = { duration: 520, easing: "cubic-bezier(.65,0,.15,1)", fill: "forwards" } as const;
// Only a change of look moves these. look.css has the movement.
const glide = { "look-next": "look-glide", "look-back": "look-glide", default: "none" };

/**
 * One change of look at a time. The new page can be ready at any moment, also halfway through its skeleton's slide, and would cut the movement short.
 * So it waits at this gate: it's let in at once if it's here quickly, and otherwise only when the skeleton has finished sliding.
 */
let gate: { look: Look; open: Promise<void>; arrived: () => void } | null = null;
function change(look: Look, slow: () => void) {
  let letIn = () => {}, late = false;
  const { dataset } = document.documentElement;
  dataset.lookMoving = ""; // look.css leaves out what's below the screen until the movement is over
  setTimeout(() => delete dataset.lookMoving, 6000); // in case the page never comes
  const open = new Promise<void>((ok) => { letIn = ok; });
  const wait = setTimeout(() => { late = true; slow(); setTimeout(letIn, SLIDE.duration + 40); }, 220);
  gate = { look, open, arrived: () => { if (!late) { clearTimeout(wait); letIn(); } } };
}

/**
 * Picks the homepage's look, and remembers it in this browser.
 * The other look is loaded along with this one, so changing is one movement: Classic comes in from the right and Lively from the left, as they sit in the switch,
 * and the switch glides from its place on one page to its place on the other. If the other look isn't here yet, its skeleton slides in first.
 */
export function LookSwitch({ now }: { now: Look }) {
  const tr = useTr(), here = useRef<HTMLElement>(null), sheet = useRef<HTMLDivElement>(null), flying = useRef<HTMLDivElement>(null);
  const [warm, setWarm] = useState(false), [going, setGoing] = useState<{ into: Element; from: DOMRect } | null>(null);
  const names = { lively: tr("Lively"), classic: tr("Classic") }, other: Look = now === "classic" ? "lively" : "classic";
  usePathname(); // so a page Next has kept is drawn again when it comes back, and stops at the gate too
  const entry = gate?.look === now ? gate : null;
  if (entry) { entry.arrived(); use(entry.open); }

  // Both looks are loaded from the start, so changing never waits for the network.
  useLayoutEffect(() => { if (gate?.look === now) { gate.arrived(); gate = null; } });
  useEffect(() => {
    const start = setTimeout(() => {
      setWarm(true);
      // "next dev" doesn't load pages ahead. Asking for it once at least gets it built.
      if (process.env.NODE_ENV === "development") fetch(sitePath(tr.lang, now === "classic" ? "/" : "/classic"), { headers: { rsc: "1" } }).catch(() => {});
    });
    const done = setTimeout(() => { delete document.documentElement.dataset.lookWaited; delete document.documentElement.dataset.lookMoving; }, 750);
    return () => { clearTimeout(start); clearTimeout(done); setGoing(null); }; // Next keeps the page you leave, so it must not come back with the skeleton still on it
  }, [now, tr.lang]);

  const slow = () => {
    const into = document.querySelector("header")?.parentElement;
    if (into && here.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) setGoing({ into, from: here.current.getBoundingClientRect() });
  };

  useLayoutEffect(() => {
    if (!going) return;
    const dir = other === "classic" ? 1 : -1, header = document.querySelector("header"), main = document.querySelector("main"), { from } = going;
    const to = sheet.current!.querySelector("[data-slot]")!.getBoundingClientRect(), at = sheet.current!.getBoundingClientRect();
    const left = to.left - at.left + (other === "classic" ? (to.width - from.width) / 2 : 0);
    header?.classList.add("look-going");
    document.documentElement.dataset.lookWaited = ""; // the page then fades in over its skeleton, with no second slide
    const moves = [
      sheet.current!.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: "none" }], SLIDE),
      flying.current!.animate([{ transform: "none" }, { transform: `translate(${left - from.left}px, ${to.top - at.top - from.top}px)` }], SLIDE),
      flying.current!.querySelector("[data-thumb]")!.animate([{ transform: dir > 0 ? "none" : "translateX(100%)" }, { transform: dir > 0 ? "translateX(100%)" : "none" }], SLIDE),
      main?.animate([{ transform: "none" }, { transform: `translateX(${dir * -100}%)` }], SLIDE),
    ];
    return () => { moves.forEach((m) => m?.cancel()); header?.classList.remove("look-going"); };
  }, [going, other]);

  const box = "relative inline-grid grid-cols-2 rounded-full border border-ink/20 p-1 text-[14px] font-medium", side = "flex h-11 items-center justify-center rounded-full px-5 transition-colors duration-300";
  const thumb = <span data-thumb aria-hidden className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-ink" style={{ transform: now === "classic" ? "translateX(100%)" : "none" }} />;
  return (
    <>
      <ViewTransition name="look-switch" share={glide} default="none">
        <nav ref={here} aria-label={tr("Look of this page")} className={cx(box, going && "invisible")}>
          <ViewTransition name="look-thumb" share={glide} default="none">{thumb}</ViewTransition>
          <ViewTransition name="look-names" share={glide} default="none">
            <div className="relative col-span-2 grid grid-cols-2">
              {LOOKS.map(([look, path]) => (
                <Link
                  key={look}
                  href={sitePath(tr.lang, path)}
                  prefetch={look === other && warm}
                  transitionTypes={[look === "classic" ? "look-next" : "look-back"]}
                  aria-current={now === look ? "page" : undefined}
                  className={cx(side, now === look ? "text-white" : "text-ink hover:bg-ink/10")}
                  onNavigate={() => change(look, slow)}
                  onClick={(e) => { keep(look); if (look === now && !e.metaKey && !e.ctrlKey && !e.shiftKey) e.preventDefault(); }}
                >
                  {names[look]}
                </Link>
              ))}
            </div>
          </ViewTransition>
        </nav>
      </ViewTransition>
      {going && createPortal(
        <div aria-hidden className="look-layer">
          <div ref={sheet} className="absolute inset-0"><LookSkeleton look={other} indian={tr.lang !== "en"} /></div>
          <div ref={flying} className={cx(box, "text-[#1a1a18]")} style={{ position: "absolute", left: going.from.left, top: going.from.top, width: going.from.width }}>
            {thumb}
            {LOOKS.map(([look]) => <span key={look} className={cx(side, "relative", other === look ? "text-white" : "text-ink")}>{names[look]}</span>)}
          </div>
        </div>,
        going.into,
      )}
    </>
  );
}
