import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/public/legal-page-shell";

export const metadata: Metadata = {
  title: { absolute: "Data Deletion · Easy Shop" },
  description:
    "Instructions for requesting deletion of your Easy Shop account and Facebook or Instagram data connected through Meta.",
};

export default function DataDeletionPage() {
  return (
    <LegalPageShell
      title="Data Deletion Instructions"
      subtitle="How to request deletion of your Easy Shop account data and data received through Facebook or Instagram."
      lastUpdated="December 6, 2026"
      activePath="/data-deletion"
    >
      <section>
        <h2>1. Deleting Facebook or Meta-connected data</h2>
        <p>
          Easy Shop supports Meta&apos;s automated data-deletion callback and
          manual deletion requests. To remove Easy Shop from your Facebook
          account and trigger deletion:
        </p>
        <ul>
          <li>
            Open Facebook <strong>Settings &amp; Privacy &gt; Settings</strong>.
          </li>
          <li>
            Open <strong>Apps and Websites</strong> or{" "}
            <strong>Business Integrations</strong>.
          </li>
          <li>
            Find <strong>Easy Shop</strong> and select <strong>Remove</strong>.
          </li>
          <li>
            Meta sends a signed request to <code>/api/meta/data-deletion</code>.
            Easy Shop returns a confirmation code and status-check URL.
          </li>
        </ul>
      </section>
      <section>
        <h2>2. Requesting full account and shop data deletion</h2>
        <p>
          To request deletion of an Easy Shop account, storefront records,
          customer records, or conversation data, email{" "}
          <a href="mailto:support@nobleshop.uk?subject=Easy%20Shop%20Data%20Deletion%20Request">
            support@nobleshop.uk
          </a>{" "}
          with:
        </p>
        <ul>
          <li>The email address associated with your Easy Shop account.</li>
          <li>Your shop name or storefront subdomain, if applicable.</li>
          <li>
            Any Facebook or Instagram Page ID, or Meta deletion confirmation
            code, if applicable.
          </li>
        </ul>
      </section>
      <section>
        <h2>3. What happens after a request</h2>
        <p>
          After we verify your identity and ownership of the account or request,
          we remove the associated account, shop, and Meta-connected integration
          data from active storage, except where retention is required by law.
          Read our <Link href="/privacy">Privacy Policy</Link> or contact{" "}
          <a href="mailto:support@nobleshop.uk">support@nobleshop.uk</a> with
          questions.
        </p>
      </section>
    </LegalPageShell>
  );
}
