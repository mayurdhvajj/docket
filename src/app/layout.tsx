import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";

// Two families only: Bricolage for headings, Geist for everything else.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Docket · From chat to checkout",
  description:
    "AI order management for shops that sell in chats and DMs. Docket reads your customers' WhatsApp messages, fills in the order, works out the price from your own list and keeps track of it until it's delivered.",
  openGraph: {
    title: "From chat to checkout. AI order management for shops that sell in chats and DMs.",
    description: "Docket turns WhatsApp chats into orders for small shops. Instagram is coming soon.",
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
