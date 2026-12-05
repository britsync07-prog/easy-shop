# 08 — Courier and delivery

## User outcome

Seller books eligible orders with a real courier, prints labels, sees tracking, and resolves delivery exceptions.

## Build requirements

- Implement provider adapters for quote, booking, cancellation, label, pickup, tracking, and signed webhook handling.
- Let seller select service/parcel/COD/pickup options from an eligible order. Validate address, phone, weight, amount, and service constraints before booking.
- Create a shipment draft and idempotent booking request; show queued, booked, failed, and retryable state.
- Normalize provider scans into the shipment state machine and derive allowed order fulfillment transitions.
- Build an exception desk for booking failure, stale tracking, failed delivery, return, address issue, and COD discrepancy.
- Reconcile provider shipment list and labels against local records.

## Acceptance

- A seller can book a shipment from an order; no manual API call is required.
- Duplicate retries do not create duplicate provider consignments.
- Tracking webhooks update visible timelines and cannot arbitrarily set state.

