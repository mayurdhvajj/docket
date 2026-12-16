// Demo data for a Surat gifting business. Illustrative only: names, numbers and chats are made up,
// but prices, costs and seasons follow how a small Indian custom-gifting shop actually works.

import { DEMO_TODAY as TODAY, addDays } from "./dates";
import { generateTasks } from "./engine/production";
import type { Customer, Conversation, Enquiry, Expense, HistoryOrder, Integration, Message, Order, Payment, Product, Quote, Rules, State, Supplier } from "./types";

const P = (id: string, name: string, emoji: string, category: Product["category"], cost: number, price: number, stock: number, tags: string[], supplierId: string, leadDays: number, extra: Partial<Product> = {}): Product => ({
  id, name, emoji, category, cost, price, stock, tags, supplierId, leadDays, active: true, ...extra,
});

export const seedProducts: Product[] = [
  P("p1", "Leather wallet", "👛", "gift", 250, 449, 12, ["men", "useful", "premium", "wallet"], "s1", 2),
  P("p2", "Perfume", "🧴", "gift", 200, 399, 8, ["men", "premium", "perfume"], "s2", 2),
  P("p3", "Graphic T-shirt", "👕", "gift", 350, 599, 15, ["clothing", "fun", "men"], "s3", 3, { needsSize: true }),
  P("p4", "Leather belt", "🪢", "gift", 200, 349, 10, ["men", "useful"], "s1", 2),
  P("p5", "Bracelet", "📿", "gift", 100, 199, 20, ["jewellery", "romantic", "women"], "s4", 2),
  P("p6", "Spotify plaque", "🎵", "personalised", 180, 349, 15, ["romantic", "music"], "s5", 3, { needsPhoto: true }),
  P("p7", "Personalised newspaper", "📰", "personalised", 100, 249, 99, ["fun", "memories"], "s5", 2, { needsPhoto: true }),
  P("p8", "Photo frame", "🖼️", "personalised", 120, 249, 20, ["romantic", "memories"], "s5", 2, { needsPhoto: true }),
  P("p9", "Open-when letters", "💌", "personalised", 80, 199, 30, ["romantic"], "s5", 1),
  P("p10", "Love-notes jar", "🫙", "gift", 100, 199, 10, ["romantic", "cute"], "s4", 1),
  P("p11", "Analog watch", "⌚", "gift", 420, 799, 4, ["men", "premium", "watch"], "s2", 3),
  P("p12", "Cricket keychain", "🏏", "gift", 40, 99, 25, ["sports", "cricket", "fun"], "s6", 1),
  P("p13", "Mini cricket bat", "🏏", "gift", 150, 299, 6, ["sports", "cricket", "men"], "s6", 2),
  P("p14", "Personalised mug", "☕", "personalised", 110, 249, 18, ["useful", "memories"], "s5", 2, { needsPhoto: true }),
  P("p15", "Chocolate box", "🍫", "gift", 120, 249, 30, ["sweet", "romantic"], "s7", 1),
  P("p16", "Scented candle", "🕯️", "gift", 90, 199, 20, ["romantic", "home", "women"], "s4", 1),
  P("p17", "Polaroid set (10)", "📸", "personalised", 140, 299, 40, ["memories", "romantic"], "s5", 2, { needsPhoto: true }),
  P("p18", "Teddy bear", "🧸", "gift", 160, 299, 9, ["romantic", "cute", "women"], "s4", 1),
  P("p19", "Engraved name keychain", "🔑", "personalised", 60, 149, 40, ["useful"], "s5", 2),
  P("p20", "Fun socks pack", "🧦", "gift", 70, 149, 25, ["clothing", "fun", "men"], "s3", 1),
  P("p21", "Mini succulent", "🌵", "gift", 80, 179, 12, ["home", "women"], "s7", 1),
  P("p22", "Coffee sachets", "☕", "gift", 50, 119, 30, ["food"], "s7", 1),
  P("p23", "Dry fruits pouch", "🥜", "gift", 90, 199, 20, ["food", "premium"], "s7", 1),
  P("p24", "Custom greeting card", "💳", "personalised", 30, 99, 100, ["romantic"], "s5", 1),
  P("p25", "Mini chocolate bar", "🍫", "filler", 30, 60, 200, ["filler", "sweet"], "s7", 1),
  P("p26", "Printed T-shirt (bulk)", "👕", "corporate", 180, 320, 500, ["corporate", "clothing"], "s3", 5, { needsSize: true }),
  P("p27", "Branded diary", "📓", "corporate", 120, 249, 300, ["corporate"], "s8", 4),
  P("p28", "Corporate hamper (packed)", "🧺", "corporate", 850, 1199, 150, ["corporate", "food"], "s7", 4),
  P("p29", "Mini scented candle", "🕯️", "gift", 45, 99, 40, ["home", "romantic", "small"], "s4", 1),
  P("p30", "Photo fridge magnet", "🧲", "personalised", 35, 79, 60, ["memories", "small"], "s5", 2, { needsPhoto: true }),
  P("p31", "Scrunchie set", "🎀", "gift", 40, 99, 30, ["women", "cute", "small"], "s4", 1),
  P("p32", "Mini perfume (10 ml)", "🧴", "gift", 70, 149, 25, ["perfume", "small"], "s2", 2),
  P("p33", "Hazelnut chocolates (3 pc)", "🍬", "gift", 75, 149, 40, ["sweet", "romantic", "small"], "s7", 1),
  P("p34", "Photo bookmark", "🔖", "personalised", 25, 59, 60, ["memories", "small"], "s5", 2, { needsPhoto: true }),
  P("p35", "Badge & sticker pack", "📛", "gift", 30, 69, 50, ["fun", "small"], "s4", 1),
  P("p36", "Pocket notebook", "📒", "gift", 35, 79, 40, ["useful", "small"], "s8", 1),
  P("p37", "Lip balm", "💄", "gift", 40, 89, 30, ["women", "small"], "s4", 1),
  P("k1", "Premium box", "📦", "packaging", 250, 0, 60, ["packaging"], "s8", 2),
  P("k2", "Wrapping paper roll", "🎀", "packaging", 180, 0, 25, ["packaging"], "s8", 2),
];

