"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** One side of the order slip. A row is its label, its value, an old value to cross out, and whether to show "?" while it's empty. */
export type Slip = { title: string; no?: string; paper?: "white" | "yellow" | "pink"; rows: [string, string, string?, boolean?][]; stamp?: string; stampAt?: number };

/* What customers send. Left as people type it, like the other sample chats on the site. The first four have a line of their own on the slip. */
const CHATS = ["bhaiya 20 mug chahiye", "sab pe alag naam", "10 January tak", "▶ 0:14", "last price?", "COD milega?", "hello??", "photo bhej diya", "kitna hoga total", "sorry wrong photo", "gift wrap?", "thoda kam karo na", "reply please 🙏", "handle blue ho sakta?"];

function bubble(x: CanvasRenderingContext2D, w: number, h: number, i: number) {
  x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
  const s = CHATS[i], family = getComputedStyle(document.body).fontFamily;
  x.textBaseline = "middle";
  if (s.startsWith("▶")) { // a voice note
    x.fillStyle = "#12795a"; x.beginPath(); x.moveTo(52, h / 2 - 28); x.lineTo(98, h / 2); x.lineTo(52, h / 2 + 28); x.fill();
    for (let k = 0; k < 24; k++) { const a = 10 + 52 * Math.abs(Math.sin(k * 1.7) * Math.cos(k * 0.6)); x.fillStyle = k < 9 ? "#12795a" : "#b9c4bd"; x.fillRect(128 + k * 12, h / 2 - a / 2, 6, a); }
    x.fillStyle = "#6b6a65"; x.font = `500 30px ${family}`; x.fillText(s.slice(2), 426, h / 2 + 2); return;
  }
  let size = 50; x.font = `500 ${size}px ${family}`;
  const wide = x.measureText(s).width; if (wide > w - 76) x.font = `500 ${(size = (size * (w - 76)) / wide)}px ${family}`;
  x.fillStyle = "#1a1a18"; x.fillText(s, 38, h / 2 + 2);
}

// Fetched as soon as this file runs, not once the page has started, so the slip is there sooner.
const load = () => Promise.all([import("@/lib/living"), import("@/lib/living/paper.js")]);
if (typeof window !== "undefined") load().catch(() => {});

/** Tears the first-load slip away, once it has been up long enough to be seen. */
function opened() {
  const { classList } = document.documentElement;
  if (!classList.contains("first-visit")) return;
  setTimeout(() => { classList.add("first-done"); setTimeout(() => classList.remove("first-visit", "first-done"), 700); }, Math.max(0, 1100 - performance.now()));
}

/** Runs a lively page. Everything inside is ordinary HTML that is complete without it. */
export function LivelyRoot({ slips, children }: { slips: Record<string, Slip>; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current!, acts = [...root.querySelectorAll<HTMLElement>("[data-act]")].map((el) => [el, el.innerHTML] as const);
    // On a phone the slip hangs right under the words, and how long those are depends on the language. The styles use --under.
    const fit = () => { for (const pin of root.querySelectorAll<HTMLElement>("[data-pin]")) { const ends = [...pin.querySelectorAll<HTMLElement>(".l-words, .l-hero-in > :last-child")].map((x) => x.offsetTop + x.offsetHeight); if (ends.length) pin.style.setProperty("--under", `${Math.max(...ends)}px`); } };
    fit();
    document.fonts.ready.then(fit);
    addEventListener("resize", fit);
    let gone = false, page: { destroy(): void } | null = null;
    // Starting is work for the browser, so it waits until a change of look has finished moving.
    const moving = (document as { activeViewTransition?: { finished: Promise<void> } | null }).activeViewTransition?.finished.catch(() => {});
    Promise.all([load(), moving]).then(([[L, { paper }]]) => {
      if (gone) return;
      L.part("paper", paper);
      page = L.mount(root, { slips: structuredClone(slips), faces: { count: CHATS.length, draw: bubble } });
    }).catch(() => root.classList.add("is-still")).then(opened); // couldn't load: the page stays still, and is all there
    return () => {
      gone = true;
      document.documentElement.style.backgroundColor = "";
      removeEventListener("resize", fit);
      page?.destroy();
      root.classList.remove("is-ready", "is-still", "on-dark");
      // The engine splits these words into letters. Put them back, or a second start would split them twice.
      if (page) for (const [el, html] of acts) { el.innerHTML = html; el.removeAttribute("aria-label"); el.removeAttribute("role"); }
    };
  }, [slips]);
  return <div ref={ref} data-living="" className="lively">{children}</div>;
}
