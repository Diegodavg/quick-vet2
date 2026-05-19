# Integration Test Plan - Phase 6 Payment Webhook

Status: planned, no-dependency contract only.
Owner: Phase 6 Tester.
Scope: in-memory integration between billing state, trial gate, provider-free Mercado Pago event summaries, idempotency, stale-event protection, clinical access handoff and audit-safe metadata.

## Goal

Define how future integration tests will prove the Phase 6 billing and payment boundaries without real Mercado Pago, checkout sessions, live webhook signatures, Prisma Client, PostgreSQL, Redis, queues, auth providers, WhatsApp, OpenAI, RAG, storage or production data.

The harness should compose fake in-memory modules only: subscription fixture, trial fixture, sanitized payment event summary, idempotency registry, event-order guard, billing state reducer, clinical gate fixture and minimized audit projection.

## Webhook Boundary

The integration suite begins after a provider-free event summary exists. It must not:

- open a Mercado Pago checkout;
- call payment APIs to fetch details;
- validate a live provider signature;
- parse or store a raw provider payload;
- persist with Prisma Client or a real database;
- enqueue BullMQ jobs;
- notify WhatsApp;
- start AI/RAG or clinical processing.

Allowed inputs are synthetic ids, payment status labels, event version/time, tenant id, subscription id and expected state transitions.

## Idempotency And Ordering

The future webhook integration tests must enforce this order:

1. derive organization/subscription from trusted server-side mapping;
2. reject unknown or cross-tenant subscription ids;
3. check providerEventId idempotency before state mutation;
4. compare event version or provider occurrence time against the current subscription state;
5. ignore duplicates and stale events without changing state;
6. apply approved or rejected payment transitions only once;
7. emit tenant-scoped, redacted audit metadata;
8. hand off only the resulting billing state to the clinical access gate.

Required scenario links:

| ID | Integration focus | Expected orchestration |
| --- | --- | --- |
| P6-BILLING-001 | Active trial | Trial gate allows access without payment integration |
| P6-BILLING-002 | Expired by days | Trial gate blocks before clinical processing |
| P6-BILLING-003 | Expired by messages | Trial gate blocks before clinical processing |
| P6-BILLING-004 | Active subscription | Billing state opens clinical gate |
| P6-BILLING-005 | Past due | Billing state blocks clinical gate |
| P6-BILLING-006 | Approved event | Billing reducer activates subscription once |
| P6-BILLING-007 | Rejected event | Billing reducer records rejection and keeps block |
| P6-BILLING-008 | Duplicate event | Idempotency guard returns no-op |
| P6-BILLING-009 | Out-of-order event | Ordering guard ignores stale downgrade |
| P6-BILLING-010 | Billing route | Non-clinical route stays available under block |
| P6-BILLING-011 | Audit projection | Logs contain redacted metadata only |
| P6-BILLING-012 | Provider boundary | Integration harness records zero provider calls |

## Payment State Transitions

The provider-free reducer should test these contract transitions:

| Current state | Event summary | Result |
| --- | --- | --- |
| `blocked` | approved | `active` |
| `past_due` | approved | `active` |
| `blocked` | rejected | `blocked` |
| `past_due` | rejected | `past_due` or `blocked`, according to policy |
| `active` | duplicate approved | `active`, no-op |
| `active` | stale rejected | `active`, no-op |

Every transition must keep `billingAccessAllowed: true` and must pass only safe state labels to the clinical gate.

## Clinical Gate Handoff

Integration tests must prove that the clinical gate consumes trusted billing/trial state only. It must not trust client-provided subscription status, event status, payment labels or organization ids.

The handoff must expose:

- `organizationId`;
- `subscriptionStatus`;
- `trialReason`;
- `clinicalAccessAllowed`;
- `clinicalInteractionsBlocked`;
- `billingAccessAllowed`;
- `historyVisible`;
- safe reason code.

It must not expose card data, payer document, raw provider payload, webhook secret, full customer data, provider credential or raw clinical text.

## Audit Projection

Audit/log projection tests must assert that billing events contain only:

- provider family;
- providerEventId or hashed equivalent;
- subscription id;
- event type;
- status;
- duplicate flag;
- stale flag;
- reason code;
- correlation id.

The projection must reject or strip raw payment body, card fields, payer document, payer address, token, webhook secret, raw clinical text and provider payloads.

## Cross-Cutting Assertions

- `externalProviderCalls.*` is false for every scenario.
- P6-BILLING-006 reactivates access only through local state transition, not a live Mercado Pago lookup.
- P6-BILLING-007 leaves clinical access blocked after rejected payment.
- P6-BILLING-008 cannot double-apply a duplicate event.
- P6-BILLING-009 cannot downgrade a newer active state.
- P6-BILLING-010 allows billing and history while denying new non-emergency clinical work.
- P6-BILLING-011 keeps audit metadata redacted.
- P6-BILLING-012 proves no provider SDK, network, database, queue or secret is used.

## Exit Criteria

- Every Phase 6 static scenario has an integration test or explicit mapping.
- The integration harness uses only synthetic in-memory fixtures.
- Provider-free event summaries are separated from raw provider payloads.
- Idempotency and ordering checks run before state mutation.
- Billing state handoff cannot trigger AI, RAG, WhatsApp, file, medication or provider work in blocked states.
