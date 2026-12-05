# Verified remediation register

| Priority | Finding | Required correction | Closure evidence |
| --- | --- | --- | --- |
| P0 | Production dependency audit reports a critical Next.js issue plus high backend dependency issues | Upgrade/pin remediated versions and rerun production audit | clean audit or accepted risk record |
| P0 | Browser E2E suite cannot execute because Chromium is absent | install browser in CI/workspace and fix all actual test failures | successful full E2E run |
| P0 | Real Atlas integration test is not configured | create controlled staging data environment | passing real-database integration output |
| P0 | Runtime configuration requires unrelated optional providers | capability-based provider configuration | core store works with optional providers absent |
| P0 | Delivery UI has no order-to-booking path; APIs are manual/draft only | courier adapter, booking command, label/tracking, state machine | E2E shipment created from eligible order |
| P0 | Payment routes accept free-form amounts/statuses | server ledger and guarded payment transitions | adversarial API tests pass |
| P0 | Meta connection listing lacks service-level access control | require verified actor/shop authorization on every connection route | cross-shop/anonymous tests pass |
| P0 | Inbox/comment path cannot create a verified order and does not fulfill promised private-comment behavior | order draft workflow and channel-specific policy-compliant automation | social-to-order E2E proof |
| P0 | Inventory analytics reads an unavailable field and can report zero availability | correct source/invariant and tests | reconciled stock display/API test |
| P1 | Bulk inventory import is disabled | preview/mapping/commit/error export flow | import E2E and rollback evidence |
| P1 | Marketing has no backend consent model or actual delivery transport | consent/suppression/send audit implementation | opt-in/out and send tests |
| P1 | Analytics applies date filters to order creation instead of relevant fulfillment/payment facts | fact/event model and reconciled metrics | finance/fulfillment report tests |
| P1 | Navigation still describes implemented surfaces as future/not connected | align labels with tested capability | product walkthrough sign-off |
| P1 | Billing measures usage but does not enforce entitlements | webhook-backed entitlement middleware | plan-limit/upgrade tests |
| P1 | AI command is regex response, not governed execution | proposal/approval/undo operation layer | approval and compensation E2E |

Each row stays open until the stated evidence is attached to the delivery ticket and validated in staging.

