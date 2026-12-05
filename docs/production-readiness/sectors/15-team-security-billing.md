# 15 — Teams, security, and billing

## User outcome

Store owners can delegate safely, protect their account, understand plan limits, and pay for a reliable service.

## Build requirements

- Implement organization/member invitations, verified acceptance, roles/permissions, suspension/removal, ownership transfer, and audit log.
- Add account security controls: strong password/passkey roadmap, session list/revocation, MFA for privileged actions, login alerts, provider-token protection.
- Model subscription, invoice, trial, grace, cancellation, payment failure, tax, usage measurement, and entitlement enforcement from verified billing webhooks.
- Gate features/limits at API and job layers, not only in navigation.
- Give owners transparent usage, plan impact, upgrade/downgrade behavior, and support/export/deletion controls.

## Acceptance

- A limited plan cannot bypass quotas through direct API or background jobs.
- Every privileged change is attributable and visible to the owner.

