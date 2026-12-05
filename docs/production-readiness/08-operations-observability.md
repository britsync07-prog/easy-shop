# Operations and observability

## Telemetry baseline

All requests, jobs, and provider callbacks carry a correlation ID. Events include shop ID, actor category, command/event name, status, duration, retry count, provider name, and sanitized error code.

Never put secrets, raw passwords, access tokens, complete payment proofs, or unnecessary message contents into logs.

## Business and technical dashboards

| Dashboard | Key signals |
| --- | --- |
| Activation | signup completion, product published, test order, time to launch |
| Commerce | checkout attempts/success, payment failure, oversell prevention, order transition errors |
| Fulfillment | booking success, tracking freshness, delivery failure/return, COD outstanding |
| Social | webhook validity, policy blocks, reply success, AI handoff, lead-to-order conversion |
| Integrations | connected/expired/retry/dead-letter by provider and shop |
| Platform | availability, p95/p99 latency, error rate, queue age, database health, backup result |

## Alerts and ownership

- Page an on-call owner for sustained API outage, database unavailability, checkout failure spike, webhook signature failure spike, queue backlog, data backup failure, or security anomaly.
- Create an operator task for per-shop provider disconnect, courier booking failure, payment discrepancy, campaign failure, and dead-letter item.
- Every alert links to a runbook and includes correlation/shop/provider context.

## Resilience

- Configure tested backups, point-in-time recovery where available, and periodic restore drills.
- Apply timeouts, circuit breakers, queue limits, and backpressure to every external provider.
- Gracefully degrade optional features: a Meta or AI outage must not take down storefront checkout.
- Use feature flags for unfinished or high-risk capability. Disabled features are hidden or clearly labeled, never presented as active.

## Support operations

Support needs tenant-scoped impersonation with explicit approval/audit, order/shipment/payment event timelines, provider correlation IDs, and read-only defaults. Document escalation for data loss, security event, payment discrepancy, courier disruption, and policy enforcement complaint.

