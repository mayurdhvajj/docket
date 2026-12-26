import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, Prose } from "@/components/site/PageShell";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy · Docket", description: "How Docket collects, uses and protects data, including messages received through WhatsApp and Instagram." };

export default function Page() {
  return (
    <PageShell eyebrow="Legal" title="Privacy policy" lede={<p>Last updated {SITE.lastUpdated}</p>}>
      <Prose>
        <p>
          This policy explains how {SITE.legalName} (&ldquo;Docket&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), {SITE.entity}, handles personal data when you visit {SITE.domain}, join our waitlist, use the Docket app, or message a business that uses Docket. We follow India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act) and the policies of the platforms we connect to, including Meta&apos;s Platform Terms.
        </p>

        <h2>1. Who we are, and our two roles</h2>
        <ul>
          <li><strong>For our own customers</strong> (businesses that sign up for Docket), we decide how their account data is used. We are the data fiduciary for it.</li>
          <li><strong>For the end customers of those businesses</strong> (people who message a business on WhatsApp, Instagram or email, or order on its website), we process messages and orders only on that business&apos;s instructions, to provide Docket to them. The business is responsible for that data; we act as its data processor. If you messaged or ordered from a business, you can also contact that business directly about your data.</li>
        </ul>

        <h2>2. What we collect</h2>
        <h3>From businesses using Docket</h3>
        <ul>
          <li>Account details: name, business name, email, phone / WhatsApp number, city, and your login.</li>
          <li>Business data you add: product catalogue, costs, prices, suppliers, pricing rules, orders, payments you record and expenses.</li>
          <li>Your voice, only if you add it: a recording of 8 to 15 seconds goes to Sarvam AI, which keeps the voice so Docket can speak your replies. We keep its name and id, not the recording. When you remove it in Docket, we also ask Sarvam AI to delete it.</li>
          <li>What you say on a call with Docket, only if you use Talk to Docket: your voice goes to Sarvam AI, along with a summary of your shop and Docket&apos;s answers. These can include order details, amounts and what customers wrote, but not customers&apos; names or phone numbers, except any that customers wrote in an order. We don&apos;t keep the recording. We keep the last few questions and answers of a call, and delete them when the next call is started after two days.</li>
          <li>When you press &ldquo;What should I do first?&rdquo;: a list of what is waiting and the recent messages of the chats it needs go to an agent at Sarvam AI, without the names and phone numbers saved in Docket. We ask Sarvam AI to delete that session as soon as the answer is back.</li>
          <li>Connection details for WhatsApp and Instagram: account ids and access tokens issued by Meta. Tokens are stored on our servers only and never shown in the browser.</li>
        </ul>
        <h3>From people who message a business that uses Docket</h3>
        <ul>
          <li>Your name and profile name, WhatsApp number or Instagram-scoped id and username, as provided by Meta.</li>
          <li>The content of messages you send to that business (text, and notices that you sent a photo, voice note, document or location), message ids and delivery status.</li>
          <li>Order details you share: delivery address, PIN code, recipient name, personal messages, sizes, and payment references (such as a UPI reference number) you enter on a quote page.</li>
        </ul>
        <h3>From people who order on the website of a business that uses Docket</h3>
        <ul>
          <li>If the business has connected its website, that website sends us your order: your name, phone number or email, delivery address, what you ordered and its price, how much is paid, its status, and what you filled in, such as who a gift is for or a message on a card. We don&apos;t receive card, UPI or bank details.</li>
          <li>When the business changes the order in Docket, we send its new status and payment back to that website.</li>
          <li>To answer a question about your order, from the business or from you on WhatsApp, its details can be sent to Sarvam AI. These can include what you filled in and, when you are the one asking, the delivery address, so a name or phone number written there is included. Docket only answers someone on WhatsApp about a website order if they write from its phone number, or give its order number and, unless that number is too random to guess, its phone number or email.</li>
        </ul>
        <h3>From visitors to our own website</h3>
        <ul>
          <li>If you try the live demo: the messages, photos and voice notes you send in it. They are read by AI models through Sarvam AI and are not sent to WhatsApp. The demo closes after 24 hours, and its contents are deleted when we next clear old demos. Please don&apos;t enter real personal details.</li>
          <li>What you enter in our waitlist or sign-up forms: name, business name, email, WhatsApp number, city, business type and any message.</li>
          <li>If you choose <strong>Continue with Google</strong>: your name, email address, profile picture and Google account ID, shared by Google with your permission. We use them only to fill in the form and confirm your email is real. We don&apos;t get your password or access to your Gmail, contacts or files.</li>
          <li>A login cookie if you log in to Docket. We do not use advertising or third-party tracking cookies.</li>
          <li>Standard server logs (such as IP address and browser type), kept for security and to prevent abuse.</li>
        </ul>

        <h2>3. How we use it</h2>
        <ul>
          <li>To provide Docket: show conversations in the business&apos;s inbox, understand requests, prepare quotes, draft replies, send messages the business approves (or has set to send automatically), track orders and payments.</li>
          <li>To contact businesses who join the waitlist or sign up, about onboarding and their account.</li>
          <li>To keep Docket secure, prevent abuse and fix problems.</li>
          <li>To meet legal obligations.</li>
        </ul>
        <p>We do <strong>not</strong> sell personal data, use it for advertising, or use messages from a business&apos;s customers for any purpose other than providing Docket to that business.</p>

        <h2>4. Data from Meta (WhatsApp and Instagram)</h2>
        <p>
          When a business connects WhatsApp or Instagram, we receive messages and related data through Meta&apos;s official APIs. We use this data only to provide Docket&apos;s features to that business, in line with Meta&apos;s Platform Terms and Developer Policies. We do not transfer it to data brokers, use it to build profiles of people across businesses, or keep it after it is no longer needed for the service. WhatsApp and Instagram are trademarks of Meta Platforms, Inc.; Docket is not affiliated with or endorsed by Meta.
        </p>

        <p>Docket&apos;s use of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>

        <h2>5. Who we share it with</h2>
        <ul>
          <li><strong>Meta</strong>, to send and receive WhatsApp and Instagram messages on the business&apos;s behalf.</li>
          <li><strong>The business&apos;s own website</strong>, if it is connected to Docket: the status of the orders placed there and how much is paid.</li>
          <li><strong>Service providers</strong> that host and run Docket (cloud hosting and database providers), bound to protect the data and use it only for us.</li>
          <li><strong>AI providers</strong>, only if a business turns on AI features that need them, and only under terms that do not allow them to train on the data.</li>
          <li><strong>Authorities</strong>, when the law requires it.</li>
        </ul>
        <p>Your costs and margins are never shown to your customers. A customer&apos;s quote page shows only that customer&apos;s own quote and order.</p>

        <h2>6. How long we keep it</h2>
        <ul>
          <li>Business account and order data: while the account is active, and deleted within 30 days after the business closes its account, unless the law requires us to keep records longer (for example, tax records).</li>
          <li>Waitlist and sign-up details: until you ask us to delete them, or 24 months after our last contact.</li>
          <li>Server and webhook logs: up to 90 days.</li>
        </ul>

        <h2>7. Security</h2>
        <p>Data is sent over encrypted connections (HTTPS). Access tokens and passwords are kept on the server only. Webhooks from Meta are checked with signatures so others cannot fake messages. Access to production data is limited to people who need it to run Docket.</p>

        <h2>8. Your rights</h2>
        <p>Under the DPDP Act you can ask us to access, correct or erase your personal data, withdraw consent, and nominate someone to exercise these rights for you. To make a request, <Link href="/contact">contact us</Link>. For messages you sent or orders you placed with a business, we will pass your request to that business and help it respond. See also <Link href="/data-deletion">how to delete your data</Link>.</p>

        <h2>9. Children</h2>
        <p>Docket is a business tool and is not meant for anyone under 18. We do not knowingly collect children&apos;s data for our own purposes.</p>

        <h2>10. Grievance officer</h2>
        <p>
          {SITE.grievanceName ? <>{SITE.grievanceName}, </> : null}Grievance Officer, {SITE.legalName}
          <br /><Link href="/contact">Contact us by email</Link>
          <br />We aim to respond within 7 days, and resolve complaints within 30 days. If you are not satisfied, you may complain to the Data Protection Board of India.
        </p>

        <h2>11. Changes</h2>
        <p>We will update this page when our practices change and change the date at the top. For significant changes we will tell businesses using Docket by email or WhatsApp.</p>
      </Prose>
    </PageShell>
  );
}
