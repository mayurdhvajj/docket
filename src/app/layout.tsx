import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Docket · Turn customer chats into profitable custom orders",
  description:
    "Docket is an AI employee for businesses that sell custom products on WhatsApp, Instagram and email. It understands requests in Indian languages, quotes from your real costs, protects your margin and tracks every order to delivery.",
  openGraph: {
    title: "Docket · Every order is different. Your margin shouldn't be.",
    description: "AI that turns WhatsApp, Instagram and email conversations into priced, fulfilment-ready orders.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${bricolage.variable} ${instrument.variable} antialiased`}
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
