// Illustrative demo data for the Docket dashboard preview. Not real customers.

export type Channel = "whatsapp" | "instagram" | "email";
export type View = "overview" | "inbox" | "orders" | "quote";

export const kpis = [
  { label: "New enquiries", value: "18", delta: "+5 vs yesterday", trend: [6, 9, 7, 11, 10, 13, 18] },
  { label: "Handled by AI", value: "14 / 18", delta: "78% automated", trend: [3, 5, 6, 8, 9, 11, 14] },
  { label: "Pending payments", value: "₹12,500", delta: "4 customers", trend: [8, 7, 9, 12, 10, 14, 12.5] },
  { label: "Est. gross profit", value: "₹13,600", delta: "this week · 28.4%", trend: [6, 8, 7, 9, 11, 12, 13.6] },
];

// last 14 days confirmed revenue in ₹ thousands
export const revenue = [
  { d: "1 Dec", v: 8.5 }, { d: "2 Dec", v: 12 }, { d: "3 Dec", v: 6.5 }, { d: "4 Dec", v: 14 },
  { d: "5 Dec", v: 18.5 }, { d: "6 Dec", v: 22 }, { d: "7 Dec", v: 9 }, { d: "8 Dec", v: 11.5 },
  { d: "9 Dec", v: 16 }, { d: "10 Dec", v: 13 }, { d: "11 Dec", v: 19.5 }, { d: "12 Dec", v: 26 },
  { d: "13 Dec", v: 24 }, { d: "14 Dec", v: 17.5 },
];

export const attention = [
  { who: "Priya S.", what: "Asked for ₹4,000. That's below your 20% margin floor", action: "Review", tone: "bad" as const },
  { who: "Rahul M.", what: "Wants delivery by Friday. Prep time is 7 days", action: "Check", tone: "warn" as const },
  { who: "Neha K.", what: "Spotify plaque is out of stock in her approved quote", action: "Replace", tone: "warn" as const },
  { who: "Amit D.", what: "Custom engraving request, not in your catalogue", action: "Respond", tone: "neutral" as const },
];

export const dispatch = [
  { id: "#1038", who: "Riya", item: "Anniversary box · 12 gifts", status: "Packing", pct: 80 },
  { id: "#1036", who: "Dev", item: "Corporate hampers × 20", status: "Label ready", pct: 95 },
  { id: "#1041", who: "Meera", item: "Birthday cake + gift combo", status: "Waiting photos", pct: 40 },
];

export const conversations = [
  { id: 1, name: "Priya S.", channel: "whatsapp" as Channel, last: "Can you swap the perfume for a watch?", time: "10:51", unread: 2, status: "AI drafting", lang: "EN" },
  { id: 2, name: "Rahul M.", channel: "instagram" as Channel, last: "Price for 20 gifts?", time: "10:32", unread: 0, status: "Replied", lang: "EN" },
  { id: 3, name: "Karan (Acme Corp)", channel: "email" as Channel, last: "Need 100 hampers for our year-end offsite", time: "09:58", unread: 1, status: "Quote ready", lang: "EN" },
  { id: 4, name: "Neha K.", channel: "whatsapp" as Channel, last: "Payment done ✅", time: "09:40", unread: 0, status: "Verifying", lang: "ES" },
  { id: 5, name: "Meera P.", channel: "whatsapp" as Channel, last: "🎙 Voice note · 0:22", time: "Yesterday", unread: 0, status: "Needs photos", lang: "EN" },
  { id: 6, name: "Jay T.", channel: "instagram" as Channel, last: "Can you make something like this reel?", time: "Yesterday", unread: 0, status: "Collecting", lang: "FR" },
];

export const thread = [
  { from: "in", text: "Hi! I want a birthday gift box for my husband. 28 small gifts, budget up to 5000, every gift wrapped separately please 🙏", time: "Mon 10:42" },
  { from: "ai", text: "Lovely idea, we can do a custom box within your budget! When do you need it, and what does he like?", time: "Mon 10:42" },
  { from: "voice", text: "Before the 25th. He loves cricket, perfume, wallets, and add a few romantic touches too.", time: "Mon 10:45" },
  { from: "ai", text: "28 individually wrapped gifts, including wallet, perfume, cricket-themed gifts and love letters. ₹4,999 incl. packaging & shipping 🎁", time: "Mon 10:51" },
  { from: "in", text: "Can you swap the perfume for a watch?", time: "Today 10:51" },
];

