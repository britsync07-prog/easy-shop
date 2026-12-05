# Test, quality, and release plan

## Required environments

| Environment | Purpose | Data |
| --- | --- | --- |
| Local | developer fast feedback | isolated fixtures and local provider fakes |
| CI ephemeral | lint/type/build/unit/integration/E2E | seeded disposable database and mocked providers |
| Staging | real integration verification | non-production Atlas, sandbox providers, synthetic merchants |
| Pilot production | limited real-merchant validation | minimal real data and strict monitoring |

## Test layers

1. Unit: lifecycle guards, total calculations, eligibility, permission checks, adapter normalization.
2. API integration: authenticated tenant isolation, validation, idempotency, database indexes/transactions, webhook replay.
3. Contract: provider payload fixtures and backwards-compatible adapter behavior.
4. Browser E2E: real seller and buyer flows in Chromium and mobile viewport.
5. Security: authorization matrix, CSRF/origin, rate limits, secrets, upload validation, dependency/SAST/DAST.
6. Non-functional: load, recovery, backup restore, accessibility, localization, and observability checks.

## Mandatory E2E journeys

- Signup, verification, shop creation, first product, preview, publish, and public purchase.
- Cart double-submit and concurrent inventory purchase protection.
- Seller confirms order, books courier, receives tracking event, handles delivery failure/return.
- Advance proof upload/review and COD settlement discrepancy.
- Meta webhook to inbox, human/AI reply decision, order draft, and confirmed order.
- Consent capture, opt-out, campaign send suppression, catalog/CAPI event path.
- Team invite/role change, cross-shop denial, billing entitlement change, audit-log visibility.

## Release gates

| Gate | Required evidence |
| --- | --- |
| Code health | lint, typecheck, production build and migration/index verification pass |
| Dependency health | no unaccepted critical/high production vulnerabilities |
| Data safety | backup restore drill and schema/index rollback method tested |
| Core commerce | automated browser proof of seller activation and buyer checkout |
| External providers | sandbox contract tests plus signed webhook replay tests |
| Security | tenant-isolation suite, threat model, security scan, secrets scan pass |
| UX | accessibility pass and mobile usability review for all primary journeys |
| Operations | dashboards, alerts, runbooks, on-call owner, rollback decision documented |

## Rollback

Every release declares compatible database changes, feature flags, provider-side change plan, owner, and rollback trigger. Rollback must preserve financial, inventory, and webhook events; do not delete or silently rewrite them.

