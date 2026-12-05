# 09 — Payments and COD

## User outcome

Seller can collect advance payment, review proof, and reconcile courier COD remittance without uncontrolled status changes.

## Build requirements

- Create server-calculated payment intents linked to order, amount, currency, expiry, and allowed method.
- Support verified provider callback and secure manual-proof upload/review paths.
- Require reviewer role, decision reason, evidence, and timeline events for approval/rejection/refund.
- Import COD remittance statements and match by order/shipment/reference/amount/date. Create discrepancy work items for unmatched or partial funds.
- Enforce remaining-balance limits, idempotency, refund/adjustment authorization, and financial export reconciliation.

## Acceptance

- Client cannot mark an arbitrary amount as paid or set a free-form payment status.
- Delivery status and remittance status are visibly distinct.

