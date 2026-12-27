// Shapes shared by the inbox screen and its API.

import type { Draft, HistoryItem, Mode, Quote, Task } from "./desk";
import type { Order } from "./orders";

/** Where a customer writes from. */
export type Via = "whatsapp" | "instagram" | "website";
export type ConversationItem = { id: string; via: Via; name: string | null; phone: string | null; body: string; direction: "in" | "out"; at: string; unread: number; /** The last message was sent by Docket on its own. */ by_ai: number; /** Why the owner is needed, or null. */ needs: string | null };
export type MessageItem = { id: string; direction: "in" | "out"; type: string; body: string; at: string; received_at: string; status: string; error: string | null; /** Has a photo, recording or file to open. */ media: boolean; /** Docket also sent this reply as a voice note. */ voice: boolean; /** What a voice note says. */ transcript: string | null; by_ai: number };
export type OrderFile = { order: Order; quote: Quote | null; tasks: Task[]; /** Rupees to pay before work starts. */ advance: number };
export type Thread = { id: string; via: Via; name: string | null; phone: string | null; messages: MessageItem[]; /** When free replies close, or null if the customer hasn't written. */ closesAt: string | null; order: Order | null; /** AI help is set up and switched on. */ ai: boolean; mode: Mode; paused: boolean; draft: Draft | null; quote: Quote | null; tasks: Task[]; /** Every open order in this chat. The first one is the order above. */ orders: OrderFile[]; history: HistoryItem[]; /** Rupees to pay before work starts. */ advance: number; /** Set for a customer from the shop's website. There is no chat with them. */ site: { email: string | null } | null };
/** The key a shop's website uses: its last letters, and when it was made. */
export type SiteKey = { end: string; at: string };
/** How a shop's website is connected. `url` is where Docket sends changes, `error` why the last one didn't arrive. */
export type SiteLink = { key: SiteKey | null; url: string | null; error: string | null; demo: boolean };
export type TemplateItem = { name: string; language: string; body: string; fields: string[] };

/** Meta allows free-form replies for 24 hours after the customer's last message. */
export const WINDOW_MS = 24 * 60 * 60_000;
export const MAX_TEXT = 4096;
