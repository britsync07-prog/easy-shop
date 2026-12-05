# Team API

Purpose: Manage fixed staff roles, invitations, status and last-active visibility.

Auth: Authenticated shop owner or admin only; mutation requests require the configured Origin.

Request: Prefix `/api/v1/team`. `GET /:shopId`; `POST /:shopId/invitations` with email and role; `PATCH /:shopId/:staffId` with role and/or active status.

Response: Members include name, email, fixed role, status and server-derived `lastActiveAt`; invitations expose no invite token. Invitation creation returns 201.

Side effects: Invites expire in seven days and are delivered through the configured transactional-email provider. Existing matching members are safely reactivated/updated. The owner cannot be removed through this API.

Audit/timeline: Invitations, acceptance, role and status changes write immutable shop audit entries.

Cache: no-store.

Errors: 400 validation/invite failure; 401 authentication; 403 non-admin/origin; 404 shop/staff; 409 owner-change conflict; 503 database or email failure.
