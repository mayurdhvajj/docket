import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, Prose } from "@/components/site/PageShell";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service · Docket", description: "The terms for using Docket." };

export default function Page() {
  return (
    <PageShell eyebrow="Legal" title="Terms of service" lede={<p>Last updated {SITE.lastUpdated}</p>}>
      <Prose>
        <p>These terms are an agreement between you (the business using Docket) and {SITE.legalName}, {SITE.entity} (&ldquo;Docket&rdquo;, &ldquo;we&rdquo;). By creating an account or using Docket you agree to them. If you use Docket for a business, you confirm you are allowed to accept these terms for it.</p>

        <h2>1. The service</h2>
        <p>Docket helps businesses handle custom orders from WhatsApp, Instagram and email: an inbox, enquiry tracking, quotes and margin checks, AI-drafted replies, follow-ups, order and production tracking, payments you record, and analytics. During the pilot, features may change, and some parts may be marked as test or demo features.</p>

        <h2>2. Your account</h2>
        <ul>
          <li>Give accurate details and keep your login private. You are responsible for activity in your account.</li>
          <li>Tell us straight away at <a href={`mailto:${SITE.email}`}>{SITE.email}</a> if you think your account has been misused.</li>
        </ul>

        <h2>3. WhatsApp, Instagram and other platforms</h2>
        <ul>
          <li>You connect your own WhatsApp Business and Instagram accounts. You must follow Meta&apos;s terms and policies, including the WhatsApp Business Messaging Policy and Commerce Policy, and only message people who have contacted you or agreed to hear from you.</li>
          <li>Meta charges for some WhatsApp messages. Those charges are billed by Meta (or passed on at cost) and are separate from Docket&apos;s fees.</li>
          <li>We are not responsible for outages, limits, account restrictions or policy decisions made by Meta or other platforms.</li>
        </ul>

        <h2>4. AI suggestions and automation</h2>
        <ul>
          <li>Docket&apos;s AI reads messages and suggests replies, products and quotes. Suggestions can be wrong. Prices, totals and margins are calculated from the costs and rules you enter.</li>
          <li>You choose how much Docket sends on its own (Copilot, Semi-auto or Autopilot). You are responsible for messages sent from your account, including automatic ones you have enabled, and for the prices and promises you make to your customers.</li>
          <li>Docket records a customer&apos;s &ldquo;payment done&rdquo; message as a claim. Always confirm money has actually reached your account before acting on it.</li>
        </ul>

        <h2>5. Your data</h2>
        <p>You own your business data and your customers&apos; data. You give us permission to process it only to provide and improve Docket for you, as described in our <Link href="/privacy">Privacy Policy</Link>. You confirm you have the right to share your customers&apos; data with us for this purpose, and you will tell your customers that you use software to manage their orders where the law requires it.</p>

        <h2>6. Acceptable use</h2>
        <p>Do not use Docket to send spam, unlawful or misleading content, sell prohibited goods, collect data without permission, attack or overload our systems, or copy or resell Docket without our written agreement.</p>

        <h2>7. Fees</h2>
        <p>Docket is free during the pilot. Paid plans will be shown on our website and agreed before you are charged. See <Link href="/refunds">cancellations and refunds</Link>.</p>

        <h2>8. Ending the service</h2>
        <p>You can stop using Docket and ask us to close your account at any time. We may suspend or close accounts that break these terms or put others at risk, and will tell you why where we can. After closure you can ask for an export of your data within 30 days; then it is deleted as described in the Privacy Policy.</p>

        <h2>9. Liability</h2>
        <p>Docket is provided &ldquo;as is&rdquo;, especially during the pilot. To the extent the law allows, we are not liable for indirect losses (such as lost orders or profits), and our total liability is limited to the fees you paid us in the 3 months before the claim (or ₹1,000 if you paid nothing). Nothing in these terms limits liability that cannot be limited by law.</p>

        <h2>10. Changes and law</h2>
        <p>We may update these terms and will notify you of significant changes. These terms are governed by the laws of India, and courts in {SITE.city === "India" ? "our registered city" : SITE.city} have jurisdiction.</p>

        <h2>11. Contact</h2>
        <p>Questions: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>{SITE.address && <> · {SITE.address}</>}</p>
      </Prose>
    </PageShell>
  );
}
