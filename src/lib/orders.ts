// Shapes shared by the orders screens and their API.

import type { Draft, Mode, Quote } from "./desk";
import type { Lang } from "./tr";

export const STAGES = ["new", "quoted", "confirmed", "making", "ready", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = { new: "New enquiry", quoted: "Quote sent", confirmed: "Confirmed", making: "Making", ready: "Ready", shipped: "Shipped", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };
/** What the button says that moves an order to this stage. */
export const NEXT: Partial<Record<Stage, string>> = { quoted: "Mark quote sent", confirmed: "Mark confirmed", making: "Start making", ready: "Mark ready", shipped: "Mark shipped", out_for_delivery: "Send for delivery", delivered: "Mark delivered" };
/** Stages that only orders from a website have. A chat order goes from ready to delivered. */
export const SITE_ONLY: Stage[] = ["shipped", "out_for_delivery", "returned"];
export const isClosed = (s: Stage) => s === "delivered" || s === "cancelled" || s === "returned";
/** Agreed, and not called off since. */
export const isSold = (s: Stage) => !["new", "quoted", "cancelled", "returned"].includes(s);
/** Nothing is left to make. */
export const isMade = (s: Stage) => s === "ready" || s === "shipped" || s === "out_for_delivery" || s === "delivered";

/** What an order says. AI can suggest these from the chat; the owner checks and saves them. */
export type OrderFields = {
  product: string | null;
  quantity: number | null;
  /** Sizes, colours, names to print and anything else that matters. */
  details: string | null;
  /** yyyy-mm-dd */
  due: string | null;
  budget: number | null;
  address: string | null;
};
export type Order = OrderFields & { id: string; conversation_id: string; number: number; status: Stage; total: number | null; /** Money the owner has seen arrive. */ paid: number; edited: number; updated_at: string; /** The website's own order number, or null if it came from a chat. */ external_id: string | null; /** What the customer filled in for a website order: who a gift is for, a message, a photo link. Told to nobody but the shop and that customer. */ personal: string | null };
export type OrderCard = Order & { customer: string; /** Tasks planned for this order, and how many are done. */ tasks: number; tasks_done: number };

/** An order the owner asked for on a call, with the stage a tap moves it to. Null means: open the chat instead. */
export type Ready = { id: string; number: number; chat: string; customer: string; what: string; to: Stage | null };

/** "28 × T-shirts". A single item needs no count. */
export const summary = (o: OrderFields) => `${o.quantity && o.quantity > 1 ? `${o.quantity} × ` : ""}${o.product ?? "Not clear yet"}`;

export const missing = (o: OrderFields & { external_id?: string | null }) =>
  (o.external_id ? [] : [["product", "product"], ["quantity", "quantity"], ["due", "delivery date"], ["address", "address"]] as const).filter(([k]) => o[k] === null || o[k] === "").map(([, label]) => label);

export type Attention = { id: string; chat: string; who: string; what: string; tone: "bad" | "warn" | "neutral" };
export type Overview = {
  newCustomers: number; newCustomersBefore: number; waiting: number; active: number; monthTotal: number;
  days: { day: string; total: number }[];
  /** Quotes in the last 30 days. */
  quotes: { sent: number; accepted: number; margin: number | null };
  tasks: { id: string; title: string; due: string; chat: string; who: string; number: number }[];
  attention: Attention[];
  due: OrderCard[];
  /** New customers per day, the last 7 days. */
  enquiries: number[];
  /** Replies sent in the last 7 days, and how many Docket sent by itself. */
  replies: { all: number; docket: number; days: number[] };
  /** Agreed prices not yet received. */
  owed: { amount: number; customers: number };
  /** Profit in quotes customers said yes to in the last 7 days. */
  profit: { total: number; margin: number | null; days: number[] };
  /** Quotes customers haven't answered yet. */
  open: { count: number; worth: number };
  /** Agreed orders that are late, or due within 2 days and not ready. */
  risk: { number: number; customer: string }[];
  /** Replies written and waiting for the owner. */
  drafts: number;
};
/** Shown around every screen. */
export type FrameInfo = { demo: boolean; mode: Mode; needs: number; quotes: number; replies: number; byDocket: number; /** The voice assistant is set up. */ talk: boolean; /** The language of the owner's screens, from a cookie. */ lang: Lang };
export type QuoteCard = { order: OrderCard; quote: Quote | null; /** The message waiting to be sent with this quote. */ draft: Draft | null };

/** Languages Sarvam can translate a reply into. */
export const LANGUAGES = {
  "hi-IN": "Hindi", "bn-IN": "Bengali", "gu-IN": "Gujarati", "kn-IN": "Kannada", "ml-IN": "Malayalam", "mr-IN": "Marathi",
  "od-IN": "Odia", "pa-IN": "Punjabi", "ta-IN": "Tamil", "te-IN": "Telugu", "en-IN": "English",
} as const;
export type Language = keyof typeof LANGUAGES;
