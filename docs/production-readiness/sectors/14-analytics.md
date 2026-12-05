# 14 — Analytics

## User outcome

Seller makes decisions from metrics that reconcile to orders, shipments, payments, and marketing facts.

## Build requirements

- Build fact tables/events for order placement, confirmation, fulfillment, delivery, return, payment, settlement, inventory movement, conversation, campaign, and spend.
- Define metric ownership, timezone, currency conversion, filters, attribution, freshness, and exclusion rules.
- Calculate delivery and revenue using relevant event timestamps, not only order creation dates.
- Add drill-down from dashboard number to underlying records, reconciliation status, and data-quality warning.
- Support exports with access control, pagination, rate limits, and generated-at timestamp.

## Acceptance

- Available inventory, delivered revenue, COD remittance, and return rate reconcile to source records.
- Every dashboard exposes data freshness and a link to detail records.