export const seedSuppliers: Supplier[] = [
  { id: "s1", name: "Shree Leather Works", city: "Surat", phone: "+91 98250 •••••", categories: ["Wallets", "Belts"], onTimeRate: 0.94, avgLeadDays: 2, rating: 4.6, pendingConfirmations: 0 },
  { id: "s2", name: "Aroma & Time Traders", city: "Mumbai", phone: "+91 98200 •••••", categories: ["Perfume", "Watches"], onTimeRate: 0.81, avgLeadDays: 3, rating: 4.1, pendingConfirmations: 1 },
  { id: "s3", name: "Kapda Print House", city: "Surat", phone: "+91 99090 •••••", categories: ["T-shirts", "Socks", "Bulk printing"], onTimeRate: 0.88, avgLeadDays: 3, rating: 4.3, pendingConfirmations: 0 },
  { id: "s4", name: "Little Joys Wholesale", city: "Ahmedabad", phone: "+91 97240 •••••", categories: ["Jewellery", "Small gifts", "Teddies"], onTimeRate: 0.96, avgLeadDays: 1, rating: 4.7, pendingConfirmations: 0 },
  { id: "s5", name: "PrintCraft Studio", city: "Surat", phone: "+91 90990 •••••", categories: ["Plaques", "Frames", "Mugs", "Prints"], onTimeRate: 0.72, avgLeadDays: 2, rating: 3.9, pendingConfirmations: 1 },
  { id: "s6", name: "Sportz Corner", city: "Vadodara", phone: "+91 98790 •••••", categories: ["Cricket"], onTimeRate: 0.9, avgLeadDays: 2, rating: 4.2, pendingConfirmations: 0 },
  { id: "s7", name: "Gourmet Basket Co.", city: "Mumbai", phone: "+91 98670 •••••", categories: ["Chocolates", "Hampers", "Plants"], onTimeRate: 0.92, avgLeadDays: 2, rating: 4.5, pendingConfirmations: 0 },
  { id: "s8", name: "BoxBazaar Packaging", city: "Surat", phone: "+91 99250 •••••", categories: ["Boxes", "Wrapping", "Diaries"], onTimeRate: 0.85, avgLeadDays: 2, rating: 4.0, pendingConfirmations: 1 },
];

export const seedRules: Rules = {
  mode: "semi",
  minMargin: 25,
  maxAutoDiscount: 5,
  advancePct: 50,
  prepDays: 7,
  noRushDays: 3,
  minOrderValue: 499,
  freeShippingAbove: 1000,
  shippingCost: 250,
  shippingCharge: 99,
  wrapPerItem: 10,
  premiumBoxCost: 250,
  standardBoxCost: 120,
  premiumPackagingCharge: 299,
  labourBase: 100,
  labourPerItem: 4,
  approvalAbove: 10000,
  tone: "friendly",
  languages: "auto",
  autoReply: true,
  autoQuote: true,
  refundsNeedApproval: true,
  industry: "gifting",
};

const customers: Customer[] = [
  { id: "c1", name: "Priya Shah", phone: "+91 98••• ••210", language: "gu", city: "Surat" },
  { id: "c2", name: "Rahul Mehra", handle: "@rahul.mehra", language: "en", city: "Pune" },
  { id: "c3", name: "Karan Kapoor (Acme Corp)", phone: "+91 98••• ••630", language: "en", city: "Mumbai" },
  { id: "c4", name: "Neha Kulkarni", phone: "+91 97••• ••118", language: "hi", city: "Ahmedabad" },
  { id: "c5", name: "Meera Patel", phone: "+91 99••• ••407", language: "gu", city: "Vadodara" },
  { id: "c6", name: "Jay Trivedi", handle: "@jay.t", language: "hi", city: "Rajkot" },
  { id: "c7", name: "Ananya Rao", handle: "@ananya.rao", language: "en", city: "Bengaluru" },
  { id: "c8", name: "Riya Shah", phone: "+91 98••• ••551", language: "gu", city: "Surat" },
  { id: "c9", name: "Dev Bansal (Bluestone)", phone: "+91 99••• ••219", language: "en", city: "Surat" },
  { id: "c10", name: "Sana Rizvi", handle: "@sana.r", language: "hi", city: "Mumbai" },
  { id: "c11", name: "Arjun Nair", phone: "+91 90••• ••882", language: "en", city: "Chennai" },
  { id: "c12", name: "Kavya Joshi", phone: "+91 96••• ••300", language: "gu", city: "Navsari" },
  { id: "c13", name: "Vikram Desai", phone: "+91 98••• ••764", language: "hi", city: "Surat" },
];

