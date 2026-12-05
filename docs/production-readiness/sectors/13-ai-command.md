# 13 — AI command center

## User outcome

Seller can ask for help and safely approve AI-proposed operational work without uncontrolled business mutations.

## Build requirements

- Parse requests into bounded intents with referenced records, permission check, confidence/risk level, required clarifying questions, and proposed result.
- For mutations, show an approval card with before/after changes, affected records, external effects, price/cost, and undo or compensation path.
- Execute only approved, idempotent commands through the same domain services as normal UI actions.
- Record prompt/policy/model, sources, actor approval, tool calls, results, failures, and rollback/undo actions.
- Block or escalate financial, security, policy, bulk, or irreversible actions according to risk rules.

## Acceptance

- A chat response alone cannot modify money, inventory, orders, delivery, marketing, access, or billing.
- Approved actions are traceable and reversible where business rules permit.

