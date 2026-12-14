import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, Prose } from "@/components/site/PageShell";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Delete your data · Docket", description: "How to ask Docket to delete your data, including data received through WhatsApp, Instagram or Facebook login." };

export default function Page() {
  const mail = `mailto:${SITE.email}?subject=${encodeURIComponent("Data deletion request")}`;
  return (
    <PageShell eyebrow="Your data" title="How to delete your data" lede={<p>You can ask us to delete your data at any time. We confirm deletion within 30 days.</p>}>
      <Prose>
        <h2>If you use Docket for your business</h2>
        <ol>
          <li>Disconnect WhatsApp and Instagram: in Docket go to <strong>Integrations &amp; setup</strong>, or remove Docket from your Meta Business settings under <em>Business integrations</em> / <em>Apps</em>.</li>
          <li>Email <a href={mail}>{SITE.email}</a> from your account email with the subject &ldquo;Data deletion request&rdquo;, and tell us your business name.</li>
          <li>We delete your account, catalogue, conversations, orders and connection tokens within 30 days, and email you when it&apos;s done. Records the law requires us to keep (such as invoices) are kept only as long as required.</li>
        </ol>

        <h2>If you messaged a business that uses Docket</h2>
        <p>Your messages belong to that business. Ask the business to delete your conversation, or email <a href={mail}>{SITE.email}</a> with the business name and the WhatsApp number or Instagram username you used. We will forward your request to the business and help it delete the data from Docket.</p>

        <h2>If you joined our waitlist or signed up on this website</h2>
        <p>Email <a href={mail}>{SITE.email}</a> from the same email, or mention the WhatsApp number you used, and we will delete your details.</p>

        <h2>Signed up with Google</h2>
        <p>Email us to delete your details. You can also remove Docket&apos;s access at any time from your Google Account under <em>Security → Third-party apps &amp; services</em>.</p>

        <h2>Logged in with Facebook or Instagram</h2>
        <p>You can also remove Docket from your Facebook or Instagram settings (<em>Apps and websites</em>). When Meta tells us you removed the app, we stop receiving your data; email us to delete what we already have.</p>

        <p>More detail is in our <Link href="/privacy">Privacy Policy</Link>.</p>
      </Prose>
    </PageShell>
  );
}
