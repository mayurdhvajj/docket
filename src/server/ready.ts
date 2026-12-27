import "server-only";

// On a call the owner can say "confirm order 1005". Saying it changes nothing: it puts a button on the screen, and the owner taps it.
// Sarvam Prism only tells what kind of request it is. Which orders it can be about is worked out here.

import { isClosed, isSold, summary, type OrderCard, type Ready, type Stage } from "@/lib/orders";
import { readyRequest, westernDigits, type Wish } from "./order-prompt";
import { listOrders } from "./orders";
import { decisions } from "./sarvam";

/** The stages an order can be in for each step to make sense. */
const FROM: Partial<Record<Wish, { to: Stage; from: Stage[] }>> = {
  confirm: { to: "confirmed", from: ["new", "quoted"] },
  start: { to: "making", from: ["confirmed"] },
  ready: { to: "ready", from: ["confirmed", "making"] },
  delivered: { to: "delivered", from: ["ready", "shipped", "out_for_delivery"] },
};
const fits = (wish: Wish, o: OrderCard) => (wish === "paid" ? isSold(o.status) && (o.total ?? 0) > o.paid : !isClosed(o.status) && !!FROM[wish]?.from.includes(o.status));

/** Up to three orders the owner may mean. `none` is true when they asked for something, but no order fits. */
export async function getReady(business: string, said: string): Promise<{ orders: Ready[]; none: boolean }> {
  const { wish: a } = await decisions(readyRequest(said)), wish = (a?.choice ?? "none") as Wish;
  if ((a?.confidence ?? 0) < 0.6 || (wish !== "paid" && !FROM[wish])) return { orders: [], none: false };
  const all = await listOrders(business), named = (westernDigits(said).match(/\d+/g) ?? []).map(Number).filter((n) => n >= 1000);
  // The ones a tap can finish come first.
  const orders = all.filter((o) => fits(wish, o) && (!named.length || named.includes(o.number))).sort((a, b) => Number(!a.total) - Number(!b.total)).slice(0, 3);
  // Money is entered beside the chat, after a look at the account. An order without a price needs one first.
  return { none: !orders.length, orders: orders.map((o) => ({ id: o.id, number: o.number, chat: o.conversation_id, customer: o.customer, what: summary(o), to: wish === "paid" || !o.total ? null : FROM[wish]!.to })) };
}
