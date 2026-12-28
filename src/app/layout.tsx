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
    description: "It takes the order, sends the price, tracks the payment and remembers the date. Works with WhatsApp, Instagram and your website.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add their own attributes to <html>; this ignores those, on this tag only.
    // data-scroll-behavior: sections scroll smoothly, but a new page opens straight at the top.
    <html suppressHydrationWarning lang="en" data-scroll-behavior="smooth" className={`${geist.variable} ${bricolage.variable} antialiased`}>
      <body className="min-h-dvh">
        {/* Only in "next dev": Chrome on iPhone tags every form and box for its autofill before React starts, and Next then reports an issue on the screen. Take the tags off again. */}
        {process.env.NODE_ENV === "development" && <script dangerouslySetInnerHTML={{ __html: 'new MutationObserver((all)=>{for(const m of all)m.target.removeAttribute("__gcruniqueid")}).observe(document,{subtree:true,attributes:true,attributeFilter:["__gcruniqueid"]})' }} />}
        {/* The first page of a visit shows a short loading animation, if it has one (FirstLoad.tsx). It has to be known before anything is drawn. */}
        <script dangerouslySetInnerHTML={{ __html: 'try{if(!sessionStorage.docketSeen){sessionStorage.docketSeen=1;if(!matchMedia("(prefers-reduced-motion: reduce)").matches){const c=document.documentElement.classList;c.add("first-visit");setTimeout(()=>c.remove("first-visit"),3000)}}}catch{}' }} />
        {children}
      </body>
    </html>
  );
}
