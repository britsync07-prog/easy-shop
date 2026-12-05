# Billing API

Purpose: Present subscription state and create Stripe Checkout or customer-portal sessions.

Auth: Shop owner for `/api/v1/billing/:shopId` requests. Stripe signs the unauthenticated `/api/billing/webhook` request with the configured webhook secret.

Request: `GET /api/v1/billing/:shopId`; `POST /:shopId/checkout` with plan; `POST /:shopId/portal`; `POST /api/billing/webhook` with raw Stripe payload and `stripe-signature`.

Response: Subscription, invoices and a short-lived Stripe redirect URL. The webhook returns `{ received: true }` after signature verification and idempotent processing.

Side effects: Checkout/portal sessions are created at Stripe. Verified webhooks update local subscriptions and invoices and are idempotent by Stripe event ID.

Audit/timeline: Billing session creation and processed billing events write audit entries without storing card data or Stripe secrets.

Cache: no-store.

Errors: 400 malformed plan/payload; 401 authentication; 403 non-owner/origin; 404 shop; 409 missing subscription; 502 Stripe failure; 503 database unavailable.