export const extracted = [
  { k: "Occasion", v: "Husband's 28th birthday" },
  { k: "Quantity", v: "28 gifts, individually wrapped" },
  { k: "Budget", v: "Up to ₹5,000" },
  { k: "Deliver by", v: "25 Dec · home delivery" },
  { k: "Likes", v: "Cricket, wallet, romantic" },
  { k: "Change", v: "Perfume → Watch", changed: true },
];

export type Card = { id: string; who: string; title: string; value: number; due: string; tag?: { label: string; tone: "ok" | "warn" | "bad" | "neutral" }; pct?: number; ch: Channel };
export const pipeline: { col: string; cards: Card[] }[] = [
  {
    col: "New enquiry",
    cards: [
      { id: "E-212", who: "Karan · Acme", title: "100 year-end hampers", value: 150000, due: "Oct 28", ch: "email", tag: { label: "High value", tone: "neutral" } },
      { id: "E-214", who: "Jay T.", title: "Gift like reel", value: 3000, due: "Dec 30", ch: "instagram" },
    ],
  },
  {
    col: "Collecting details",
    cards: [
      { id: "E-209", who: "Meera P.", title: "Cake + gift combo", value: 2500, due: "Dec 18", ch: "whatsapp", tag: { label: "Photos missing", tone: "warn" } },
      { id: "E-207", who: "Rahul M.", title: "20 gifts for sister", value: 3000, due: "Dec 20", ch: "instagram" },
    ],
  },
  {
    col: "Quote sent",
    cards: [
      { id: "Q-118", who: "Priya S.", title: "28th birthday box", value: 4999, due: "Dec 25", ch: "whatsapp", tag: { label: "Below margin ask", tone: "bad" } },
      { id: "Q-116", who: "Neha K.", title: "Romantic hamper", value: 4500, due: "Dec 22", ch: "whatsapp" },
    ],
  },
  {
    col: "Confirmed",
    cards: [
      { id: "#1041", who: "Amit D.", title: "Anniversary box", value: 2999, due: "Dec 19", ch: "whatsapp", tag: { label: "50% paid", tone: "ok" }, pct: 30 },
      { id: "#1040", who: "Sana R.", title: "Baby shower set", value: 3500, due: "Dec 21", ch: "instagram", tag: { label: "Paid", tone: "ok" }, pct: 10 },
    ],
  },
  {
    col: "Preparing",
    cards: [
      { id: "#1038", who: "Riya", title: "12-gift anniversary", value: 5999, due: "Dec 15", ch: "whatsapp", tag: { label: "At risk", tone: "bad" }, pct: 80 },
      { id: "#1036", who: "Dev · Bluestone", title: "Corporate × 20", value: 18000, due: "Dec 16", ch: "email", pct: 95 },
    ],
  },
];

export const quoteItems = [
  { name: "Leather wallet (engraved)", cost: 250, tag: "personalised" },
  { name: "Analog watch", cost: 420, tag: "swap: was perfume ₹200", swapped: true },
  { name: "Cricket keychain + mini bat", cost: 120, tag: "likes: cricket" },
  { name: "Spotify plaque", cost: 180, tag: "personalised" },
  { name: "Personalised newspaper", cost: 100, tag: "personalised" },
  { name: "Open-when letters (6)", cost: 80, tag: "romantic" },
  { name: "Photo frame", cost: 120, tag: "personalised" },
  { name: "21 smaller gifts", cost: 1180, tag: "assorted" },
];
export const quoteOverheads = [
  { name: "Premium box", cost: 250 },
  { name: "Individual wrapping × 28", cost: 280 },
  { name: "Shipping", cost: 250 },
  { name: "Labour", cost: 150 },
];

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
