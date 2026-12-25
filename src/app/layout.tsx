import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";

// Two families only: Bricolage for headings, Geist for everything else.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Docket · From chat to checkout",
  description:
    "The smarter way to manage orders. Docket reads your customers' WhatsApp messages, works out the price from your own list and keeps track of every order until it's delivered.",
  openGraph: {
    title: "From chat to checkout. The smarter way to manage orders.",
    description: "Docket turns WhatsApp chats into orders for small shops.",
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
