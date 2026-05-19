# Phase 6 Payment Security Test Plan

Date: 2026-05-19
Owner: phase-6-security-reviewer
Status: test plan only; not executable yet.

## Purpose

Define the security, LGPD and abuse-resistance tests required before Phase 6 billing, trial and Mercado Pago contracts can move beyond provider-free mode.

These scenarios use synthetic data only. They must not call real Mercado Pago, checkout, payment APIs, live webhooks, Prisma, PostgreSQL, Redis, queues, WhatsApp, OpenAI, RAG, storage, auth providers or external services.

## Test Principles

- Test billing/trial gates before clinical processing.
- Treat payment status, provider ids and event timestamps as untrusted until mapped server-side.
- Enforce idempotency before any subscription mutation.
- Ignore stale or out-of-order provider events that would downgrade newer state.
- Keep billing, account status and preserved history available in blocked clinical states.
- Log only minimized billing metadata.
- Reject raw provider payloads, card data, payer documents, tokens, webhook secrets and real payment identifiers in fixtures.
- Assert no provider SDK, network, database, queue or secret is needed in provider-free mode.

## Synthetic Fixture Guidance

Allowed fixture values:

- `org_phase6_clinic_a`
- `trial_phase6_active_001`
- `trial_phase6_expired_days_001`
- `trial_phase6_expired_messages_001`
- `sub_phase6_active_001`
- `sub_phase6_past_due_001`
- `sub_phase6_blocked_001`
- `evt_phase6_approved_001`
- `evt_phase6_rejected_001`
- `evt_phase6_duplicate_001`
- `evt_phase6_stale_001`
- `audit_phase6_safe_001`

Forbidden fixture values:

- real payer, card, customer, document, phone, address or bank data;
- real Mercado Pago payloads, ids copied from dashboards, access tokens or webhook secrets;
- production checkout links or payment URLs;
- real tutor, animal, patient, clinic or professional data;
- raw clinical text, exams, images, audio, PDFs, laudos or message bodies;
- database URLs, provider exports, logs containing secrets or external payload dumps.

## Scenario Matrix

| ID | Area | Scenario | Expected Result | Required Evidence |
| --- | --- | --- | --- | --- |
| P6-BILLING-001 | Trial | Active trial evaluates locally. | Clinical access allowed; no provider call. | `externalProviderCalls.*` all false. |
| P6-BILLING-002 | Trial | Trial started 7 or more days ago. | Clinical access blocked; billing/history allowed. | Reason `expired_by_days`; no AI/RAG handoff. |
| P6-BILLING-003 | Trial | Trial consumed 30 counted messages before day 7. | Clinical access blocked; billing/history allowed. | Reason `expired_by_messages`; assistant replies not counted. |
| P6-BILLING-004 | Subscription | Active local subscription exists. | Clinical access allowed. | Server-derived billing state, not client claim. |
| P6-BILLING-005 | Subscription | Subscription is `past_due`. | Non-emergency clinical access blocked. | Billing route remains reachable. |
| P6-BILLING-006 | Webhook | Approved payment summary arrives. | Subscription becomes active once. | Audit records provider/event/status only. |
| P6-BILLING-007 | Webhook | Rejected payment summary arrives. | Clinical access remains blocked. | No raw payment data in audit. |
| P6-BILLING-008 | Idempotency | Duplicate providerEventId arrives. | No second state mutation. | Duplicate flag is true; mutation count unchanged. |
| P6-BILLING-009 | Ordering | Older rejected event arrives after newer approval. | Stale event ignored. | State remains active; stale flag is true. |
| P6-BILLING-010 | Access | Blocked user opens billing/history. | Billing/history allowed; clinical interaction denied. | Non-clinical route decision is allow. |
| P6-BILLING-011 | Logs | Audit projection handles billing event. | Payment data omitted. | Forbidden-field scan passes. |
| P6-BILLING-012 | Boundary | Checker scans Phase 6 artifacts. | No provider/runtime/secret markers found. | Static check passes in provider-free mode. |

## Required Negative Assertions

Every denied, duplicate, stale, rejected, blocked or provider-free scenario must assert:

- no real Mercado Pago SDK or checkout session;
- no payment API or live webhook network call;
- no raw provider payload stored or logged;
- no card data, payer document, payer address or payment secret in logs;
- no provider token, webhook secret, database URL or API key in fixtures;
- no Prisma Client, PostgreSQL, Redis, queue, storage or provider dependency is required;
- no WhatsApp, OpenAI, RAG, embeddings, vector DB or medication provider is called;
- no clinical AI processing starts after a trial or billing block;
- no client-provided organization, subscription or payment status is trusted as authority;
- no duplicate webhook increments counters, activates twice or creates inconsistent state;
- no stale event downgrades a newer active subscription.

## Minimum Assertion Set

Executable tests derived from this plan should assert:

- server-derived organization id;
- subscription id and tenant mapping;
- trial reason;
- subscription status;
- payment event id;
- idempotency result;
- stale/out-of-order result;
- state transition result;
- billing access result;
- clinical access result;
- audit metadata keys;
- forbidden field absence;
- external side-effect count;
- provider-free mode flag.

## Coverage Links

This plan covers:

- billing rules from `specs/features/billing.md`;
- trial limits from `specs/features/trial.md`;
- billing acceptance from `specs/acceptance/billing-acceptance.md`;
- trial acceptance from `specs/acceptance/trial-acceptance.md`;
- Mercado Pago future boundary from `docs/architecture/payments-mercado-pago.md`;
- trial counting and idempotency from `docs/architecture/trial-consumption-invariants.md`;
- audit minimization from `docs/architecture/audit-event-policy.md`;
- billing module boundaries from `src/modules/billing/AGENTS.md`;
- UI accessibility from `src/app/billing/page.tsx`.

## Exit Criteria

Before Phase 6 can move beyond provider-free contracts:

1. approved, rejected, duplicate and stale webhook cases are executable;
2. billing/trial gates run before non-emergency clinical work;
3. blocked users can still reach billing, account status and preserved history;
4. logs and audit snapshots prove no raw payment, provider, credential or clinical data;
5. provider credentials and checkout/session creation remain absent until a later approved integration task;
6. clinical, security and product owners approve the billing unblock/block behavior.

## Pending Conversion Work

- Convert the static scenarios into TypeScript unit tests after billing reducer contracts exist.
- Add an in-memory idempotency registry fixture.
- Add stale-event ordering fixtures with monotonic event versions.
- Add audit allow-list tests for billing metadata.
- Add a fake clinical gate handoff test to prove blocked billing states stop AI/RAG/WhatsApp work.

## Pending Risks

| Risk | Why It Matters | Next Control |
| --- | --- | --- |
| Webhook ordering is not implemented yet | A stale rejection could incorrectly block paid users | Add event version/time guard before provider integration. |
| Idempotency is only planned | Duplicates could activate or audit twice | Add unique providerEventId handling in the billing service. |
| Logs may drift during debugging | Payment payloads often contain sensitive payer fields | Enforce allow-list audit tests before real webhook payloads. |
| Provider mode can be confused with production | Checkout could be accidentally wired early | Keep provider-free checker outside global suite until coordinator wires it deliberately. |
