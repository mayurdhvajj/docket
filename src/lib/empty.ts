// A fresh live workspace: your rules (the sensible defaults), no demo customers or orders.

import { seedRules } from "./seed";
import type { State } from "./types";

export const STATE_VERSION = 4;

export function emptyState(): State {
  return {
    version: STATE_VERSION,
    business: { name: "My business", city: "", owner: "Owner", plan: "Live", inboundEmail: "", upiId: "" },
    rules: { ...seedRules, mode: "copilot" },
    products: [],
    suppliers: [],
    customers: [],
    conversations: [],
    messages: [],
    enquiries: [],
    quotes: [],
    orders: [],
    payments: [],
    expenses: [],
    followUps: [],
    history: [],
    integrations: [
      { id: "whatsapp", name: "WhatsApp Business", status: "available", detail: "Meta WhatsApp Cloud API" },
      { id: "instagram", name: "Instagram DMs", status: "available", detail: "Instagram Messaging API" },
    ],
    assistant: [],
    seq: 0,
  };
}
