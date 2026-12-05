# Domain lifecycle and invariants

## Order state machine

~~~text
draft → pending_confirmation → confirmed → ready_to_fulfill
→ shipped → delivered

draft/pending_confirmation/confirmed/ready_to_fulfill → cancelled
shipped → delivery_failed | return_in_transit
delivered → return_requested → return_in_transit → returned
~~~

Rules:

- Only approved commands cause a transition. Each transition validates actor role, current state, reason, and required fields.
- Order total and item/address snapshots are immutable after confirmation except through explicit adjustment/refund records.
- Shipment events may propose fulfillment changes; a mapping service performs the allowed order transition.
- Every transition writes timeline and audit events.

## Inventory state machine

~~~text
available stock → reservation held → committed to fulfillment
reservation held → released on expiry/cancel/failure
committed → adjusted through receipt, return, loss, or correction ledger entry
~~~

Invariants:

- Available stock equals onHand minus reserved and cannot be read from a nonexistent field.
- No transition may make stock negative unless a shop explicitly enables a governed backorder policy.
- Reservation create/release/commit is idempotent and records an order/item reference.
- Imports and manual corrections create stock ledger records with actor and reason.

## Shipment state machine

~~~text
draft → booking_requested → booked → picked_up → in_transit → delivered
booking_requested → booking_failed
booked/in_transit → delivery_failed | return_in_transit
return_in_transit → returned
~~~

No generic endpoint may set arbitrary shipment state. Provider webhook events are normalized to the state machine, deduplicated by provider event identity, and retained with their raw payload metadata.

## Payment and settlement state machine

~~~text
payment_intent → pending → proof_submitted → under_review → paid | rejected | expired
COD expected → remitted → reconciled | discrepancy_open
paid → refunded_partially | refunded
~~~

Rules:

- Amount cannot exceed the payable remaining balance without an authorized adjustment record.
- Review, rejection, refund, and reconciliation require reason, actor, timestamp, and source evidence.
- COD delivery confirmation does not equal cash settlement. Settlement is its own verified lifecycle.

## Conversation and consent

- Conversation: received → assigned/automated → awaiting_customer/awaiting_team → resolved. A message can produce a lead or order draft, never an invisible order.
- Consent: unknown → opted_in | opted_out | suppressed. Store source, purpose, channel, timestamp, policy version, and proof. Marketing sends require active consent and suppression checks at send time.

