# Target architecture

## Design principles

- One authoritative backend owns business rules. The browser never decides payment, stock, permission, or lifecycle state.
- Every mutable record belongs to a shop and is accessed through a verified membership/role context.
- Provider calls happen asynchronously where possible and are safe to retry.
- Current-state tables serve the product; append-only events provide auditability, recovery, and analytics facts.

## Logical components

~~~text
Seller / Buyer browser
        |
Next.js application and storefront routes
        |
Fastify API — auth, authorization, validation, domain commands
        |
  +-----+------------+-----------------------+
  | MongoDB          | Job/outbox workers    | Object storage
  | current state    | provider retries      | proofs/assets/exports
  +-----+------------+-----------------------+
        |                 |
 Meta / courier / payment / email / CAPI / AI providers
~~~

## Required boundaries

| Boundary | Rule |
| --- | --- |
| Web client to API | Session identity and CSRF/origin protections; no trusted shop/user IDs from body or query |
| API to domain services | Command validates actor, shop, current state, and idempotency before write |
| Domain service to provider | Write local intent/outbox transactionally, then worker invokes provider |
| Provider to webhook | Verify signature, normalize payload, deduplicate, persist raw event securely, process asynchronously |
| Analytics | Read immutable facts or maintained aggregates, not guessed fields from current documents |

## Core modules and ownership

| Module | Owns | Cannot directly own |
| --- | --- | --- |
| Identity and team | user, session, membership, role, audit actor | order or payment business decisions |
| Shop/onboarding | shop profile, domains, setup checklist, policies | provider credentials outside encrypted connection records |
| Catalog/inventory | product, variant, price, stock ledger, reservation | shipment/provider callback state |
| Storefront/cart | public catalog render, cart, checkout intent | final inventory and amount calculation |
| Orders | order, item/customer/address snapshots, timeline, returns | courier-specific transport logic |
| Inbox/CRM | conversation, contact identity, assignment, consent | payment settlement decision |
| Delivery | shipment, parcel, label, tracking events, exceptions | direct arbitrary order status mutation |
| Payments | payment intent, proof, review, COD settlement, reconciliation | free-form ledger/status override |
| Marketing/ads | approved consent segment, campaign, attribution event | unauthorized customer messaging |
| AI | proposal, source references, approval, result/undo record | autonomous irreversible mutations |

## Minimum data infrastructure

- MongoDB replica set or Atlas deployment with backup and point-in-time recovery configured.
- Object storage for payment proofs, labels, exports, and media; signed upload/download URLs; malware and content checks where appropriate.
- Durable queue or database-backed job runner with retry, exponential backoff, dead-letter, and operator replay.
- Redis or equivalent only if needed for rate limit, cache, locks, and transient queues; business truth remains durable.
- Secret manager for encryption keys and provider credentials. Encrypt provider tokens at rest and rotate them.

## Multi-tenancy contract

Every tenant-scoped record has shopId, creation/update timestamps, and an actor/audit reference. Every read, write, export, background job, webhook mapping, and object-storage key is scoped by the resolved shop context. Service functions accept an explicit trusted actor context; they do not accept arbitrary shop IDs from the client as authorization.

