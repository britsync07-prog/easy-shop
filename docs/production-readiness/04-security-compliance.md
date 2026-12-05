# Security, privacy, and compliance requirements

## Identity and authorization

- Authenticate every non-public API route. Authorize every tenant resource against a verified membership and role.
- Use centralized role permissions. Do not rely on hiding buttons as authorization.
- Protect session cookies with Secure, HttpOnly, SameSite policy appropriate to the deployment, short session renewal, session revocation, and forced logout after high-risk account changes.
- Enforce CSRF/origin checks for cookie-authenticated mutation requests. Apply rate limits to login, registration, verification, password reset, checkout, imports, and webhooks.
- Require step-up verification for owner transfer, payout changes, provider reconnection, role escalation, bulk export, token reveal, and billing changes.

## Data protection

- Encrypt provider tokens and sensitive connection metadata at rest using keys held outside the database. Rotate keys and support revocation.
- Minimize and classify personal data: contact data, address, message content, payment proof, delivery status, and employee audit information.
- Redact credentials, cookies, access tokens, payment identifiers, and message body where not needed from logs.
- Restrict payment proof and export downloads by shop, role, purpose, expiration, and audit event.
- Define retention, deletion, export, legal-hold, and recovery processes per data class.

## Commerce and financial controls

- The server calculates price, totals, remaining balance, eligibility, coupon use, and stock availability.
- Financial mutation endpoints use idempotency keys and a legal transition matrix.
- Every manual adjustment, payment review, refund, settlement match, stock correction, and order override records actor, timestamp, reason, before/after values, and source evidence.
- Segregate duties where possible: a requester cannot approve their own payment proof or high-value refund.

## Social, marketing, and AI controls

- Enforce Meta messaging and comment rules at send time, including policy-window checks, channel-specific capabilities, consent/opt-out, rate limits, and connection ownership.
- Persist inbound timestamp and communication purpose; block or route to human when a message cannot legally be sent.
- Marketing sends require verified consent, purpose/channel, suppression checks, unsubscribe handling, and a delivery/audit record.
- AI produces proposals by default. Sending, changing data, booking couriers, issuing refunds, publishing campaigns, and other irreversible actions require a human approval step and an undo/compensation model.

## Security verification gates

- Dependency vulnerabilities at critical/high severity are remediated or have written, time-bounded accepted risk with compensating controls.
- Threat model covers public storefront, seller admin, social webhooks, provider OAuth/token storage, uploads, import/export, and support/admin access.
- Automated tests prove isolation between two shops for every sensitive module.
- Run SAST, secret scanning, dependency scanning, DAST against staging, and an authenticated authorization test suite before launch.

