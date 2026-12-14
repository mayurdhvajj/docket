// Demo "AI" extractor. In production this is an LLM call with structured output
// (e.g. Sarvam for Indian languages); here it's a rule-based stand-in so the demo runs offline.
// It understands romanised Gujarati, Hinglish and English for the gifting use case.

import { MONTH_NAMES, DOW_NAMES, TODAY, addDays, dowIndex } from "../dates";
import type { Intent, Lang, Requirements } from "../types";

export const PRODUCT_WORDS: [RegExp, string][] = [
  [/wallet|purse/, "p1"],
  [/perfume|scent|attar/, "p2"],
  [/t-?shirt|tee\b/, "p3"],
  [/belt/, "p4"],
  [/bracelet|kada/, "p5"],
  [/spotify/, "p6"],
  [/newspaper/, "p7"],
  [/photo ?frame|\bframe\b/, "p8"],
  [/open[- ]?when|letters?\b/, "p9"],
  [/love ?(notes )?jar|\bjar\b/, "p10"],
  [/watch|ghadiyal|ghadi/, "p11"],
  [/keychain/, "p12"],
  [/\bbat\b/, "p13"],
  [/\bmug\b|cup/, "p14"],
  [/chocolate|choco/, "p15"],
  [/candle/, "p16"],
  [/polaroid/, "p17"],
  [/teddy/, "p18"],
  [/socks/, "p20"],
  [/plant/, "p21"],
];

const NUM_WORDS: Record<string, number> = {
  ek: 1, be: 2, do: 2, tran: 3, teen: 3, char: 4, paanch: 5, panch: 5, das: 10, bara: 12, barah: 12, pandar: 15, pandrah: 15,
  vees: 20, bees: 20, pachis: 25, pachees: 25, trees: 30, tees: 30, chalis: 40, pachaas: 50, pachas: 50, so: 100, sau: 100,
  ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50, hundred: 100,
};
const CITIES = ["surat", "ahmedabad", "vadodara", "baroda", "rajkot", "mumbai", "pune", "delhi", "bangalore", "bengaluru", "chennai", "hyderabad", "kolkata", "jaipur", "indore", "tamil nadu", "gujarat", "navsari", "bharuch", "valsad"];
const OCCASIONS: [RegExp, string][] = [
  [/(\d+)(st|nd|rd|th)? ?(birthday|bday|janmdin)/, "$1th birthday"],
  [/birthday|bday|janmdin|janamdin/, "Birthday"],
  [/anniversary|anniv/, "Anniversary"],
  [/valentine/, "Valentine's Day"],
  [/wedding|shaadi|lagna|lagan/, "Wedding"],
  [/baby shower|godh bharai/, "Baby shower"],
  [/diwali|deepavali/, "Diwali"],
  [/new year/, "New Year"],
  [/rakhi|raksha/, "Raksha Bandhan"],
  [/farewell/, "Farewell"],
  [/offsite|employees|team|corporate|client/, "Corporate"],
];
const RECIPIENTS: [RegExp, string][] = [
  [/husband|pati\b|hubby/, "Husband"],
  [/boyfriend|\bbf\b/, "Boyfriend"],
  [/girlfriend|\bgf\b/, "Girlfriend"],
  [/wife|patni/, "Wife"],
  [/mom\b|mummy|mother|maa\b|mummi/, "Mother"],
  [/dad\b|papa|father|pappa/, "Father"],
  [/sister|behen|bahen|didi/, "Sister"],
  [/brother|bhai\b|bhaiya(?! )/, "Brother"],
  [/friend|dost|bestie/, "Friend"],
  [/employees|team|staff|clients?/, "Team / clients"],
];
const LIKES = ["cricket", "perfume", "wallet", "watch", "romantic", "chocolate", "coffee", "plants", "music", "football", "gaming", "books", "jewellery", "photos"];

