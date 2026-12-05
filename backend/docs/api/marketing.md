# Marketing API

Purpose: Manage coupons, saved segments, reviewed campaign drafts and comment-automation rules.

Auth: Authenticated shop member with central role authorization; mutations require the configured Origin.

Request: Prefix `/api/v1/marketing`. `GET /:shopId`; coupon create/update; segment, campaign and comment-rule create; `POST /:shopId/comments/:commentId/lead` converts a queued comment to a lead.

Response: Returns shop marketing records. Campaigns are drafts; no broadcast is sent by this API.

Side effects: Creates/updates shop-scoped records. Comment automation respects per-rule delay and hourly limits; negative comments are routed to review.

Audit/timeline: Coupon, campaign, rule and lead-conversion changes write audit records.

Cache: no-store.

Errors: 400 validation; 401 authentication; 403 role/origin; 404 shop/comment; 409 duplicate coupon/conflict; 503 database unavailable.
