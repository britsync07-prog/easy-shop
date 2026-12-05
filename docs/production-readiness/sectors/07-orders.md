# 07 — Orders operations

## User outcome

Seller operations can find, validate, fulfill, cancel, return, and support every order from one reliable desk.

## Build requirements

- Present all sources with server pagination, search, filters, saved views, bulk safe actions, export, notes, and event timeline.
- Enforce the order state machine, role permissions, reason codes, and transition guardrails.
- Show stock/payment/shipment dependencies and prevent invalid next actions.
- Support cancellation, return request, refund handoff, address/contact correction, and support ownership.
- Provide printable packing slip/invoice/label only after valid fulfillment conditions.

## Acceptance

- Operators can process more than the latest fixed page of orders.
- Every bulk action reports per-order outcome and is retry-safe.

