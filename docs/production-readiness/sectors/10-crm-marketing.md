# 10 — CRM and marketing

## User outcome

Seller can build customer relationships and campaigns without messaging people who did not consent or opted out.

## Build requirements

- Unify customer identity with source provenance, orders, conversations, tags, lifecycle, consent, and suppression.
- Record consent purpose, channel, source, timestamp, policy version, and evidence. Support opt-out, suppression, deletion/export requests.
- Build deterministic segments from documented fields and show estimated audience plus exclusion reasons.
- Implement campaign composer, review/approval, template/render preview, send scheduling, provider transport, delivery/bounce events, and audit trail.
- Support coupons/offers with eligibility, usage limits, expiration, and attribution.

## Acceptance

- Every outbound marketing send checks consent and suppression at send time.
- Campaign metrics distinguish attempted, accepted, delivered, failed, and unsubscribed.

