# Delivery API

Purpose: Maintain courier accounts, local booking records, and shipment status events.

Auth: Authenticated shop member with central role authorization; mutations require the configured Origin.

Request: Prefix `/api/v1/delivery`. `GET|POST /:shopId/accounts`; `POST /:shopId/accounts/:provider/webhook-secret`; `GET|POST /:shopId/shipments`; `POST /:shopId/shipments/:shipmentId/events`. A booking may include a seller-provided `trackingId` for manual courier reconciliation. Mutating creates require a UUID request ID for idempotency. Account creation and secret rotation return a courier webhook secret exactly once.

Response: Courier accounts and shipments include booking status, tracking ID when supplied, and immutable status-event history.

Side effects: A manual courier account creates a local bookable shipment. API-mode records remain explicit `booking_draft` records until a provider adapter completes booking; no fake remote tracking ID is produced. A courier integration bridge may POST its normalized event payload to `/api/delivery/webhooks/:provider` with `x-easy-shop-shop-id` and `x-easy-shop-webhook-secret`; the secret is SHA-256-hashed at rest. The accepted body is `{ trackingId, status, eventId?, occurredAt?, location?, reason? }`. Duplicate event IDs are idempotent. Compatible `out_for_delivery`, `delivered`, and `returned` events synchronize the local order and stock in the same transaction.

Audit/timeline: Shipment creation writes a shop audit entry; shipment events remain in the shipment timeline.

Cache: no-store.

Errors: 400 incomplete buyer/address/input; 401 authentication; 403 role/origin; 404 shop/order/shipment; 409 invalid order state or disconnected courier; 503 database unavailable.
