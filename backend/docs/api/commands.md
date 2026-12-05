# Command Center API

Purpose: Answer scoped business questions using shop data and safely refuse risky action requests.

Auth: Authenticated shop member with central role authorization.

Request: Prefix `/api/v1/commands`. `GET /:shopId` returns command audit/history. `POST /:shopId` accepts `{ text, context? }`.

Response: Returns a classified intent, answer, source summaries and risk/refusal state. It does not execute an operational action.

Side effects: Stores an auditable command record; no stock, order, payment, or courier state is changed.

Audit/timeline: Every command request writes the actor, classification and result to the shop audit log.

Cache: no-store.

Errors: 400 invalid/empty command; 401 authentication; 403 role/origin; 404 shop; 503 database unavailable.
