// A small drawn face for each customer. WhatsApp doesn't share profile pictures, so everyone gets one of these instead.
// It is worked out from the name, so the same customer looks the same on every screen. Nothing is saved or sent anywhere.

/** Background, face, and the colour the features are drawn in. */
const COLOURS = [
  ["#ffd9c7", "#ff7a45", "#3b1405"], ["#d5efe3", "#2f9e78", "#ffffff"], ["#dce6ff", "#5b7fe6", "#ffffff"], ["#ffe9b8", "#f2b233", "#3d2a00"], ["#f3dcf5", "#a65fb5", "#ffffff"],
  ["#d3eef2", "#3a9fb0", "#ffffff"], ["#ffdbe3", "#e8668a", "#ffffff"], ["#e6ecc9", "#94a83a", "#232a05"], ["#e9e0d6", "#9a7355", "#ffffff"], ["#e2ddfb", "#7b69d6", "#ffffff"],
];
const MOUTHS = ["M13.5 21.5q4.5 4.5 9 0", "M14.5 22q3.5 2.5 7 0", "M14 21.5h8a4 4 0 0 1-8 0Z", "M15 22.5h6"];

export function Avatar({ name, size = 38 }: { name: string; size?: number }) {
  let n = 2166136261;
  for (const c of name.trim().toLowerCase()) n = Math.imul(n ^ c.codePointAt(0)!, 16777619) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); n = (n ^ (n >>> 16)) >>> 0; // so names that differ by a letter don't look alike
  const pick = (from: number, of: number) => (n >>> from) % of;
  const [back, face, ink] = COLOURS[pick(0, COLOURS.length)], mouth = MOUTHS[pick(5, MOUTHS.length)];
  const tilt = pick(9, 25) - 12, x = pick(13, 7) - 3, round = [18, 13, 9][pick(17, 3)], apart = 3.6 + pick(20, 3) * 0.7, wink = pick(23, 6) === 0;
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 36 36" className="shrink-0 rounded-full">
      <rect width="36" height="36" fill={back} />
      <g transform={`translate(${x} 0) rotate(${tilt} 18 20)`}>
        <rect x="3" y="7" width="30" height="36" rx={round} fill={face} />
        <g fill={ink}>
          <ellipse cx={18 - apart} cy="16.5" rx="1.5" ry="1.9" />
          {wink ? <path d={`M${18 + apart - 2} 16.8q2 -2 4 0`} fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" /> : <ellipse cx={18 + apart} cy="16.5" rx="1.5" ry="1.9" />}
        </g>
        <path d={mouth} fill={mouth.endsWith("Z") ? ink : "none"} stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