export function detectLanguage(t: string): Lang {
  const s = " " + t.toLowerCase() + " ";
  const gu = [" che ", " chhe ", " joie ", " joiye ", " mare ", " ane ", " nu ", " ni ", " kai ", " pela ", " karvu", " karvanu", " mokal", " nakho", " muki", " tamara", " ame ", " ketla", " ketlu", " sudhi", " haa ", " kem ", " game che", " ej "];
  const hi = [" hai ", " chahiye", " ka ", " ki ", " kya ", " mein ", " nahi ", " bhaiya", " hona ", " kar do", " kitna", " kab ", " aur ", " tak ", " bhej", " hoga", " dena", " likhna"];
  const g = gu.filter((w) => s.includes(w)).length;
  const h = hi.filter((w) => s.includes(w)).length;
  if (g >= 2 && g >= h) return "gu";
  if (h >= 2) return "hi";
  return "en";
}

function parseAmount(raw: string) {
  const k = /k$/i.test(raw);
  const n = Number(raw.replace(/[,k]/gi, ""));
  return k ? n * 1000 : n;
}

export function parseDate(text: string): { date?: string; text?: string } {
  const s = text.toLowerCase();
  const year = TODAY.slice(0, 4);
  // "25 December", "25th dec", "dec 25"
  for (let m = 0; m < 12; m++) {
    const name = MONTH_NAMES[m];
    const short = name.slice(0, 3);
    const re1 = new RegExp(`(\\d{1,2})(st|nd|rd|th)?\\s*(${name}|${short})\\b`);
    const re2 = new RegExp(`\\b(${name}|${short})\\s*(\\d{1,2})\\b`);
    const m1 = s.match(re1) ?? s.match(re2);
    if (m1) {
      const day = Number(m1[1].match(/\d+/) ? m1[1] : m1[2]);
      let y = Number(year);
      const mm = String(m + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      if (`${y}-${mm}-${dd}` < TODAY) y += 1;
      return { date: `${y}-${mm}-${dd}` };
    }
    if (new RegExp(`\\b(in |by |before |)${name}\\b`).test(s)) return { text: name[0].toUpperCase() + name.slice(1) };
  }
  // "15th", "by 18th"
  const dm = s.match(/\b(?:by|before|on|till|tak|pela|sudhi)?\s*(\d{1,2})(st|nd|rd|th)\b/);
  if (dm) {
    const day = Number(dm[1]);
    let [y, m] = TODAY.split("-").map(Number);
    if (day < Number(TODAY.slice(8))) m += 1;
    if (m > 12) { m = 1; y += 1; }
    return { date: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
  }
  for (let d = 0; d < 7; d++) {
    if (new RegExp(`\\b${DOW_NAMES[d]}|\\b${DOW_NAMES[d].slice(0, 3)}\\b`).test(s)) {
      const diff = (d - dowIndex(TODAY) + 7) % 7 || 7;
      return { date: addDays(TODAY, diff) };
    }
  }
  if (/\bkal\b|tomorrow/.test(s)) return { date: addDays(TODAY, 1) };
  if (/next week|aavta athvadiye|agle hafte/.test(s)) return { text: "next week" };
  return {};
}

export type Extraction = {
  language: Lang;
  intents: Intent[];
  req: Partial<Requirements>;
  add: string[]; // product ids to include
  remove: string[]; // product ids to exclude
  paymentAmount?: number;
  askPrice?: number; // customer's counter-offer
  confidence: number;
  summary: string[];
};

export function classify(text: string): Intent[] {
  const s = text.toLowerCase();
  const out: Intent[] = [];
  if (/paid|payment (done|kar|thai|ho gay)|transferred|bhej diya|gpay|phonepe|upi|screenshot|sent the money/.test(s)) out.push("payment_claim");
  if (/too expensive|costly|mehenga|monghu|discount|kam karo|ochu|less price|best price|can you do .*for|\bfor ₹?\d/.test(s)) out.push("negotiation");
  if (/where is|kab aayega|kyare aavse|track|status|delivery kab|not received|reached\?/.test(s)) out.push("delivery_enquiry");
  if (/urgent|asap|jaldi|before friday|by tomorrow|kal tak|today itself|aaj j/.test(s)) out.push("urgent");
  if (/remove|replace|instead|badle|kadhi|hatao|change|add |muki do|daal do|nakhi do|actually|increase|reduce/.test(s)) out.push("modification");
  if (/^(ok|okay|done|confirm|yes|haa|ha |chalse|chalega|final)/.test(s.trim()) || /confirm|go ahead|book it|final kar/.test(s)) out.push("confirmation");
  if (/loved|thank you|thanks|amazing|beautiful|mast|saras/.test(s) && !/\?/.test(s)) out.push("feedback");
  if (/\b\d{6}\b|address|size|photo|name is|naam/.test(s) && !out.length) out.push("details");
  if (/how much|price|rate|kitna|ketla|budget|want|need|joie|chahiye|gift|hamper|box|cake/.test(s) && !out.includes("modification") && !out.includes("payment_claim")) out.push("new_enquiry");
  return out.length ? Array.from(new Set(out)) : ["general"];
}

export function extract(text: string): Extraction {
  const s = text.toLowerCase().replace(/\s+/g, " ");
  const req: Partial<Requirements> = {};
  const summary: string[] = [];
  const language = detectLanguage(text);
  const intents = classify(text);

  // budget: "budget 5000", "under ₹3,000", "5000 sudhi", "upto 2.5k"
  const bm =
    s.match(/(?:budget|under|upto|up to|within|max|around|less than)\s*(?:of|is|che|hai|:)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+k?)/) ??
    s.match(/(?:₹|rs\.?|inr)\s*([\d,]+k?)\s*(?:sudhi|tak|budget|max|ma|mein)?/) ??
    s.match(/([\d,]+k?)\s*(?:sudhi|tak|nu budget|ka budget|budget)/);
  if (bm && !intents.includes("payment_claim")) {
    const amount = parseAmount(bm[1]);
    if (amount >= 200) {
      if (intents.includes("negotiation") && !/budget/.test(s)) req.budget = undefined;
      else req.budget = amount;
    }
  }
  if (/increase|badha|vadhari|raise/.test(s) && req.budget) summary.push(`Budget increased to ₹${req.budget}`);

  // quantity
  const qm = s.match(/(\d+)\s*(?:individually wrapped |personalised |personalized |small |different )?(gifts?|items?|pcs|pieces|nang|t-?shirts?|hampers?|boxes|mugs|diaries)/);
  if (qm) req.quantity = Number(qm[1]);
  else {
    const wm = s.match(new RegExp(`\\b(${Object.keys(NUM_WORDS).join("|")})\\s+(gifts?|items?|nang|wala|vala)`));
    if (wm) req.quantity = NUM_WORDS[wm[1]];
  }

  // occasion / recipient
  for (const [re, label] of OCCASIONS) {
    const m = s.match(re);
    if (m) { req.occasion = label.includes("$1") ? label.replace("$1", m[1]) : label; break; }
  }
  for (const [re, label] of RECIPIENTS) if (re.test(s)) { req.recipient = label; break; }

  // packaging
  if (/individual(ly)? wrap|alag alag wrap|alag se wrap|each wrapped|separately wrapped/.test(s)) req.individuallyWrapped = true;
  if (/premium (box|packaging|pack)/.test(s)) req.packaging = "premium";
  if (/personali[sz]ed|custom|naam|name on|photo/.test(s)) req.personalisation = true;

  // location / pin / address
  const pin = s.match(/\b([1-9]\d{5})\b/);
  if (pin) req.pin = pin[1];
  const city = CITIES.find((c) => s.includes(c));
  if (city) req.location = city.replace(/\b\w/g, (c) => c.toUpperCase());
  if (/office address|office pe|office ma|deliver (it )?to (my )?office/.test(s)) { req.address = "Office address (to confirm)"; summary.push("Delivery moved to office address"); }

  // date
  const d = parseDate(s);
  if (d.date) req.deliverBy = d.date;
  else if (d.text) req.deliverByText = d.text;

  // likes
  const likes = LIKES.filter((l) => s.includes(l));
  if (/romantic|love|cute/.test(s)) likes.push("romantic");
  if (likes.length) req.likes = Array.from(new Set(likes));

  // size
  const size = s.match(/\bsize\s*(xs|s|m|l|xl|xxl|\d{2})\b|\b(xs|xl|xxl)\b/);
  if (size) req.sizes = (size[1] ?? size[2]).toUpperCase();

  // add / remove products: "remove the wallet", "perfume kadhi nakho", "X ni jagyae Y", "Y instead", "add a mug"
  const add: string[] = [];
  const remove: string[] = [];
  const clauses = s.split(/[.,;!?]| and | ane | aur | but /);
  for (const c of clauses) {
    const ids = PRODUCT_WORDS.filter(([re]) => re.test(c)).map(([, id]) => id);
    if (!ids.length) continue;
    const isRemove = /remove|kadhi|hatao|hata do|nahi joie|no |don't want|without|skip|kadhi nakho|nikal/.test(c);
    const isSwap = /instead|badle|jagyae|jagah/.test(c);
    if (isSwap && ids.length >= 2) { remove.push(ids[0]); add.push(ids[1]); }
    else if (isRemove) remove.push(...ids);
    else if (/add|muki do|mukjo|daal|nakhi|include|plus|bhi|pan|also|want|joie|chahiye|game che|likes|instead/.test(c) || intents.includes("new_enquiry")) add.push(...ids);
  }
  // "perfume kadhi nakho ane ena badle watch muki do" → split across clauses: handle "ena badle"/"instead" clause with single id as add
  if (/badle|instead|jagyae|jagah/.test(s) && remove.length && !add.length) {
    const after = s.split(/badle|instead|jagyae|jagah/)[1] ?? "";
    add.push(...PRODUCT_WORDS.filter(([re]) => re.test(after)).map(([, id]) => id));
  }
  // payment
  const pay = s.match(/(?:paid|transferred|bhej(?:a|ya)|sent|payment(?: of)?)\s*(?:₹|rs\.?)?\s*([\d,]+)/) ?? (intents.includes("payment_claim") ? s.match(/(?:₹|rs\.?)\s*([\d,]+)/) : null);
  const paymentAmount = pay ? parseAmount(pay[1]) : undefined;
  // counter-offer
  const ask = intents.includes("negotiation") ? s.match(/(?:for|in|at|ma|mein|₹|rs\.?)\s*₹?\s*([\d,]{3,}k?)/) : null;
  const askPrice = ask ? parseAmount(ask[1]) : undefined;

  if (req.quantity) summary.push(`${req.quantity} items`);
  if (req.budget && !summary.some((x) => x.startsWith("Budget"))) summary.push(`Budget ₹${req.budget}`);
  if (req.deliverBy) summary.push(`Deliver by ${req.deliverBy}`);
  if (add.length) summary.push(`Add ${add.length} item(s)`);
  if (remove.length) summary.push(`Remove ${remove.length} item(s)`);

  const found = Object.keys(req).length + add.length + remove.length;
  return {
    language,
    intents,
    req,
    add: Array.from(new Set(add)),
    remove: Array.from(new Set(remove)),
    paymentAmount,
    askPrice,
    confidence: Math.min(0.98, 0.55 + found * 0.06),
    summary,
  };
}

/** Extract from a pasted multi-line conversation: merge customer lines in order (later lines win). */
export function extractConversation(raw: string) {
  const lines = raw
    .split(/\n+/)
    .map((l) => l.replace(/^\[?[\d/:,\s]+(am|pm)?\]?\s*-?\s*/i, "").trim())
    .filter(Boolean);
  const customerLines = lines.filter((l) => !/^(me|tadaa|you|business|shop)\s*:/i.test(l)).map((l) => l.replace(/^[^:]{1,25}:\s*/, ""));
  const merged: Extraction = { language: "en", intents: [], req: {}, add: [], remove: [], confidence: 0, summary: [] };
  const langs: Lang[] = [];
  for (const line of customerLines) {
    const e = extract(line);
    langs.push(e.language);
    merged.req = { ...merged.req, ...Object.fromEntries(Object.entries(e.req).filter(([, v]) => v !== undefined)) };
    if (e.req.likes) merged.req.likes = Array.from(new Set([...(merged.req.likes ?? []), ...e.req.likes]));
    merged.add = Array.from(new Set([...merged.add.filter((id) => !e.remove.includes(id)), ...e.add]));
    merged.remove = Array.from(new Set([...merged.remove.filter((id) => !e.add.includes(id)), ...e.remove]));
    merged.intents = Array.from(new Set([...merged.intents, ...e.intents]));
  }
  merged.language = langs.includes("gu") ? "gu" : langs.includes("hi") ? "hi" : "en";
  const found = Object.keys(merged.req).length + merged.add.length;
  merged.confidence = Math.min(0.97, 0.5 + found * 0.05);
  return { ...merged, lines: customerLines.length };
}
