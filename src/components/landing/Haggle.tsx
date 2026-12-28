"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useTr } from "@/components/app/Frame";
import { DEFAULT_RULES, lowest, sums, type Line } from "@/lib/desk";
import { inr, pct } from "@/lib/format";
import { btn, cx } from "./styles";

const MUGS: Line[] = [{ item: null, name: "Printed mug", quantity: 20, price: 240, cost: 165, prep: 2 }], RULES = { ...DEFAULT_RULES, minMargin: 25, maxDiscount: 15 };
const FULL = sums(MUGS, RULES).total, FLOOR = lowest(MUGS, RULES), STEP = 100;

/** Ask for a discount until Docket says no. The sums and the limit are the ones real orders use, from lib/desk. */
export function Haggle() {
  const tr = useTr();
  const [asks, setAsks] = useState(0), told = useRef(0);
  const at = (n: number) => sums(MUGS, RULES, Math.min(n * STEP, FULL - FLOOR)), now = at(asks), before = at(Math.max(0, asks - 1)), refused = asks > 0 && now.total === before.total;

  // the paper slip next to it follows
  useEffect(() => {
    if (told.current === asks) return;
    told.current = asks;
    dispatchEvent(new CustomEvent("docket:price", { detail: { price: inr(now.total), was: asks && !refused ? inr(before.total) : "", margin: pct(now.margin), refuse: refused } }));
  }, [asks, now.total, now.margin, before.total, refused]);

  return (
    <div className="mt-8 max-w-md">
      <div className="flex flex-col gap-2.5 text-[17px] leading-snug">
        {asks > 0 && <p key={`ask${asks}`} className="animate-rise self-start rounded-2xl rounded-bl-md bg-white px-4 py-3">{tr("Can you do it for less?")}</p>}
        <p key={`say${asks}`} role="status" className="animate-rise self-end rounded-2xl rounded-br-md bg-wa px-4 py-3">
          {refused ? tr(`${inr(now.total)} is the lowest I can go.`) : asks ? tr(`I can do ${inr(now.total)}.`) : tr(`20 printed mugs will be ${inr(now.total)}.`)}
        </p>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setAsks(asks + 1)} className={cx(btn.base, btn.primary, btn.lg)}>{tr("Can you do it for less?")}</button>
        {asks > 0 && <button type="button" onClick={() => setAsks(0)} className="h-12 px-2 text-[16px] font-medium underline underline-offset-4">{tr("Start again")}</button>}
      </div>
      {/* People stop after one try unless they're told there's more. The room for it is kept, so nothing jumps. */}
      <p className={cx("mt-3 flex min-h-7 items-center gap-2 text-[17px] font-medium", asks > 0 && !refused ? "animate-rise" : "invisible")}><ArrowUp size={18} aria-hidden className="shrink-0 motion-safe:animate-bounce" />{tr("Press it again. The price may go lower.")}</p>
      <p className="mt-4 text-[14px] text-ink-2">{tr("An example order. The shop's cost and profit are on the slip, and customers never see them.")}</p>
    </div>
  );
}
