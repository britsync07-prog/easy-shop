# Analytics API

Purpose: Return shop metrics that distinguish placed and delivered order performance.

Auth: Authenticated shop member allowed by the central role policy.

Request: Prefix `/api/v1/analytics`. `GET /:shopId` accepts optional ISO `from` and `to` date boundaries.

Response: Returns sales totals, order-status metrics, daily series, low-stock and operational issue data for the requested period.

Side effects: Read-only aggregation over shop data.

Audit/timeline: No audit or timeline entry is created for dashboard reads.

Cache: no-store.

Errors: 400 invalid dates; 401 authentication; 403 role; 404 shop; 503 database unavailable.