const conv = (id: string, customerId: string, channel: Conversation["channel"], enquiryId: string, unread = 0): Conversation => ({ id, customerId, channel, enquiryId, unread, aiPaused: false, takenOver: false });
const conversations: Conversation[] = [
  conv("v1", "c1", "whatsapp", "e1", 1),
  conv("v2", "c2", "instagram", "e2"),
  conv("v3", "c3", "whatsapp", "e3", 1),
  conv("v4", "c4", "whatsapp", "e4", 1),
  conv("v5", "c5", "whatsapp", "e5"),
  conv("v6", "c6", "instagram", "e6", 1),
  conv("v7", "c7", "instagram", "e7", 1),
  conv("v8", "c8", "whatsapp", "e8"),
  conv("v9", "c9", "whatsapp", "e9"),
  conv("v10", "c10", "instagram", "e10"),
  conv("v11", "c11", "whatsapp", "e11"),
  conv("v12", "c12", "whatsapp", "e12"),
  conv("v13", "c13", "whatsapp", "e13"),
];

let mid = 0;
const M = (convId: string, from: Message["from"], at: string, text: string, extra: Partial<Message> = {}): Message => ({ id: `m${++mid}`, convId, from, kind: "text", text, at, status: from === "customer" ? undefined : "sent", ...extra });
const D = (d: number, t: string) => `${addDays(TODAY, d)}T${t}`;

