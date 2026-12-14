import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Cancellations & refunds · Docket", description: "Docket's cancellation and refund policy." };

export default function Page() {
  return (
    <PageShell eyebrow="Legal" title="Cancellations & refunds" lede={<p>Last updated {SITE.lastUpdated}</p>}>
      <Prose>
        <p>This policy covers subscriptions to Docket. It does not cover orders you place with businesses that use Docket: for those, contact the business you ordered from.</p>
        <h2>Pilot</h2>
        <p>Docket is free during the pilot. Nothing is charged, so there is nothing to cancel or refund.</p>
        <h2>Paid plans</h2>
        <ul>
          <li><strong>Cancel any time</strong> from your account or by emailing <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. Your plan stays active until the end of the period you paid for and does not renew.</li>
          <li><strong>First payment:</strong> if Docket isn&apos;t right for you, ask within 7 days of your first payment for a full refund.</li>
          <li><strong>After that:</strong> monthly fees already paid are not refunded for partial months. Annual plans can be refunded for the unused full months if you cancel within the first 30 days.</li>
          <li><strong>Charged by mistake</strong> (a duplicate payment, or a charge after you cancelled): we refund it in full.</li>
          <li>WhatsApp messaging charges billed by Meta are not refundable by Docket.</li>
        </ul>
        <h2>How refunds are paid</h2>
        <p>Approved refunds go back to the original payment method within 5–7 working days, depending on your bank.</p>
        <h2>Contact</h2>
        <p><a href={`mailto:${SITE.email}`}>{SITE.email}</a>{SITE.address && <> · {SITE.address}</>}</p>
      </Prose>
    </PageShell>
  );
}
