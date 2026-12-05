# Ads API

Purpose: Store shop-scoped Meta Pixel/CAPI setup, expose tracking health, and send an explicit CAPI test event.

Auth: Authenticated shop member. Only roles permitted by the central shop-role policy may mutate tracking. Mutations require the configured Origin.

Request: Prefix `/api/v1/ads`. `GET /:shopId`; `PATCH /:shopId` with pixel/catalog tracking settings; `POST /:shopId/test-event` with optional Meta test-event code.

Response: Tracking configuration and health, including `lastTestAt`. A successful test returns Meta's event response without exposing the access token.

Side effects: Saves shop tracking settings; sends a PageView test event only when the shop has valid Pixel/CAPI configuration.

Audit/timeline: Tracking changes and test results write shop audit events.

Cache: no-store.

Errors: 400 validation or missing tracking values; 401 authentication; 403 role/origin; 404 shop; 502 Meta CAPI failure; 503 database unavailable.
