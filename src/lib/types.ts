// Core domain types for Docket. Everything is plain JSON so the demo store can persist to localStorage.

export type Channel = "whatsapp" | "instagram" | "email" | "website" | "manual";
export type Lang = "gu" | "hi" | "en";
export type Mode = "copilot" | "semi" | "autopilot";
export type ISODate = string; // "2026-12-14"
export type ISODateTime = string; // "2026-12-14T10:42"

export type Product = {
  id: string;
  name: string;
  emoji: string;
  category: "gift" | "personalised" | "packaging" | "corporate" | "filler";
  cost: number; // purchase cost ₹
  price: number; // standalone selling price ₹
  stock: number;
  tags: string[];
  supplierId: string;
  leadDays: number; // days to procure / produce
  needsPhoto?: boolean;
  needsSize?: boolean;
  active: boolean;
};

export type Supplier = {
  id: string;
  name: string;
  city: string;
  phone: string;
  categories: string[];
  onTimeRate: number; // 0..1
  avgLeadDays: number;
  rating: number; // 1..5
  pendingConfirmations: number;
};

export type Rules = {
  mode: Mode;
  minMargin: number; // %
  maxAutoDiscount: number; // %
  advancePct: number; // %
  prepDays: number;
  noRushDays: number; // never guarantee delivery within N days
  minOrderValue: number;
  freeShippingAbove: number;
  shippingCost: number; // what shipping costs the business
  shippingCharge: number; // what the customer pays when below free threshold
  wrapPerItem: number;
  premiumBoxCost: number;
  standardBoxCost: number;
  premiumPackagingCharge: number; // extra charged to customer for premium
  labourBase: number;
  labourPerItem: number;
  approvalAbove: number; // orders above ₹ need owner approval
  tone: "friendly" | "formal" | "playful";
  languages: "auto" | Lang;
  autoReply: boolean;
  autoQuote: boolean;
  refundsNeedApproval: boolean;
  industry: "gifting" | "bakery" | "corporate" | "printing";
};

export type Requirements = {
  occasion?: string;
  recipient?: string;
  quantity?: number;
  budget?: number;
  packaging?: "standard" | "premium";
  individuallyWrapped?: boolean;
  location?: string;
  pin?: string;
  address?: string;
  deliverBy?: ISODate;
  deliverByText?: string; // e.g. "March" when exact date missing
  personalisation?: boolean;
  likes: string[];
  include: string[]; // product ids explicitly asked for
  exclude: string[]; // product ids explicitly removed
  sizes?: string;
  recipientName?: string;
  message?: string;
  photosReceived?: number;
  language?: Lang;
  notes?: string;
};

export type Intent =
  | "new_enquiry"
  | "modification"
  | "payment_claim"
  | "delivery_enquiry"
  | "urgent"
  | "negotiation"
  | "confirmation"
  | "details"
  | "feedback"
  | "general";

export type Message = {
  id: string;
  convId: string;
  from: "customer" | "ai" | "owner";
  kind: "text" | "voice" | "image" | "pdf";
  text: string; // for voice: the transcript
  at: ISODateTime;
  intents?: Intent[];
  status?: "draft" | "sent" | "rejected";
  needsApproval?: string; // reason the draft waits for the owner
  attachmentName?: string;
  /** Id of the message on WhatsApp / Instagram (inbound and outbound). */
  externalId?: string;
  /** Delivery to the real channel. Absent on demo data and on channels Docket does not send to. */
  delivery?: { status: "queued" | "sent" | "delivered" | "read" | "failed" | "imported" | "not_connected"; error?: string; at?: ISODateTime };
};

export type Customer = {
  id: string;
  name: string;
  phone?: string; // WhatsApp number, digits with country code (e.g. 919876543210)
  handle?: string; // Instagram username
  igId?: string; // Instagram-scoped user id (IGSID) used to reply
  email?: string;
  language: Lang;
  city?: string;
};

export type Conversation = {
  id: string;
  customerId: string;
  channel: Channel;
  aiPaused: boolean;
  takenOver: boolean;
  enquiryId?: string;
  unread: number;
  /** Last customer message time; WhatsApp only allows free-form replies within 24 hours of it. */
  lastInboundAt?: ISODateTime;
};