const messages: Message[] = [
  // Priya: the hero example
  M("v1", "customer", D(-3, "10:42"), "Hello, mare mara husband mate birthday gift box banavvu che. 28 gifts joie che ane budget 5000 sudhi che. Badhi gifts alag alag wrap kareli joie. Delivery Surat ma karvani che.", { intents: ["new_enquiry"] }),
  M("v1", "ai", D(-3, "10:42"), "Haa, ame tamara budget ma customised gift box banavi shakiye chhiye! 🎁 Tamne delivery kai tarikhe joie che? Ane PIN code share kari shaksho? Tamara husband ne su game che e pan janavsho."),
  M("v1", "customer", D(-3, "10:45"), "25 December pela joie che. Ene cricket game che, perfume, wallet ane thodi romantic gifts pan mukjo. PIN 395007.", { kind: "voice", intents: ["details"] }),
  M("v1", "ai", D(-3, "10:51"), "Tamara ₹5,000 na budget ma ame 28 individually wrapped gifts nu premium hamper prepare kari shakiye chhiye: wallet, perfume, cricket gifts, photo frame, love letters ane biji customised gifts. Total ₹4,999 including packaging & shipping. Full list ahiya che 👇"),
  M("v1", "customer", D(0, "10:51"), "Perfume kadhi nakho ane ena badle watch muki do.", { intents: ["modification"] }),
  M("v1", "ai", D(0, "10:52"), "Done! Perfume kadhi ne ena badle analog watch muki didhi ⌚ Total ₹4,999 j rahese. Updated list: docket.in/q/pri28y", { status: "draft", needsApproval: "Item swap changes the quote: the watch costs ₹220 more than the perfume, so profit drops by ₹220 at the same price." }),
  // Rahul
  M("v2", "customer", D(-1, "18:20"), "Hey! Price for 20 gifts for my sister? Budget around 3000.", { intents: ["new_enquiry"] }),
  M("v2", "ai", D(-1, "18:20"), "Hi Rahul! We'd love to make this for your sister 💝 When do you need it delivered, and to which city/PIN? Anything she especially loves?"),
  // Karan corporate
  M("v3", "customer", D(0, "09:58"), "Hi, Karan from Acme here. We need 100 New Year hampers for our employees, around ₹1,500 each incl. our logo on the box. Need them in our Mumbai office by 28th December. Brief attached.", { intents: ["new_enquiry"], attachmentName: "Acme_NY_hamper_brief.pdf" }),
  M("v3", "customer", D(0, "09:58"), "Acme_NY_hamper_brief.pdf", { kind: "pdf", attachmentName: "Acme_NY_hamper_brief.pdf" }),
  // Neha payment claim
  M("v4", "ai", D(-2, "12:10"), "Your order #1039 is confirmed! Please pay the 50% advance of ₹2,250 here: pay.docket.in/1039"),
  M("v4", "customer", D(0, "09:40"), "Payment done ✅ ₹2,250 bhej diya", { intents: ["payment_claim"] }),
  M("v4", "customer", D(0, "09:40"), "payment_screenshot.jpg", { kind: "image", attachmentName: "payment_screenshot.jpg" }),
  // Meera
  M("v5", "customer", D(-5, "18:00"), "Mummy na birthday mate 8 gifts nu box joie che, 2000 sudhi. Mug ane frame ma family photo mukvo che.", { intents: ["new_enquiry"] }),
  M("v5", "ai", D(-4, "10:05"), "Order #1041 confirmed for 19 Dec 🎂 Advance ₹900 received. Please send 2 family photos for the mug and frame."),
  M("v5", "customer", D(-1, "20:02"), "Photos kale mokli daish, haju shodhvana baaki che.", { kind: "voice", intents: ["details"] }),
  // Jay reel
  M("v6", "customer", D(-1, "21:15"), "Bhai can you make something like this reel? Under 3000 chahiye, girlfriend ka anniversary hai", { intents: ["new_enquiry"] }),
  M("v6", "customer", D(-1, "21:15"), "reel_hamper_inspo.jpg", { kind: "image", attachmentName: "reel_hamper_inspo.jpg" }),
  // Ananya (website)
  M("v7", "customer", D(0, "08:30"), "I need 15 gifts for my girlfriend under ₹2,500. Romantic theme, delivery to Bengaluru 560034 by 23rd December.", { intents: ["new_enquiry"] }),
  // Riya
  M("v8", "customer", D(-6, "16:00"), "Anniversary box mate 12 gifts joie che, 4500 sudhi. Spotify plaque ma amaru song 'Tum Hi Ho' mukjo.", { intents: ["new_enquiry"] }),
  M("v8", "ai", D(-6, "16:05"), "Order #1038 confirmed for 17 Dec, advance ₹2,250 received 🙏 We'll share a preview of the plaque before printing 🎶"),
  // Dev corporate
  M("v9", "customer", D(-9, "11:00"), "Confirming 20 client hampers at ₹1,250 each as discussed. Delivery 17th Dec to our Ring Road office, cards should say Season's greetings from Bluestone.", { intents: ["confirmation"] }),
  // Sana
  M("v10", "customer", D(-4, "13:30"), "Baby shower set ke liye pink theme please, advance bhej diya hai.", { intents: ["details", "payment_claim"] }),
  M("v10", "ai", D(-4, "13:31"), "Advance of ₹1,250 received ✅ Pink theme noted! Order #1040 will reach you by 21 Dec."),
  // Arjun delivered
  M("v11", "ai", D(-2, "17:00"), "Your gift box was delivered today! 🎉 We'd love to hear how it went."),
  // Kavya: quote sent, no reply
  M("v12", "customer", D(-4, "19:00"), "Mummy mate 10 gifts joie che, 2000 sudhi, 30 December pela.", { intents: ["new_enquiry"] }),
  M("v12", "ai", D(-3, "10:00"), "Tamara mummy mate 10-gift box ₹1,999 ma tayar che 💐 Full list: docket.in/q/kav10"),
  // Vikram: revisions over 4 days
  M("v13", "customer", D(-4, "11:00"), "Bhaiya 24 gifts chahiye under ₹3,000, office colleague ki farewell hai, deliver by 22nd December.", { intents: ["new_enquiry"] }),
  M("v13", "customer", D(-3, "12:30"), "Actually, I can increase my budget to ₹3,500.", { intents: ["modification"] }),
  M("v13", "customer", D(-2, "15:10"), "Remove the wallet and add a personalised mug instead.", { intents: ["modification"] }),
  M("v13", "customer", D(-1, "17:45"), "Deliver it to my office address instead. Aur 16th tak chahiye.", { intents: ["modification", "urgent"] }),
];

// --- Enquiries ---
const E = (id: string, customerId: string, convId: string, channel: Enquiry["channel"], title: string, stage: Enquiry["stage"], req: Partial<Enquiry["req"]>, createdAt: string, extra: Partial<Enquiry> = {}): Enquiry => ({
  id, customerId, convId, channel, title, stage, req: { likes: [], include: [], exclude: [], ...req }, revisions: [], conflicts: [], quoteIds: [], createdAt, updatedAt: createdAt, ...extra,
});

