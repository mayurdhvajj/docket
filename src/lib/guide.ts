// The path through the live demo: one order, from the first message to the payment.

import type { Thread } from "./inbox";

export const GUIDE = [
  { do: "Send an order", hint: "Type or record what you need, in any language you like. Or press the first example.", see: "Docket fills in the order and asks for what's missing." },
  { do: "Answer what Docket asks", hint: "Give the missing detail, and Docket works out the price.", see: "You get a price made from the shop's own price list." },
  { do: "Ask for a discount", hint: "Docket can go lower, but only as far as the shop allows.", see: "The price drops, but never below the shop's minimum profit." },
  { do: "Say yes", hint: "Docket confirms the order and plans the work.", see: "The order is confirmed and the shop gets a to-do list." },
  { do: "Say you've paid", hint: "Docket won't just believe it. Watch it ask the owner.", see: "Docket asks the owner to check the money first." },
] as const;

/** The step the visitor is on, or GUIDE.length once the order has gone all the way. Read from the order itself, so any wording and any route gets there. */
export function guideStep(t: Pick<Thread, "order" | "quote" | "history"> | null): number {
  const o = t?.order;
  if (!o || o.status === "cancelled") return 0;
  if (o.status === "new") return 1;
  if (o.status === "quoted") return t.quote?.discount ? 3 : 2;
  return t.history.some((h) => h.who === "docket" && h.what.startsWith("Asked you: Says they've paid")) ? GUIDE.length : 4;
}
