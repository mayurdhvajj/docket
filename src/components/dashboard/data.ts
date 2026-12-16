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
  { who: "Arjun K.", what: "Asked for ₹4,000. That's below your 20% margin floor", action: "Review", tone: "bad" as const },
  { who: "Rahul M.", what: "Wants delivery by Friday. Prep time is 7 days", action: "Check", tone: "warn" as const },
  { who: "Neha K.", what: "Pink tote is out of stock in her approved quote", action: "Replace", tone: "warn" as const },
  { who: "Amit D.", what: "Custom engraving request, not in your catalogue", action: "Respond", tone: "neutral" as const },
];

export const dispatch = [
  { id: "#1038", who: "Riya", item: "Anniversary cake · 2 kg", status: "Packing", pct: 80 },
  { id: "#1036", who: "Dev", item: "Branded notebooks × 20", status: "Label ready", pct: 95 },
  { id: "#1041", who: "Meera", item: "Photo cake + cupcakes", status: "Waiting photos", pct: 40 },
];

export const conversations = [
  { id: 1, name: "Arjun K.", channel: "whatsapp" as Channel, last: "Can we switch to dry-fit fabric?", time: "10:51", unread: 2, status: "AI drafting", lang: "EN" },
  { id: 2, name: "Rahul M.", channel: "instagram" as Channel, last: "Price for 20 printed mugs?", time: "10:32", unread: 0, status: "Replied", lang: "EN" },
  { id: 3, name: "Karan (Acme Corp)", channel: "email" as Channel, last: "Need 100 welcome kits for our year-end offsite", time: "09:58", unread: 1, status: "Quote ready", lang: "EN" },
  { id: 4, name: "Neha K.", channel: "whatsapp" as Channel, last: "Payment done ✅", time: "09:40", unread: 0, status: "Verifying", lang: "ES" },
  { id: 5, name: "Meera P.", channel: "whatsapp" as Channel, last: "🎙 Voice note · 0:22", time: "Yesterday", unread: 0, status: "Needs photos", lang: "EN" },
  { id: 6, name: "Jay T.", channel: "instagram" as Channel, last: "Can you make something like this reel?", time: "Yesterday", unread: 0, status: "Collecting", lang: "FR" },
];

export const thread = [
  { from: "in", text: "Hi! Need 28 T-shirts for our cricket team, logo on the front and each player's name on the back. Budget up to 5000 🙏", time: "Mon 10:42" },
  { from: "ai", text: "Sounds great, we can do that within your budget! When do you need them, and what's the size split?", time: "Mon 10:42" },
  { from: "voice", text: "Before the 25th. Ten medium, twelve large, six XL. Add caps and wristbands if it fits.", time: "Mon 10:45" },
  { from: "ai", text: "28 team tees, logo front, names back, plus caps and wristbands, packed per player. ₹4,999 incl. packing & shipping 👕", time: "Mon 10:51" },
  { from: "in", text: "Can we switch to dry-fit fabric instead of cotton?", time: "Today 10:51" },
];

export const extracted = [
  { k: "Product", v: "Team T-shirts, logo + names" },
  { k: "Quantity", v: "28 pieces, packed per player" },
  { k: "Budget", v: "Up to ₹5,000" },
  { k: "Deliver by", v: "25 Dec · club address" },
  { k: "Sizes", v: "10 M · 12 L · 6 XL" },
  { k: "Change", v: "Cotton → Dry-fit", changed: true },
];

export type Card = { id: string; who: string; title: string; value: number; due: string; tag?: { label: string; tone: "ok" | "warn" | "bad" | "neutral" }; pct?: number; ch: Channel };
export const pipeline: { col: string; cards: Card[] }[] = [
  {
    col: "New enquiry",
    cards: [
      { id: "E-212", who: "Karan · Acme", title: "100 welcome kits", value: 150000, due: "Oct 28", ch: "email", tag: { label: "High value", tone: "neutral" } },
      { id: "E-214", who: "Jay T.", title: "Tote like the reel", value: 3000, due: "Dec 30", ch: "instagram" },
    ],
  },
  {
    col: "Collecting details",
    cards: [
      { id: "E-209", who: "Meera P.", title: "Photo cake + cupcakes", value: 2500, due: "Dec 18", ch: "whatsapp", tag: { label: "Photos missing", tone: "warn" } },
      { id: "E-207", who: "Rahul M.", title: "20 printed mugs", value: 3000, due: "Dec 20", ch: "instagram" },
    ],
  },
  {
    col: "Quote sent",
    cards: [
      { id: "Q-118", who: "Arjun K.", title: "28 team T-shirts", value: 4999, due: "Dec 25", ch: "whatsapp", tag: { label: "Below margin ask", tone: "bad" } },
      { id: "Q-116", who: "Neha K.", title: "Wedding signage set", value: 4500, due: "Dec 22", ch: "whatsapp" },
    ],
  },
  {
    col: "Confirmed",
    cards: [
      { id: "#1041", who: "Amit D.", title: "Anniversary cake", value: 2999, due: "Dec 19", ch: "whatsapp", tag: { label: "50% paid", tone: "ok" }, pct: 30 },
      { id: "#1040", who: "Sana R.", title: "Baby shower set", value: 3500, due: "Dec 21", ch: "instagram", tag: { label: "Paid", tone: "ok" }, pct: 10 },
    ],
  },
  {
    col: "Preparing",
    cards: [
      { id: "#1038", who: "Riya", title: "Event banners × 12", value: 5999, due: "Dec 15", ch: "whatsapp", tag: { label: "At risk", tone: "bad" }, pct: 80 },
      { id: "#1036", who: "Dev · Bluestone", title: "Corporate × 20", value: 18000, due: "Dec 16", ch: "email", pct: 95 },
    ],
  },
];

export const quoteItems = [
  { name: "Logo print, front × 28", cost: 250, tag: "from brief" },
  { name: "Dry-fit fabric upgrade", cost: 420, tag: "swap: was cotton ₹200", swapped: true },
  { name: "Name print, back × 28", cost: 120, tag: "player list" },
  { name: "Team caps", cost: 180, tag: "asked: caps" },
  { name: "Wristbands", cost: 100, tag: "asked: wristbands" },
  { name: "Sticker sheets", cost: 80, tag: "add-on" },
  { name: "Player name tags", cost: 120, tag: "personalised" },
  { name: "28 blank tees (base)", cost: 1180, tag: "stock" },
];
export const quoteOverheads = [
  { name: "Bulk carton", cost: 250 },
  { name: "Packing per player × 28", cost: 280 },
  { name: "Shipping", cost: 250 },
  { name: "Labour", cost: 150 },
];

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