const enquiries: Enquiry[] = [
  E("e1", "c1", "v1", "whatsapp", "28th birthday box for husband", "quoted", { occasion: "Birthday", recipient: "Husband", quantity: 28, budget: 5000, individuallyWrapped: true, packaging: "premium", location: "Surat", pin: "395007", deliverBy: "2026-12-25", personalisation: true, likes: ["cricket", "perfume", "wallet", "romantic"], include: ["p1", "p11"], exclude: ["p2"], language: "gu" }, D(-3, "10:42"), {
    quoteIds: ["q1", "q1b"],
    revisions: [
      { id: "r1", at: D(-3, "10:42"), field: "Budget", from: "-", to: "₹5,000", source: "message" },
      { id: "r2", at: D(-3, "10:45"), field: "Deliver by", from: "-", to: "25 Dec", source: "voice note" },
      { id: "r3", at: D(-3, "10:45"), field: "PIN code", from: "-", to: "395007", source: "voice note" },
      { id: "r4", at: D(0, "10:51"), field: "Items", from: "Perfume", to: "removed", source: "message" },
      { id: "r5", at: D(0, "10:51"), field: "Items", from: "-", to: "Analog watch added", source: "message" },
    ],
  }),
  E("e2", "c2", "v2", "instagram", "20 gifts for sister", "collecting", { recipient: "Sister", quantity: 20, budget: 3000, language: "en" }, D(-1, "18:20")),
  E("e3", "c3", "v3", "whatsapp", "100 New Year employee hampers", "new", { occasion: "Corporate", recipient: "Team / clients", quantity: 100, budget: 150000, deliverBy: "2026-12-28", location: "Mumbai", language: "en", notes: "₹1,500 per hamper incl. branding" }, D(0, "09:58"), { quoteIds: ["q3"] }),
  E("e4", "c4", "v4", "whatsapp", "Romantic hamper", "confirmed", { recipient: "Husband", quantity: 15, budget: 4500, deliverBy: "2026-12-22", pin: "380015", address: "B-12, Satellite, Ahmedabad", location: "Ahmedabad", language: "hi", likes: ["romantic"] }, D(-5, "12:00"), { quoteIds: ["q4"], orderId: "#1039" }),
  E("e5", "c5", "v5", "whatsapp", "Birthday box for mother", "preparing", { occasion: "Birthday", recipient: "Mother", quantity: 8, budget: 2000, deliverBy: "2026-12-19", pin: "390007", address: "Alkapuri, Vadodara", photosReceived: 0, personalisation: true, language: "gu" }, D(-5, "18:00"), { quoteIds: ["q5"], orderId: "#1041" }),
  E("e6", "c6", "v6", "instagram", "Anniversary hamper like reel", "new", { occasion: "Anniversary", recipient: "Girlfriend", budget: 3000, language: "hi", likes: ["romantic"] }, D(-1, "21:15")),
  E("e7", "c7", "v7", "instagram", "15 romantic gifts for girlfriend", "new", { recipient: "Girlfriend", quantity: 15, budget: 2500, deliverBy: "2026-12-23", pin: "560034", location: "Bengaluru", likes: ["romantic"], language: "en" }, D(0, "08:30")),
  E("e8", "c8", "v8", "whatsapp", "12-gift anniversary box", "preparing", { occasion: "Anniversary", recipient: "Husband", quantity: 12, budget: 4500, deliverBy: "2026-12-17", pin: "395009", address: "Adajan, Surat", photosReceived: 3, personalisation: true, language: "gu" }, D(-6, "16:00"), { quoteIds: ["q8"], orderId: "#1038" }),
  E("e9", "c9", "v9", "whatsapp", "20 client hampers", "preparing", { occasion: "Corporate", recipient: "Team / clients", quantity: 20, budget: 25000, deliverBy: "2026-12-17", address: "Bluestone office, Ring Road, Surat", pin: "395002", language: "en" }, D(-9, "11:00"), { quoteIds: ["q9"], orderId: "#1036" }),
  E("e10", "c10", "v10", "instagram", "Baby shower set", "preparing", { occasion: "Baby shower", recipient: "Sister", quantity: 10, budget: 2500, deliverBy: "2026-12-21", pin: "400050", address: "Bandra West, Mumbai", language: "hi" }, D(-4, "13:30"), { quoteIds: ["q10"], orderId: "#1040" }),
  E("e11", "c11", "v11", "whatsapp", "Birthday box for wife", "delivered", { occasion: "Birthday", recipient: "Wife", quantity: 10, budget: 2500, deliverBy: "2026-12-12", pin: "600020", address: "Adyar, Chennai", language: "en" }, D(-12, "10:00"), { quoteIds: ["q11"], orderId: "#1031" }),
  E("e12", "c12", "v12", "whatsapp", "10 gifts for mother", "quoted", { recipient: "Mother", quantity: 10, budget: 2000, deliverBy: "2026-12-30", location: "Navsari", language: "gu" }, D(-4, "19:00"), { quoteIds: ["q12"] }),
  E("e13", "c13", "v13", "whatsapp", "Farewell gifts for colleague", "collecting", { occasion: "Farewell", recipient: "Friend", quantity: 24, budget: 3500, deliverBy: "2026-12-16", address: "Office address (to confirm)", include: ["p14"], exclude: ["p1"], language: "hi" }, D(-4, "11:00"), {
    revisions: [
      { id: "r10", at: D(-4, "11:00"), field: "Quantity & budget", from: "-", to: "24 gifts under ₹3,000", source: "Monday message" },
      { id: "r11", at: D(-3, "12:30"), field: "Budget", from: "₹3,000", to: "₹3,500", source: "Tuesday message" },
      { id: "r12", at: D(-2, "15:10"), field: "Items", from: "Wallet", to: "Personalised mug", source: "Wednesday message" },
      { id: "r13", at: D(-1, "17:45"), field: "Address", from: "Home", to: "Office address", source: "Thursday message" },
      { id: "r14", at: D(-1, "17:45"), field: "Deliver by", from: "22 Dec", to: "16 Dec", source: "Thursday message" },
    ],
    conflicts: [{ id: "x1", at: D(-1, "17:45"), field: "Deliver by", message: "Customer moved delivery from 22 Dec to 16 Dec. That's 2 days away, under your 3-day no-rush rule and 7-day prep time.", options: ["Keep 22 Dec and explain", "Accept 16 Dec with a rush fee", "Offer a smaller ready-stock box for 16 Dec"] }],
  }),
];

