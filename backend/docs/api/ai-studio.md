# AI Studio API

Purpose: Create reviewable, product-grounded ad-copy and creative drafts.

Auth: Authenticated shop member with central role authorization; mutations require the configured Origin.

Request: Prefix `/api/v1/ai-studio`. `GET /:shopId` lists saved drafts. `POST /:shopId/drafts` accepts a product, brief, objective, language and tone.

Response: Drafts contain generated copy, hooks, CTA, visual notes and source product facts. Create returns 201.

Side effects: Calls the configured AI provider and persists a seller-review draft; it never publishes an ad.

Audit/timeline: Each generated draft is written to the shop audit log with its source product.

Cache: no-store.

Errors: 400 invalid input or unavailable product facts; 401 authentication; 403 role/origin; 404 shop/product; 502 provider failure; 503 database unavailable.
