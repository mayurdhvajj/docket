"use client";

import { useState } from "react";
import { useTr } from "@/components/app/Frame";
import { btn, cx } from "./styles";
import type { FeatureGroup } from "./Sections";

/** One pad of slips per group of features. Tear off the top slip to see the next. */
export function SlipPads({ groups }: { groups: FeatureGroup[] }) {
  return <div className="l-pads">{groups.map((g, i) => <Pad key={g.g} group={g} paper={["#fffdf6", "#ffe97a", "#ffbccb", "#cdd8ff"][i % 4]} />)}</div>;
}

function Pad({ group: { g, items }, paper }: { group: FeatureGroup; paper: string }) {
  const tr = useTr(), [{ top, torn }, set] = useState({ top: 0, torn: -1 }), n = items.length;
  const tear = () => set({ top: (top + 1) % n, torn: top });
  return (
    <section aria-label={g} className="l-pad l-paper">
      <h3>{g}</h3>
      <div className="l-sheets" onClick={tear}>
        {items.map((x, i) => {
          const under = (i - top + n) % n;
          return (
            <div key={x.t} inert={under > 0} className={cx("l-sheet", i === torn && "l-torn")} style={{ background: paper, zIndex: i === torn ? n + 1 : n - under, rotate: `${[0, 1.6, -1.4, 0.8][under] ?? 0}deg` }} onAnimationEnd={() => set((s) => (s.torn === i ? { ...s, torn: -1 } : s))}>
              <h4>{x.t}</h4>
              {x.d && <p>{x.d}</p>}
              {x.soon && <p className="l-soon"><b>{tr("Coming soon:")}</b> {x.soon}</p>}
            </div>
          );
        })}
      </div>
      <p role="status" className="sr-only">{torn < 0 && top === 0 ? "" : items[top].t}</p>
      <div className="l-pad-foot"><button type="button" onClick={tear} className={cx(btn.base, btn.primary, btn.md)}>{tr("Next slip")}</button><span aria-hidden>{top + 1}/{n}</span></div>
    </section>
  );
}
