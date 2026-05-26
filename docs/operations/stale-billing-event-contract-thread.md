# Stale Billing Event Contract Thread

STALE_BILLING_EVENT_CONTRACT_THREAD_V1

Date: 2026-05-25
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Goal

Close a launch-readiness gap in the provider-free Mercado Pago billing
contract: old payment events must not mutate subscription, trial, clinical
access, billing history or audit state after a newer known subscription
transition already exists.

## Assigned Threads

| Thread | Agent | Responsibility | Output |
| --- | --- | --- | --- |
| Billing Builder | Billing/Trial Builder | Add deterministic stale-event gate without provider calls. | `src/modules/billing/billing-policy.ts`, `src/modules/billing/types.ts` |
| Billing Tester | Tester | Prove stale rejection cannot downgrade an active subscription. | `tests/unit/trial-billing-policy.test.ts` |
| Safety Reviewer | Security Reviewer | Confirm audit metadata excludes raw provider/payment identifiers. | Unit assertions and docs |
| Docs Writer | Docs Writer | Record rules, acceptance and operational handoff. | `specs/**`, `docs/operations/**` |

## Contract

An event is stale only when all conditions are true:

- the event has `occurredAt`;
- `occurredAt` is older than the latest known subscription transition timestamp;
- the decision can be made locally without Mercado Pago API, database, queue,
  network or webhook re-fetch.

Known subscription transition timestamps:

- `lastPaymentApprovedAt`;
- `pastDueAt`;
- `blockedAt`;
- `canceledAt`.

When stale:

- `accepted = false`;
- `outcome = stale_ignored`;
- idempotency status becomes `ignored`;
- subscription and trial objects are returned unchanged;
- clinical access is recalculated from current state;
- audit metadata remains safe and redacted.

When `occurredAt` is missing:

- the event is not classified as stale by delivery time alone;
- future real integration must use persistent idempotency, signature validation
  and reconciliation before mutating state.

## Provider-Free Boundaries

No Mercado Pago API, SDK, checkout, webhook endpoint, credential, access token,
webhook secret, payer data, card data, Pix payload, database, queue, storage,
network call or real customer data is used in this thread.

## Validation Plan

- Unit test: stale rejected payment after newer approval is ignored.
- Unit test: event without `occurredAt` is not stale because `receivedAt` is not
  enough evidence.
- Typecheck.
- ESLint.
- Phase 6 static contract check.
- Full static suite if time budget allows.

## Risks

- Real Mercado Pago payload semantics may require provider-specific mapping of
  event timestamps before production.
- Persistent idempotency storage is still required before real webhook traffic.
- Signature verification and replay-window enforcement remain external
  integration work and must not be skipped.
