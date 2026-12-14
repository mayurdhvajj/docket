// Reply templates in the customer's language. Production would generate these with an LLM
// constrained by the business's tone; templates keep the demo deterministic.

import { fmtDate } from "../dates";
import { inr } from "../format";
import type { Lang } from "../types";
import type { MissingField } from "./pricing";

const join = (xs: string[], lang: Lang) => {
  const and = lang === "gu" ? " ane " : lang === "hi" ? " aur " : " and ";
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + and + xs[xs.length - 1];
};

const MISSING_WORDS: Record<string, Record<Lang, string>> = {
  quantity: { en: "how many gifts you'd like", hi: "kitne gifts chahiye", gu: "ketla gifts joie che" },
  budget: { en: "your budget", hi: "aapka budget", gu: "tamaru budget" },
  deliverBy: { en: "the exact delivery date", hi: "delivery ki exact date", gu: "delivery ni exact tarikh" },
  pin: { en: "the PIN code", hi: "PIN code", gu: "PIN code" },
  address: { en: "the full delivery address", hi: "poora address", gu: "puru address" },
  photos: { en: "2–3 photos for the personalised gifts", hi: "personalised gifts ke liye 2–3 photos", gu: "personalised gifts mate 2–3 photos" },
  size: { en: "the T-shirt size", hi: "T-shirt ka size", gu: "T-shirt nu size" },
  recipientName: { en: "the recipient's name", hi: "jinke liye gift hai unka naam", gu: "jemne gift aapvanu che emnu naam" },
  message: { en: "a short message for the card", hi: "card ke liye ek chhota message", gu: "card mate ek nano message" },
};

export function askMissing(missing: MissingField[], lang: Lang, name?: string) {
  const parts = missing.slice(0, 3).map((m) => MISSING_WORDS[m.key]?.[lang] ?? m.label.toLowerCase());
  if (lang === "gu") return `Thank you${name ? " " + name : ""}! 😊 Box perfect banavva mate, ${join(parts, lang)} janavsho?`;
  if (lang === "hi") return `Thank you${name ? " " + name : ""}! 😊 Box perfect banane ke liye ${join(parts, lang)} bata dijiye?`;
  return `Thanks${name ? " " + name : ""}! 😊 To make the box perfect, could you share ${join(parts, lang)}?`;
}

export function quoteReady(count: number, price: number, highlights: string[], link: string, lang: Lang) {
  const h = highlights.slice(0, 4).join(", ");
  if (lang === "gu") return `Tamara mate ${count} gifts nu box tayar che 🎁 ${h} ane biji surprises. Total ${inr(price)} including packaging & shipping. Full list ane photos ahiya: ${link}`;
  if (lang === "hi") return `Aapke liye ${count} gifts ka box ready hai 🎁 ${h} aur bahut kuch. Total ${inr(price)} packaging & shipping ke saath. Poori list aur photos yahan: ${link}`;
  return `Your ${count}-gift box is ready 🎁 ${h} and more. Total ${inr(price)} including packaging & shipping. See the full list & photos: ${link}`;
}

export function changeAck(changes: string[], price: number, lang: Lang) {
  const c = changes.join(", ");
  if (lang === "gu") return `Done! ${c} ✅ Navo total ${inr(price)} j rahese.`;
  if (lang === "hi") return `Ho gaya! ${c} ✅ Naya total ${inr(price)} hi rahega.`;
  return `Done! ${c} ✅ Your total stays ${inr(price)}.`;
}

export function paymentClaimReceived(amount: number | undefined, lang: Lang) {
  const a = amount ? inr(amount) + " " : "";
  if (lang === "gu") return `Thank you! Tamaru ${a}payment check kari ne confirm karie chhiye 🙏`;
  if (lang === "hi") return `Thank you! Aapka ${a}payment verify karke turant confirm karte hain 🙏`;
  return `Thank you! We're verifying your ${a}payment and will confirm shortly 🙏`;
}

export function paymentVerified(amount: number, orderId: string, lang: Lang) {
  if (lang === "gu") return `${inr(amount)} payment mali gayu ✅ Order ${orderId} production ma che!`;
  if (lang === "hi") return `${inr(amount)} payment mil gaya ✅ Order ${orderId} production mein hai!`;
  return `${inr(amount)} received ✅ Order ${orderId} is now in production!`;
}

export function deliveryStatus(orderId: string, status: string, eta: string | undefined, lang: Lang) {
  const e = eta ? fmtDate(eta) : "";
  if (lang === "gu") return `Order ${orderId}: ${status}${e ? `, ${e} sudhi pahochi jase` : ""} 🚚`;
  if (lang === "hi") return `Order ${orderId}: ${status}${e ? `, ${e} tak pahunch jayega` : ""} 🚚`;
  return `Order ${orderId}: ${status}${e ? `, arriving by ${e}` : ""} 🚚`;
}

export function paymentLink(amount: number, link: string, lang: Lang) {
  if (lang === "gu") return `Perfect! ${inr(amount)} advance aa link par pay kari shako: ${link}`;
  if (lang === "hi") return `Perfect! ${inr(amount)} advance is link par pay kar dijiye: ${link}`;
  return `Perfect! Please pay the ${inr(amount)} advance here: ${link}`;
}

export function generic(lang: Lang) {
  if (lang === "gu") return "Haa chokkas! Ek minute ma janavu 😊";
  if (lang === "hi") return "Haan zaroor! Ek minute mein batate hain 😊";
  return "Sure thing! Let me check and get back to you in a minute 😊";
}

export function feedbackAsk(name: string, lang: Lang) {
  if (lang === "gu") return `Hi ${name}! Gift box kevu laagyu? 😊 Tamaro feedback amara mate bahu important che.`;
  if (lang === "hi") return `Hi ${name}! Gift box kaisa laga? 😊 Aapka feedback hamare liye bahut important hai.`;
  return `Hi ${name}! How did the gift box go? 😊 We'd love a quick review.`;
}

export const LANG_LABEL: Record<Lang, string> = { gu: "Gujarati", hi: "Hindi / Hinglish", en: "English" };
