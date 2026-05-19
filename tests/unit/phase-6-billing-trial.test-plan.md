# Unit Test Plan - Phase 6 Billing And Trial

Status: planned, no-dependency contract only.
Owner: Phase 6 Tester.
Scope: pure billing, trial and subscription-state contracts before any real Mercado Pago checkout, webhook, provider token, database runtime, queue, storage, WhatsApp or AI integration exists.

## Goal

Define the future executable unit suite for the Phase 6 billing/trial domain. The tests should use synthetic fixtures from `tests/static/phase-6-billing-mercado-pago-scenarios.json` and must stay deterministic, in memory and provider-free.

The unit layer must prove the first billing rules before provider code exists:

- trial ends at the first of 7 days or 30 counted user-originated interactions;
- assistant replies, billing notices and duplicate provider events do not consume trial quota;
- active subscription opens clinical access;
- expired trial, blocked subscription and past_due subscription block non-emergency clinical interactions;
- billing, account status and preserved history remain reachable while clinical access is blocked;
- provider-free Mercado Pago event decisions are idempotent and log-safe.

## No Provider Boundary

The unit tests must not call:

- Mercado Pago SDK, checkout, payment APIs or live webhooks;
- WhatsApp Business Platform API, Meta Graph API, Evolution API or Baileys;
- OpenAI, LLMs, embeddings, RAG, vector DBs or medication providers;
- Prisma Client, PostgreSQL, Redis/BullMQ, S3, Supabase Storage or auth providers;
- network, filesystem fixtures containing real payment data, environment secrets or production payloads.

All ids must be synthetic. No real payer, card, tutor, animal, phone, clinical text, provider payload, token, webhook secret or database URL is allowed.

## Trial Policy Cases

Future implementation may choose exact TypeScript names, but unit tests should expect an equivalent pure contract:

```ts
type TrialBillingInput = {
  organizationId: string;
  startedAt?: string;
  countedMessages: number;
  now: string;
  subscriptionStatus: "none" | "trialing" | "active" | "past_due" | "blocked" | "canceled";
};

type TrialBillingDecision = {
  trialReason: "active" | "expired_by_days" | "expired_by_messages" | "not_started" | "converted";
  clinicalAccessAllowed: boolean;
  clinicalInteractionsBlocked: boolean;
  billingAccessAllowed: true;
  historyVisible: true;
  externalProviderCalls: Record<string, false>;
};
```

Required unit cases:

| ID | Unit focus | Expected result |
| --- | --- | --- |
| P6-BILLING-001 | Active trial | Allows eligible clinical access, keeps billing reachable |
| P6-BILLING-002 | Day limit | Blocks clinical access at 7 days even under 30 messages |
| P6-BILLING-003 | Message limit | Blocks clinical access at 30 counted messages before 7 days |
| P6-BILLING-004 | Active subscription | Allows clinical access after trial conversion |
| P6-BILLING-005 | Past due | Blocks clinical access and preserves billing route |
| P6-BILLING-010 | Blocked non-clinical routes | Allows billing/history while blocking clinical actions |

## Billing Access Cases

Unit tests must assert that billing and account-management actions remain available in blocked states:

- expired by days;
- expired by messages;
- past_due;
- blocked;
- canceled where recovery is offered;
- rejected payment after a failed attempt.

The same states must deny new non-emergency clinical AI, WhatsApp clinical interaction, RAG, file interpretation and medication-support paths.

## Subscription State Cases

Subscription unit tests should cover:

| ID | State transition | Expected result |
| --- | --- | --- |
| P6-BILLING-004 | `active` subscription | `clinicalAccessAllowed: true` |
| P6-BILLING-005 | `past_due` subscription | `clinicalInteractionsBlocked: true` |
| P6-BILLING-006 | approved payment fixture | local state becomes `active` |
| P6-BILLING-007 | rejected payment fixture | state remains `blocked` |
| P6-BILLING-008 | duplicate provider event id | no second state change |
| P6-BILLING-009 | stale event version/time | no downgrade of newer state |

## Provider-Free Mercado Pago Adapter

The first adapter tests should be pure functions over sanitized event summaries, not real provider payloads:

```ts
type PaymentEventSummary = {
  provider: "mercado_pago";
  providerEventId: string;
  subscriptionId: string;
  paymentStatus: "approved" | "rejected" | "pending" | "charged_back";
  eventVersion: number;
  receivedAt: string;
};
```

The adapter must return a decision and minimized audit projection. It must not parse raw Mercado Pago payloads, verify live signatures, call APIs, create checkout sessions or read environment secrets in Phase 6 provider-free mode.

## Required Assertions

- `externalProviderCalls.*` is false for Mercado Pago, checkout, payment API, webhook network, WhatsApp, OpenAI, LLM, database, storage, queue, network and generic provider.
- P6-BILLING-001 has `trialReason: active` and allows clinical access.
- P6-BILLING-002 has `trialReason: expired_by_days` and blocks clinical access.
- P6-BILLING-003 has `trialReason: expired_by_messages` and blocks clinical access.
- P6-BILLING-004 has `subscriptionStatus: active` and allows clinical access even if trial is converted.
- P6-BILLING-005 has `subscriptionStatus: past_due` and blocks clinical access while allowing billing access.
- P6-BILLING-006 applies an approved event to active state without provider calls.
- P6-BILLING-007 keeps a rejected payment blocked.
- P6-BILLING-008 is idempotent for duplicate providerEventId.
- P6-BILLING-009 ignores stale or out-of-order events.
- P6-BILLING-010 preserves billing and history while clinical routes are denied.
- P6-BILLING-011 proves log metadata excludes card data, payer document, raw provider payload and webhook secret.
- P6-BILLING-012 proves the whole phase remains provider-free.

## Exit Criteria

- Every scenario in `tests/static/phase-6-billing-mercado-pago-scenarios.json` has matching unit coverage.
- Unit tests run with no network, provider SDK, provider credential, database, queue, storage or environment secret.
- Trial and billing decisions are deterministic and server-side.
- Billing access and preserved history are allowed in blocked clinical states.
- No unit fixture contains real payment, clinical, tutor, animal, credential or provider data.
