import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { shareImage, SITE } from "@/lib/share";
import "./globals.css";

// Two families only: Bricolage for headings, Geist for everything else.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Docket · Selling in DMs? Try Docket.",
  description:
    "It takes the order, sends the price, tracks the payment and remembers the date. You just pack. AI-first order management for WhatsApp chats and your own website.",
  openGraph: {
    ...shareImage("home"),
    title: "Selling in DMs? Try Docket. You just pack.",
    description: "It takes the order, sends the price, tracks the payment and remembers the date. Works with WhatsApp and your website. Instagram is coming soon.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add their own attributes to <html>; this ignores those, on this tag only.
    // data-scroll-behavior: sections scroll smoothly, but a new page opens straight at the top.
    <html suppressHydrationWarning lang="en" data-scroll-behavior="smooth" className={`${geist.variable} ${bricolage.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
