# Integration contracts

## Universal provider adapter

Each integration implements the same operational contract:

| Concern | Requirement |
| --- | --- |
| Connection | Explicit merchant enablement, encrypted credentials, scope/status validation, health display |
| Command | Local intent plus idempotency key created before provider call |
| Webhook | Signature verification, raw-event retention, provider event ID deduplication |
| Retry | Bounded exponential backoff, classified retryability, dead-letter queue |
| Reconciliation | Scheduled comparison with provider records and operator exception task |
| Observability | Correlation ID, shop ID, provider ID, status, latency, sanitized error |
| Disable | Stop new sends/bookings safely; retain history and show effect to seller |

## Meta: Facebook and Instagram

- Map every page/account/webhook to an encrypted, verified tenant connection.
- Verify signatures before parsing. Deduplicate events. Store message/comment external IDs and timestamps.
- Enforce messaging-window, reply policy, opt-out, channel capability, and rate-limit checks in the send worker.
- Separate public comment reply, private reply, and DM capabilities. Do not represent a public reply as a private lead message.
- Offer connection health, scope expiry, reauthorization, and webhook error recovery in the seller UI.

## Courier adapters

Adapter commands: quote, create shipment, cancel where supported, label, pickup request, tracking lookup, and webhook event normalization.

Required shipment fields: seller, pickup address/contact, buyer address/contact, parcels/weight, COD amount/currency, declared value, service level, order reference, and idempotency key.

The delivery UI must invoke booking from an eligible order. A manual event endpoint is only an operator simulation tool in non-production, not a production fulfillment path.

## Payment and COD

- Advance-payment adapters create an intent with amount/currency/order reference and consume verified callbacks.
- Manual proof flow uses signed upload, fraud/status review queue, proof metadata, reviewer decision, and immutable ledger event.
- COD settlement adapter imports remittance statements, matches order/shipment/reference/amount, and produces reconciliation or discrepancy cases.
- Never mark a payment paid from a free-form client status update.

## Email, CAPI, catalog, AI, billing

- Email: transactional templates, domain verification, bounce/complaint handling, suppression, delivery event webhooks.
- CAPI: send only consent-eligible, normalized, deduplicated server events; retain event ID and match-quality diagnostics.
- Catalog/feed: publish only valid in-stock products; record feed version and provider rejection detail.
- AI: source document IDs, prompt/policy version, model, input/output classification, approval decision, and tool execution audit.
- Billing: webhook signature verification, entitlement projection, invoice and subscription history, grace/cancellation behavior, and replay-safe events.

