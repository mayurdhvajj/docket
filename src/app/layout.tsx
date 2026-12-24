import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";

// Two families only: Bricolage for headings, Geist for everything else.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Docket · Turn customer chats into profitable custom orders",
  description:
    "Docket is an AI employee for businesses that sell custom products on WhatsApp, Instagram and email. It understands requests in any language, quotes from your real costs, protects your margin and tracks every order to delivery.",
  openGraph: {
    title: "Docket · Every order is different. Your margin shouldn't be.",
    description: "AI that turns WhatsApp conversations into priced, fulfilment-ready orders.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add their own attributes to <html>; this ignores those, on this tag only.
    <html suppressHydrationWarning lang="en" className={`${geist.variable} ${bricolage.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