// --- Quotes ---
const Q = (id: string, token: string, enquiryId: string, items: [string, number][], price: number, status: Quote["status"], extra: Partial<Quote> = {}): Quote => ({
  id, token, enquiryId, version: 1, label: "Recommended", items: items.map(([productId, qty]) => ({ productId, qty })), packaging: "premium", individuallyWrapped: true, price, discountPct: 0, status, createdAt: D(-3, "10:50"), ...extra,
});

const PRIYA_BASE: [string, number][] = [["p1", 1], ["p13", 1], ["p12", 1], ["p6", 1], ["p7", 1], ["p8", 1], ["p9", 1], ["p10", 1], ["p15", 1], ["p24", 1], ["p29", 2], ["p30", 3], ["p35", 2], ["p36", 2], ["p34", 2], ["p33", 2], ["p25", 2], ["p22", 2]];
const quotes: Quote[] = [
  Q("q1", "pri28x", "e1", [["p2", 1], ...PRIYA_BASE], 4999, "sent", { sentAt: D(-3, "10:51"), version: 2 }),
  Q("q1b", "pri28y", "e1", [["p11", 1], ...PRIYA_BASE], 4999, "awaiting_approval", { version: 3, createdAt: D(0, "10:52") }),
  Q("q3", "acme100", "e3", [["p28", 100], ["p27", 100], ["p24", 100]], 148500, "awaiting_approval", { packaging: "standard", individuallyWrapped: false, label: "Branded hamper", createdAt: D(0, "10:02") }),
  Q("q4", "neha15", "e4", [["p11", 1], ["p1", 1], ["p2", 1], ["p4", 1], ["p6", 1], ["p8", 1], ["p9", 1], ["p10", 1], ["p15", 1], ["p16", 1], ["p17", 1], ["p33", 1], ["p24", 1], ["p7", 1], ["p14", 1]], 4499, "accepted", { acceptedAt: D(-2, "12:05"), createdAt: D(-4, "12:00") }),
  Q("q5", "meera8", "e5", [["p14", 1], ["p8", 1], ["p16", 1], ["p21", 1], ["p15", 1], ["p23", 1], ["p24", 1], ["p29", 1]], 1799, "accepted", { acceptedAt: D(-4, "10:00"), packaging: "standard", individuallyWrapped: false }),
  Q("q8", "riya12", "e8", [["p11", 1], ["p1", 1], ["p2", 1], ["p6", 1], ["p17", 1], ["p8", 1], ["p9", 1], ["p15", 1], ["p10", 1], ["p4", 1], ["p23", 1], ["p14", 1]], 4499, "accepted", { acceptedAt: D(-6, "16:04") }),
  Q("q9", "blue20", "e9", [["p28", 20], ["p24", 20]], 25000, "accepted", { packaging: "standard", individuallyWrapped: false, acceptedAt: D(-9, "12:00") }),
  Q("q10", "sana10", "e10", [["p18", 1], ["p16", 1], ["p17", 1], ["p21", 1], ["p24", 1], ["p8", 1], ["p29", 1], ["p37", 1], ["p33", 1], ["p10", 1]], 2499, "accepted", { acceptedAt: D(-4, "13:00") }),
  Q("q11", "arj10", "e11", [["p5", 1], ["p16", 1], ["p18", 1], ["p15", 1], ["p8", 1], ["p31", 1], ["p37", 1], ["p32", 1], ["p33", 1], ["p24", 1]], 2499, "accepted", { acceptedAt: D(-12, "11:00") }),
  Q("q12", "kav10", "e12", [["p16", 1], ["p21", 1], ["p8", 1], ["p23", 1], ["p15", 1], ["p29", 1], ["p31", 1], ["p37", 1], ["p24", 1], ["p22", 1]], 1999, "sent", { sentAt: D(-3, "10:00"), packaging: "standard", individuallyWrapped: false }),
];

// --- Orders ---
const mkOrder = (id: string, e: Enquiry, q: Quote, total: number, status: Order["status"], doneUpTo: number, extra: Partial<Order> = {}): Order => {
  const tasks = generateTasks(id, e.req.deliverBy!, q, seedProducts, seedRules).map((t, i) => ({ ...t, status: (i < doneUpTo ? "done" : i === doneUpTo ? "doing" : "todo") as Order["tasks"][number]["status"] }));
  return { id, enquiryId: e.id, quoteId: q.id, customerId: e.customerId, title: e.title, total, deliverBy: e.req.deliverBy!, status, tasks, collected: {}, createdAt: q.acceptedAt ?? e.createdAt, ...extra };
};
const eq = (id: string) => enquiries.find((e) => e.id === id)!;
const qq = (id: string) => quotes.find((q) => q.id === id)!;

