# 00 — Platform core

## User outcome

Every seller operates an isolated, reliable workspace while buyers use an independent public storefront.

## Build requirements

- Resolve shop context from verified domain/session/connection mapping, never a client-trusted shop ID.
- Create a shared command framework for validation, authorization, idempotency, audit records, errors, pagination, and request tracing.
- Add durable outbox/job processing for all side effects.
- Model feature entitlements and integration enablement independently from UI visibility.
- Maintain domain events for orders, stock, payments, shipments, conversations, and consent.

## Acceptance

- Two tenants cannot read, mutate, export, receive webhooks for, or access objects belonging to each other.
- Replaying a command or webhook does not duplicate external side effects.
- Optional provider failure does not prevent the storefront or core order desk from operating.

