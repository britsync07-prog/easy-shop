import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/public/legal-page-shell";

export const metadata: Metadata = {
  title: { absolute: "Terms of Service · Easy Shop" },
  description:
    "Terms of Service governing merchant and customer use of the Easy Shop multi-merchant social commerce platform.",
};

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="Terms governing access to and use of the Easy Shop multi-merchant e-commerce SaaS platform."
      lastUpdated="December 6, 2026"
      activePath="/terms"
    >
      <section>
        <h2>1. Acceptance of terms</h2>
        <p>
          By accessing or using Easy Shop, you agree to these Terms of Service
          and our <Link href="/privacy">Privacy Policy</Link>. If you do not
          agree, do not use the platform.
        </p>
      </section>
      <section>
        <h2>2. Platform description</h2>
        <p>
          Easy Shop enables registered merchants to create storefronts, manage
          product catalogues and inventory, track customer records and orders,
          draft AI-assisted customer replies, and optionally connect supported
          Meta channels.
        </p>
      </section>
      <section>
        <h2>3. Merchant accounts and responsibilities</h2>
        <ul>
          <li>
            Provide accurate registration information and maintain the security
            of your login credentials.
          </li>
          <li>
            You are responsible for products, pricing, inventory accuracy,
            storefront content, customer communications, and order fulfilment
            under your shop.
          </li>
          <li>
            Comply with applicable laws, consumer-protection regulations, and
            third-party platform policies, including Meta Platform Terms when
            connecting Facebook or Instagram Pages.
          </li>
        </ul>
      </section>
      <section>
        <h2>4. AI-assisted features</h2>
        <p>
          Easy Shop provides AI-assisted reply drafting. Merchants are
          responsible for reviewing, editing, and approving generated drafts
          before sending them to customers. We do not guarantee the accuracy or
          completeness of AI-generated suggestions.
        </p>
      </section>
      <section>
        <h2>5. Acceptable use</h2>
        <p>You agree not to use Easy Shop to:</p>
        <ul>
          <li>
            Sell illegal, counterfeit, or prohibited goods, or engage in
            fraudulent or deceptive practices.
          </li>
          <li>
            Attempt unauthorized access to other merchants&apos; workspaces,
            APIs, or infrastructure.
          </li>
          <li>
            Send unsolicited spam or violate Meta messaging and data-use rules.
          </li>
        </ul>
      </section>
      <section>
        <h2>6. Third-party integrations</h2>
        <p>
          Optional integrations with Meta and AI services rely on third-party
          APIs. Their availability is subject to the relevant third-party terms
          and platform rules.
        </p>
      </section>
      <section>
        <h2>7. Termination and data deletion</h2>
        <p>
          We may suspend or terminate accounts that violate these Terms or
          create security or legal risks. You may stop using Easy Shop at any
          time and request deletion of your account or Meta-connected data
          through our <Link href="/data-deletion">Data Deletion page</Link>.
        </p>
      </section>
      <section>
        <h2>8. Disclaimer and limitation of liability</h2>
        <p>
          Easy Shop is provided on an “as is” and “as available” basis. To the
          fullest extent permitted by law, Easy Shop and its operator disclaim
          implied warranties and are not liable for indirect, incidental, or
          consequential damages arising from platform use.
        </p>
      </section>
      <section>
        <h2>9. Contact</h2>
        <p>
          For questions about these Terms, contact{" "}
          <a href="mailto:support@nobleshop.uk">support@nobleshop.uk</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
