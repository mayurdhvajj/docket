import type { Metadata } from "next";

export const SITE = "https://www.mydocket.store";
const ALT = {
  home: "Selling in DMs? Try Docket. It takes the order, sends the price and tracks the payment. You just pack.",
  demo: "Be the customer. Watch Docket. Text a sample shop, no login needed.",
  docs: "Docket Docs. Bring your website's orders into Docket, and send every update back.",
};

/** The large picture X, WhatsApp and others show for a shared link. A page that sets its own openGraph needs this too, because it replaces the layout's. */
export const shareImage = (name: keyof typeof ALT): NonNullable<Metadata["openGraph"]> => ({ siteName: "Docket", images: [{ url: `/share/${name}.png`, width: 1200, height: 630, alt: ALT[name] }] });
