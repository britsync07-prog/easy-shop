# End-to-end product flows

## 1. Seller signup to launched store

~~~text
Sign up → verify email/phone → create organization → choose store name
→ reserve subdomain → business profile and currency → fulfillment/payment setup
→ first product or CSV import → storefront preview → publish checks → launch
~~~

Required behavior:

1. Signup reports precise validation errors and never loses entered data.
2. Verification has resend cooldown, abuse protection, and fallback support path.
3. Store name availability is checked server-side. Subdomain conflict offers alternatives.
4. Onboarding shows a short checklist, estimated completion, skip rules, and resumption.
5. The seller may postpone integrations; the checklist labels the resulting limitation.
6. Product import has preview, mapping, duplicate handling, stock/price validation, row errors, and undo before commit.
7. Publish validates actionable blockers. The result gives a public URL, test-order button, and next recommended action.

Acceptance:

- New seller can launch a web store with one sellable product in a single guided session.
- A partially completed onboarding can resume accurately on another device.
- No configuration screen falsely claims that an unconfigured integration is active.

## 2. Buyer checkout to delivery and payment

~~~text
Browse → product/variant validation → cart → address/contact
→ shipping/payment eligibility → server quote → checkout confirmation
→ order created + stock reserved → seller confirmation/automation
→ shipment booked → tracking updates → delivered/failed/returned
→ payment or COD settlement reconciled → buyer notification
~~~

Required behavior:

- All totals, availability, shipping, and COD rules are recalculated on the server immediately before commit.
- Checkout uses idempotency. Repeated taps/retries return the same resulting order.
- Inventory reservation is atomic and expires/releases under a defined policy.
- Buyer sees confirmation number, status, support contact, and tracking after purchase.
- Seller sees an order timeline and only allowed next actions. Courier events update shipment first and derive order fulfillment state through a controlled mapping.
- A failed booking, failed delivery, cancellation, return, or settlement mismatch opens a visible exception task; it never silently changes status.

## 3. Social comment or message to order

~~~text
Comment/DM webhook → signature check + dedupe → conversation/contact lookup
→ policy-window check → AI/agent reply draft → consent-aware interaction
→ structured order draft → seller/buyer verification → inventory reserve
→ order creation → normal fulfillment flow
~~~

Required behavior:

- Social identifiers are linked to the correct tenant connection, never only to a supplied shop ID.
- AI replies are source-grounded and labeled as automated when required. High-risk, unclear, or out-of-policy messages route to a human.
- Comment automation supports the promised channel behavior: public response plus allowed private follow-up where the platform permits it.
- The order extraction form requires product, variant, quantity, name, address, phone, payment method, and consent/terms where needed. Missing data remains a draft.
- The user can see transcript, source link, and all automation actions in the order timeline.

## 4. Operator exception flow

~~~text
Alert or support ticket → identify shop/order/provider correlation ID
→ pause unsafe automation → inspect immutable event history
→ retry/reconcile/compensate using authorized action → notify affected party
→ document resolution and close alert
~~~

Every exception view needs clear ownership, status, timestamps, last provider response, safe retry eligibility, and escalation guidance.

## 5. Team and billing flow

Owner invites teammate → recipient verifies identity → role assigned → least-privilege access begins. Role changes, token connections, exports, billing changes, and refunds require audit events. Subscription status is calculated by the billing provider webhook and controls entitlements consistently; the system must not rely on display-only usage counters.

