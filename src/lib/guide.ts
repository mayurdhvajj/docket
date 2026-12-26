// The path through the live demo: one order as the customer, then two things as the owner.

import type { Thread } from "./inbox";

export const GUIDE = [
  { do: "Send an order", hint: "Type or record what you need, in any language you like. Or press the first example.", see: "Docket fills in the order and asks for what's missing." },
  { do: "Answer what Docket asks", hint: "Give the missing detail, and Docket works out the price.", see: "You get a price made from the shop's own price list." },
  { do: "Ask for a discount", hint: "Docket can go lower, but only as far as the shop allows.", see: "The price drops, but never below the shop's minimum profit." },
  { do: "Say yes", hint: "Docket confirms the order and plans the work.", see: "The order is confirmed and the shop gets a to-do list." },
  { do: "Say you've paid", hint: "Docket won't just believe it. Watch it ask the owner.", see: "Docket asks the owner to check the money first." },
  { do: "Now be the owner: ask out loud", hint: "Press Talk and say “Who should I reply to?”, in your own language.", see: "Docket answers out loud, with links to the customers." },
  { do: "Let Docket pick what's first", hint: "The shop has more waiting. An agent reads it and picks three things to do.", see: "You get three things to do, with messages ready to send." },
] as const;
/** How many steps the visitor takes as the customer. The two after them are done by pressing a button, as the owner. */
export const ORDER_STEPS = 5;
export type OwnerStep = "talk" | "catchup";

/** The step the visitor is on, or GUIDE.length once the order has gone all the way. Read from the order itself, so any wording and any route gets there. */
export function guideStep(t: Pick<Thread, "order" | "quote" | "history"> | null, done: readonly OwnerStep[] = []): number {
  const o = t?.order;
  if (!o || o.status === "cancelled") return 0;
  if (o.status === "new") return 1;
  if (o.status === "quoted") return t.quote?.discount ? 3 : 2;
  if (!t.history.some((h) => h.who === "docket" && h.what.startsWith("Asked you: Says they've paid"))) return 4;
  return !done.includes("talk") ? ORDER_STEPS : !done.includes("catchup") ? ORDER_STEPS + 1 : GUIDE.length;
}