export type Stage = "new" | "collecting" | "quoted" | "confirmed" | "preparing" | "dispatched" | "delivered" | "lost";

export type Revision = { id: string; at: ISODateTime; field: string; from: string; to: string; source: string; note?: string };
export type Conflict = { id: string; at: ISODateTime; field: string; message: string; options: string[]; resolved?: string };

export type Enquiry = {
  id: string;
  customerId: string;
  convId?: string;
  channel: Channel;
  title: string;
  stage: Stage;
  req: Requirements;
  revisions: Revision[];
  conflicts: Conflict[];
  quoteIds: string[];
  orderId?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  lostReason?: "price" | "timing" | "no_reply" | "other";
};

export type QuoteItem = { productId: string; qty: number; note?: string; customerStatus?: "accepted" | "rejected" | "replace"; replaceNote?: string };

export type Quote = {
  id: string;
  token: string; // for the customer link
  enquiryId: string;
  version: number;
  label: string; // "Recommended", "Romantic", ...
  items: QuoteItem[];
  packaging: "standard" | "premium";
  individuallyWrapped: boolean;
  price: number; // list price before discount
  discountPct: number;
  status: "draft" | "awaiting_approval" | "sent" | "accepted" | "rejected" | "superseded";
  createdAt: ISODateTime;
  sentAt?: ISODateTime;
  acceptedAt?: ISODateTime;
  customerNotes?: string;
};

export type TaskStatus = "todo" | "doing" | "done";
export type Task = { id: string; title: string; due: ISODate; status: TaskStatus; kind: "payment" | "collect" | "purchase" | "produce" | "pack" | "qc" | "ship" | "other"; productId?: string };

export type Payment = {
  id: string;
  orderId: string;
  amount: number;
  kind: "advance" | "balance" | "refund";
  method: "upi" | "card" | "bank" | "cash" | "link";
  status: "link_sent" | "claimed" | "verified" | "failed" | "refunded";
  ref?: string;
  at: ISODateTime;
  screenshot?: boolean;
};

export type Expense = { id: string; orderId?: string; supplierId?: string; category: "supplier" | "packaging" | "shipping" | "labour" | "other"; amount: number; note: string; at: ISODate };

export type Order = {
  id: string; // "#1042"
  enquiryId: string;
  quoteId: string;
  customerId: string;
  title: string;
  total: number;
  deliverBy: ISODate;
  status: "awaiting_advance" | "in_production" | "ready" | "dispatched" | "delivered" | "cancelled";
  tasks: Task[];
  collected: Record<string, string>; // personalisation details collected from customer
  shipment?: { carrier: string; awb: string; status: "label" | "in_transit" | "delayed" | "delivered"; eta: ISODate };
  feedback?: { rating: number; text: string };
  createdAt: ISODateTime;
};

export type FollowUpState = { key: string; status: "sent" | "snoozed" | "dismissed"; at: ISODateTime };

export type HistoryOrder = {
  id: string;
  date: ISODate;
  customer: string;
  channel: Channel;
  occasion: string;
  recipient: string;
  qty: number;
  budget: number;
  style: "romantic" | "personalised" | "premium" | "fun" | "corporate";
  converted: boolean;
  lostReason?: "price" | "timing" | "no_reply";
  price: number;
  cost: number;
  productIds: string[];
  replaced: string[]; // products swapped out during negotiation
  supplierLate: string[]; // supplier ids that delivered late
  prepHours: number;
  aiHandled: boolean;
};

export type Integration = { id: string; name: string; status: "connected" | "available" | "coming_soon"; detail: string };

export type AssistantMsg = { id: string; from: "owner" | "ai"; text: string; table?: { head: string[]; rows: (string | number)[][] }; at: ISODateTime };

export type State = {
  version: number;
  business: { name: string; city: string; owner: string; plan: string; inboundEmail: string; upiId?: string };
  rules: Rules;
  products: Product[];
  suppliers: Supplier[];
  customers: Customer[];
  conversations: Conversation[];
  messages: Message[];
  enquiries: Enquiry[];
  quotes: Quote[];
  orders: Order[];
  payments: Payment[];
  expenses: Expense[];
  followUps: FollowUpState[];
  history: HistoryOrder[];
  integrations: Integration[];
  assistant: AssistantMsg[];
  seq: number; // id counter
};
