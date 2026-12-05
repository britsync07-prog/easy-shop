# Sector delivery backlog

## Priority model

- P0: launch blocker or data/security/financial risk.
- P1: required for a credible pilot after P0 closure.
- P2: scalable growth or advanced operations after pilot proof.

## P0 work packages

| Sector | Deliverable |
| --- | --- |
| Platform/core | tenant authorization, provider-optional config, outbox/jobs, audit ledger |
| Onboarding | resumable sign-up-to-store launch flow |
| Storefront | server-authoritative checkout, test order, buyer tracking |
| Inventory | atomic reservation, ledger, working import/export |
| Orders | transition guards, timeline, search, bulk operational actions |
| Inbox/social | secure connection access, policy controls, inbox-to-order draft |
| Delivery | real courier adapter, booking UI, webhook tracking state machine |
| Payments | bounded amounts, proof review, COD settlement/reconciliation |
| Security/release | dependency fixes, real database tests, executable browser tests, monitoring |

## P1 work packages

| Sector | Deliverable |
| --- | --- |
| CRM/marketing | consent evidence, segments, send transport, suppression/unsubscribe |
| Ads/CAPI | catalog validation, CAPI dedupe, attribution diagnostics |
| Analytics | delivered/reconciled fact model and reconciliation-aware dashboards |
| AI studio/commands | approved action system, source traceability, undo/compensation |
| Teams/billing | entitlement enforcement, role matrix, subscription lifecycle |

## P2 work packages

- Additional courier/payment providers and self-service provider switching.
- Advanced segmentation, campaign experimentation, creative generation workflows.
- Forecasting, replenishment, profitability, cohort, and attribution models.
- Custom-domain automation, marketplace/channel expansion, and regionalization.

## Definition of done for every backlog item

- User story and acceptance criteria are implemented.
- Permission, tenant isolation, validation, lifecycle, failure recovery, and audit behavior are covered.
- Browser, API, and regression tests exist.
- Analytics/monitoring and support visibility are in place.
- Feature flag, migration, rollout, and rollback plan are documented.

