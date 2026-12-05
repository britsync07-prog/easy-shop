# Payments API

Purpose: Record manual COD, advance, payment, refund and courier-settlement reconciliation data.

Auth: Authenticated shop member with central role authorization; mutations require the configured Origin.

Request: Prefix `/api/v1/payments`. `GET /:shopId`; `POST /:shopId` payment record; `PATCH /:shopId/:paymentId` verifies/refunds/disputes; `POST /:shopId/settlements`. Creates require UUID request IDs.

Response: Payment summary, records and COD-settlement entries. Manual records are labelled `marked_paid` until verified; no bank confirmation is implied.

Side effects: Persists money-state records and matches settlement tracking IDs to local shipments. It never moves money or invokes a payment gateway.

Audit/timeline: Every create or status change writes an immutable shop audit event.

Cache: no-store.

Errors: 400 validation; 401 authentication; 403 role/origin; 404 shop/order/payment; 409 idempotency conflict; 503 database unavailable.
