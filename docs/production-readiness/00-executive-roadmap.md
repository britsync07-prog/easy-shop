# Executive production roadmap

## Outcome

Release a multi-tenant social-commerce operating system where a new seller can sign up, create a store, publish products, take web and social orders, fulfill them with supported couriers, reconcile payment, communicate compliantly, and operate safely with observability and support.

## Delivery sequence

| Phase | Objective | Must be complete before moving on |
| --- | --- | --- |
| 0. Stabilize | Remove known release risk | dependency remediation, clean configuration model, reproducible local/staging environments |
| 1. Foundation | Make ownership and lifecycle rules explicit | tenancy enforcement, canonical states, audit trail, outbox/job framework |
| 2. Seller activation | Complete signup to launched store | onboarding, subdomain/domain routing, catalog import, publish checks |
| 3. Commerce core | Make checkout to order reliable | inventory reservation, order transitions, buyer notifications, support recovery |
| 4. Social selling | Convert messages/comments into orders safely | Meta policy controls, inbox ownership, lead/order drafting, consent |
| 5. Fulfillment and money | Deliver and reconcile real orders | courier adapters, shipment state machine, payment proof/settlement reconciliation |
| 6. Growth and intelligence | Enable compliant marketing, ads, analytics, and AI assistance | catalog/CAPI, campaign transport, analytics facts, approval and undo |
| 7. Operational hardening | Prove production behavior | load/security/accessibility/E2E evidence, monitoring, backup restore, incident drills |
| 8. Controlled launch | Release safely | pilot merchants, support runbook, go/no-go review, rollback readiness |

## Phase 0 — stabilize

Build tasks:

- Upgrade or pin remediated Next.js, Fastify ecosystem, and Zod versions. Produce a clean production dependency audit.
- Split configuration into required-core, enabled-provider, and provider-required-when-enabled. MongoDB is core; Meta, CAPI, Resend, Stripe, OpenAI, courier, and payment providers are conditional.
- Install and lock the Playwright browser in CI. Run the full suite against a disposable application environment.
- Provision a real staging MongoDB Atlas project or an approved production-like MongoDB deployment. Run the integration suite against it.
- Replace non-deterministic setup with documented environment templates, migrations/index checks, seed data, and one-command smoke tests.

Exit evidence:

- Production build, typecheck, lint, dependency audit, browser E2E, and staging database tests all pass in CI.
- A store works without Meta, OpenAI, Stripe, or courier credentials until the seller elects to use them.

## Phase 1 — platform foundation

Build tasks:

- Enforce tenant access at every service and route, never by caller-supplied shop ID alone.
- Introduce a durable outbox/job model for webhooks, notifications, imports, analytics aggregation, campaign delivery, and provider retries.
- Add immutable audit events for privileged and financial actions.
- Define legal state transitions in code for orders, stock reservations, shipments, payments, conversations, and consent.
- Centralize idempotency, request tracing, error codes, pagination, and cursor rules.

Exit evidence:

- Cross-shop authorization tests are green.
- Replay of the same webhook or client request cannot duplicate stock, money, messages, or shipments.

## Phase 2 — seller activation

Build tasks:

- Create an onboarding checklist that persists progress and can be resumed.
- Validate store name, subdomain/custom domain, locale, currency, business address, fulfillment rules, return policy, and COD configuration.
- Support first product creation and CSV import with preview, field mapping, row-level errors, rollback, and downloadable error file.
- Publish only after storefront, at least one available sellable variant, checkout policy, and contact information pass validation.
- Add preview-as-buyer and mobile preview.

Exit evidence:

- A first-time seller can create a store and place a test buyer order without staff intervention.

## Phase 3 — commerce core

Build tasks:

- Calculate prices, discounts, shipping, tax, COD/advance-payment eligibility, and totals server-side.
- Reserve inventory atomically at checkout/order confirmation. Release on cancellation/expiry; decrement only at the defined fulfillment milestone.
- Add order source, normalized customer identity, item snapshot, address snapshot, timeline, notes, and support-safe status actions.
- Provide buyer order confirmation, tracking, cancellation/return request paths, and clear recovery when payment or stock fails.

Exit evidence:

- Concurrent checkout cannot oversell inventory.
- All order transitions are authorized, auditable, and recoverable.

## Phase 4–6 — channel and operations build-out

Implement in this dependency order:

1. Social identity, inbox, and Meta policy enforcement.
2. Inbox-assisted order draft and review.
3. Courier booking, tracking webhooks, and fulfillment exception desk.
4. Advance payment proof/review and COD settlement reconciliation.
5. Consent-backed customer segments and marketing sends.
6. Catalog/feed, CAPI, advertising attribution, and delivery-based analytics.
7. AI draft/approval/undo workflow; never direct irreversible action.

## Phase 7–8 — launch control

Pilot with a limited merchant cohort only after every P0 release gate passes. Track success and error rates for onboarding, checkout, provider webhooks, courier booking, payment reconciliation, and support escalation. Expand only after two stable release cycles and a successful restore/rollback exercise.