const orders: Order[] = [
  mkOrder("#1031", eq("e11"), qq("q11"), 2499, "delivered", 99, { shipment: { carrier: "Delhivery", awb: "1490 2283 6617", status: "delivered", eta: addDays(TODAY, -2) } }),
  mkOrder("#1036", eq("e9"), qq("q9"), 25000, "ready", 5, { collected: { "Card message": "Season's greetings from Bluestone" } }),
  mkOrder("#1038", eq("e8"), qq("q8"), 4499, "in_production", 10, { collected: { "Recipient's name": "Aarav", "Song for plaque": "Tum Hi Ho", Photographs: "3 received" } }),
  mkOrder("#1039", eq("e4"), qq("q4"), 4499, "awaiting_advance", 0),
  mkOrder("#1040", eq("e10"), qq("q10"), 2499, "in_production", 3, { collected: { Theme: "Pink", "Baby name": "To be announced" } }),
  mkOrder("#1041", eq("e5"), qq("q5"), 1799, "in_production", 1),
];

const payments: Payment[] = [
  { id: "pay1", orderId: "#1031", amount: 1250, kind: "advance", method: "upi", status: "verified", ref: "UTR 634112889120", at: D(-12, "11:20") },
  { id: "pay2", orderId: "#1031", amount: 1249, kind: "balance", method: "upi", status: "verified", ref: "UTR 634519120044", at: D(-5, "09:00") },
  { id: "pay3", orderId: "#1036", amount: 12500, kind: "advance", method: "bank", status: "verified", ref: "NEFT N3426178812", at: D(-9, "15:00") },
  { id: "pay4", orderId: "#1038", amount: 2250, kind: "advance", method: "upi", status: "verified", ref: "UTR 634208554210", at: D(-6, "16:30") },
  { id: "pay5", orderId: "#1039", amount: 2250, kind: "advance", method: "upi", status: "claimed", at: D(0, "09:40"), screenshot: true },
  { id: "pay6", orderId: "#1040", amount: 1250, kind: "advance", method: "upi", status: "verified", ref: "UTR 634410781163", at: D(-4, "13:25") },
  { id: "pay7", orderId: "#1041", amount: 900, kind: "advance", method: "upi", status: "verified", ref: "UTR 634410020356", at: D(-4, "10:30") },
];

const expenses: Expense[] = [
  { id: "x1", orderId: "#1031", supplierId: "s4", category: "supplier", amount: 845, note: "Bracelet, teddy, candle + 7 small gifts", at: addDays(TODAY, -10) },
  { id: "x2", orderId: "#1031", category: "shipping", amount: 250, note: "Delhivery to Chennai", at: addDays(TODAY, -4) },
  { id: "x3", orderId: "#1036", supplierId: "s7", category: "supplier", amount: 17000, note: "20 packed corporate hampers", at: addDays(TODAY, -7) },
  { id: "x4", orderId: "#1038", supplierId: "s5", category: "supplier", amount: 440, note: "Spotify plaque, polaroids, frame", at: addDays(TODAY, -5) },
  { id: "x5", orderId: "#1038", supplierId: "s2", category: "supplier", amount: 620, note: "Analog watch + perfume", at: addDays(TODAY, -4) },
  { id: "x6", category: "packaging", amount: 2400, note: "Premium boxes × 8, wrapping rolls", at: addDays(TODAY, -8) },
  { id: "x7", orderId: "#1040", supplierId: "s4", category: "supplier", amount: 250, note: "Teddy, candle", at: addDays(TODAY, -3) },
];

