import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/public/legal-page-shell";

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy · Easy Shop" },
  description:
    "How Easy Shop collects, stores, and processes merchant, customer, storefront, AI-assisted messaging, and Meta-connected data.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle="How Easy Shop collects, uses, stores, and protects information across our multi-merchant social commerce platform."
      lastUpdated="December 6, 2026"
      activePath="/privacy"
    >
      <section>
        <h2>1. Who operates Easy Shop</h2>
        <p>
          Easy Shop is a multi-merchant e-commerce and social-commerce platform.
          For privacy questions, data-access requests, or deletion enquiries,
          contact us at{" "}
          <a href="mailto:support@nobleshop.uk">support@nobleshop.uk</a>.
        </p>
      </section>
      <section>
        <h2>2. Account registration and login</h2>
        <p>
          When a merchant registers or signs in, we process information required
          to authenticate and secure access to the seller workspace:
        </p>
        <ul>
          <li>Account name, email address, and hashed password credentials.</li>
          <li>Authenticated session tokens stored in HttpOnly cookies.</li>
          <li>
            Ownership links between a user account and merchant shop profile.
          </li>
        </ul>
      </section>
      <section>
        <h2>3. Seller and customer information</h2>
        <p>
          Easy Shop processes information submitted by merchants and customers
          interacting with merchant storefronts.
        </p>
        <ul>
          <li>
            <strong>Seller information:</strong> shop name, storefront
            subdomain, onboarding configuration, and support contact details.
          </li>
          <li>
            <strong>Customer information:</strong> customer names, contact
            details, order details, and conversation messages from connected
            storefronts or messaging channels.
          </li>
        </ul>
      </section>
      <section>
        <h2>4. Shop, product, and order management</h2>
        <p>
          Merchants use Easy Shop to manage product catalogues, inventory,
          pricing, stock availability, customer records, and orders. This
          operational data is stored per shop to support storefront publishing
          and order fulfilment.
        </p>
      </section>
      <section>
        <h2>5. Data storage</h2>
        <p>
          Platform data, including merchant accounts, shop settings, product
          catalogues, inventory records, customer records, orders, and message
          threads, is stored in MongoDB through our server-side backend.
          Database credentials and connection strings are not exposed to
          browsers.
        </p>
      </section>
      <section>
        <h2>6. AI-assisted customer messages</h2>
        <p>
          When a merchant requests an AI reply suggestion, relevant conversation
          context and grounded product or inventory details may be sent to our
          configured AI provider, including OpenAI when enabled, to generate a
          draft. Drafts require merchant review and approval before they are
          sent to a customer.
        </p>
      </section>
      <section>
        <h2>7. Facebook and Instagram data</h2>
        <p>
          When a merchant connects a Facebook Page or Instagram account through
          Meta OAuth, Easy Shop receives only the authorization and webhook data
          permitted by the merchant and Meta Platform APIs.
        </p>
        <ul>
          <li>
            OAuth authorization codes and callback state used to establish a
            Page integration.
          </li>
          <li>
            Webhook event notifications verified with{" "}
            <code>X-Hub-Signature-256</code> HMAC SHA-256 signatures.
          </li>
          <li>
            We do not sell Meta platform data, use it for unauthorized
            advertising profiling, or share it with unrelated third parties.
          </li>
        </ul>
      </section>
      <section>
        <h2>8. Security and retention</h2>
        <p>
          We use HTTPS in transit, HttpOnly session cookies for workspace
          access, ownership checks on shop APIs, and cryptographic verification
          for Meta webhooks and signed requests. We retain data only as long as
          needed to provide the service, meet legal obligations, or process a
          valid deletion request.
        </p>
      </section>
      <section>
        <h2>9. Your rights and data deletion</h2>
        <p>
          You may request access to, correction of, or deletion of your personal
          or Facebook-connected data. Read the{" "}
          <Link href="/data-deletion">Data Deletion instructions</Link> or email{" "}
          <a href="mailto:support@nobleshop.uk">support@nobleshop.uk</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
