# 02 — Storefront and buyer checkout

## User outcome

A buyer can confidently discover products, place an order, and track it on mobile.

## Build requirements

- Render active theme/catalog/variants with accessible product details, pricing, stock availability, policy, and contact information.
- Validate cart server-side; calculate stock, discounts, shipping, tax, COD/advance options, and totals in a checkout quote.
- Use idempotency at order creation. Create immutable order snapshots and inventory reservations atomically.
- Provide buyer confirmation, tracking, cancellation/return request, and clear support route.
- Add custom-domain/subdomain routing, HTTPS, canonical URLs, SEO basics, performance budgets, and mobile checks.

## Acceptance

- Double click, network retry, and concurrent checkout do not create duplicate orders or oversell.
- Every post-checkout screen clearly tells the buyer what happened and the next action.

