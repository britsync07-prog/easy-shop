# Security API

Purpose: Provide a read-only, shop-scoped view of recent audit activity.

Auth: Authenticated shop member with central role authorization.

Request: Prefix `/api/v1/security`. `GET /:shopId/audit` accepts bounded pagination/filter query values.

Response: Returns immutable recent audit events with actor, action, target and timestamp; secrets and session tokens are omitted.

Side effects: Read-only.

Audit/timeline: The returned records are written by other module mutations; viewing them does not create a new audit event.

Cache: no-store.

Errors: 400 invalid query; 401 authentication; 403 role; 404 shop; 503 database unavailable.