// --- History (for analytics & learning) ---
// Six months of a small Surat gifting shop: ~15–35 orders a month, ₹1.5k–5k personal boxes,
// a few corporate orders around Diwali and New Year, Rakhi in August, and ~40% of enquiries
// turning into orders. Most lost enquiries simply stop replying.
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
function makeHistory(): HistoryOrder[] {
  const r = rng(7);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const names = ["Aditi", "Rohan", "Isha", "Kunal", "Pooja", "Nikhil", "Sneha", "Harsh", "Tanvi", "Yash", "Diya", "Parth", "Krupa", "Manav", "Zoya", "Om", "Hetal", "Aman", "Bhavya", "Foram", "Jinal", "Rutvik", "Nidhi", "Chirag"];
  // month → [enquiries, corporate enquiries, seasonal occasion]
  const months: [number, number, number, string | null][] = [
    [7, 42, 0, null],
    [8, 70, 0, "Raksha Bandhan"],
    [9, 38, 1, null],
    [10, 60, 4, "Diwali"],
    [11, 78, 5, "Diwali"],
    [12, 40, 2, null],
  ];
  const everyday: [string, string][] = [["Birthday", "Husband"], ["Birthday", "Wife"], ["Birthday", "Boyfriend"], ["Birthday", "Girlfriend"], ["Birthday", "Mother"], ["Birthday", "Friend"], ["Anniversary", "Husband"], ["Anniversary", "Wife"], ["Anniversary", "Parents"], ["Farewell", "Friend"], ["Baby shower", "Sister"]];
  const sets: Record<string, string[]> = {
    romantic: ["p6", "p9", "p10", "p15", "p16", "p18", "p5", "p17", "p33", "p29"],
    personalised: ["p6", "p7", "p8", "p14", "p17", "p19", "p24", "p30", "p34"],
    premium: ["p1", "p2", "p11", "p23", "p4", "p8", "p32"],
    fun: ["p3", "p7", "p12", "p20", "p13", "p22", "p35"],
    corporate: ["p28", "p27", "p24"],
  };
  const late: Record<string, number> = { s5: 0.22, s2: 0.14, s8: 0.12, s3: 0.1, s6: 0.08, s7: 0.06, s1: 0.05, s4: 0.04 };
  const out: HistoryOrder[] = [];
  let n = 0;
  for (const [month, enquiries, corporateCount, season] of months) {
    const lastDay = month === 12 ? 13 : month === 9 || month === 11 ? 30 : 31;
    for (let i = 0; i < enquiries; i++) {
      const corporate = i < corporateCount;
      const seasonal = !corporate && season && r() < 0.45;
      const [occasion, recipient] = corporate ? ["Corporate", "Team / clients"] : seasonal ? [season!, season === "Raksha Bandhan" ? pick(["Brother", "Sister"]) : pick(["Family", "Friend"])] : pick(everyday);
      const day = season === "Raksha Bandhan" && seasonal ? 12 + Math.floor(r() * 16) : season === "Diwali" && (seasonal || corporate) ? (month === 10 ? 12 + Math.floor(r() * 19) : 1 + Math.floor(r() * 7)) : 1 + Math.floor(r() * lastDay);
      const date = `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const style: HistoryOrder["style"] = corporate ? "corporate" : pick(["romantic", "romantic", "personalised", "personalised", "premium", "fun"]);
      const qty = corporate ? pick([15, 20, 25, 30, 40, 50]) : 0;
      const budget = corporate ? qty * pick([800, 1000, 1200, 1500]) : pick([999, 1499, 1499, 1999, 1999, 1999, 2499, 2499, 2999, 2999, 3499, 3999, 4999]);
      const gifts = corporate ? qty : Math.max(5, Math.min(30, Math.round(budget / 170)));
      const p = r();
      const winRate = corporate ? 0.5 : budget <= 999 ? 0.25 : budget >= 3999 ? 0.5 : 0.42;
      const converted = p < winRate;
      const q = r();
      const lostReason: HistoryOrder["lostReason"] = converted ? undefined : q < 0.5 ? "no_reply" : q < 0.85 ? "price" : "timing";
      const margin = corporate ? 0.24 + r() * 0.06 : 0.29 + r() * 0.09 + (style === "premium" ? 0.02 : 0) - (style === "fun" ? 0.02 : 0);
      const price = converted ? budget : budget;
      const set = sets[style];
      const productIds = set.filter(() => r() > 0.4);
      const supplierLate = Object.entries(late).filter(([, rate]) => r() < rate / 3).map(([id]) => id);
      out.push({
        id: `H${1000 - n++}`,
        date,
        customer: corporate ? pick(["Arvind Textiles", "Kiran Gems", "Shiv Infra", "Nexa Motors Surat", "Zen Diamonds", "Radhe Logistics"]) : pick(names),
        channel: corporate ? "whatsapp" : r() < 0.62 ? "whatsapp" : "instagram",
        occasion,
        recipient,
        qty: gifts,
        budget,
        style,
        converted,
        lostReason,
        price,
        cost: Math.round(price * (1 - margin)),
        productIds: productIds.length ? productIds : [set[0]],
        replaced: r() > 0.8 ? [pick(["p2", "p3", "p11", "p6"])] : [],
        supplierLate,
        prepHours: corporate ? Math.round(8 + qty * 0.25) : Math.round((1 + gifts * 0.08 + r()) * 10) / 10,
        aiHandled: false,
      });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

// Only the channels Docket really connects today. Everything else is listed as "coming soon" in the UI.
const integrations: Integration[] = [
  { id: "whatsapp", name: "WhatsApp Business", status: "connected", detail: "+91 98250 ••••• · WhatsApp Cloud API" },
  { id: "instagram", name: "Instagram", status: "connected", detail: "@tadaa.gifts · professional account" },
];

export function makeSeed(): State {
  return {
    version: 4,
    business: { name: "Tadaa Gifts", city: "Surat", owner: "", plan: "Pilot", inboundEmail: "", upiId: "demo-shop@upi" },
    rules: seedRules,
    products: seedProducts,
    suppliers: seedSuppliers,
    customers,
    conversations,
    messages,
    enquiries,
    quotes,
    orders,
    payments,
    expenses,
    followUps: [],
    history: makeHistory(),
    integrations,
    assistant: [],
    seq: 2000,
  };
}
