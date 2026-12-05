# 03 — Inventory

## User outcome

Seller stock is trustworthy across web, social, and fulfillment orders.

## Build requirements

- Maintain products, variants, SKU/barcode, costs, price, media, supplier/location where applicable, and sellability status.
- Implement an append-only stock ledger with receipts, adjustments, reservations, commits, releases, returns, and reasons.
- Enforce atomic reservation and negative-stock/backorder policy.
- Build CSV import/export with mapping, preview, validation, duplicate strategy, partial-error file, commit receipt, and rollback boundary.
- Show on-hand, reserved, available, incoming, low-stock threshold, and last movement from consistent data.

## Acceptance

- Available stock equals on-hand minus reservations under concurrent checkout.
- Every stock change is explainable from ledger records and actor/source history.

