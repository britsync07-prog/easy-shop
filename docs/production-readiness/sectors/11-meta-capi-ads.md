# 11 — Meta catalog, CAPI, and ads

## User outcome

Seller can connect permitted Meta assets, publish valid product signals, and understand attributable acquisition performance.

## Build requirements

- Complete OAuth connection, asset selection, scope health, expiry/reconnect, page/account ownership, and webhook verification.
- Produce validated product catalog/feed exports with stable item IDs, availability, prices, images, and rejection diagnostics.
- Send server-side CAPI events only with consent-appropriate data, event IDs for deduplication, payload validation, and response diagnostics.
- Import/normalize campaign, ad set, ad, spend, click, and attribution data under documented freshness and timezone rules.
- Display data source/freshness, attribution model, missing data, and reconciliation warnings.

## Acceptance

- CAPI/browser events are deduplicated and traceable to event IDs.
- Ads dashboard never presents unavailable or stale data as final revenue truth.

