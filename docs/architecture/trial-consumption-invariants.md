# Trial Consumption Invariants

Date: 2026-05-19
Owner: F1.4-D Persistence Risk Builder
Status: policy draft for future implementation

## Scope

This document defines how trial usage must be counted, persisted, audited and reconciled. It is documentation-only and does not create migrations, product behavior or executable tests.

The trial policy remains:

- the free trial is scoped to an organization;
- the trial ends when the first limit is reached: 7 days after activation or 30 counted user-originated interactions;
- after expiration, new clinical interactions are blocked, while billing, status, account settings and preserved history remain available.

## Source of truth

`TrialUsageEvent` is the append-only source of truth for consumption history.

`TrialAccount.messagesConsumed` is a denormalized projection used for fast access checks and dashboard display. It must equal the sum of `quantity` for counted usage events belonging to the same `trialAccountId`, after applying any approved manual adjustments.

When the event log and projection disagree, the event log wins until a reconciliation procedure corrects the projection and creates an audit event.

## Counted event rules

The following event kinds count by default when they are user-originated, relevant to assistant processing, idempotent and allowed by access policy:

| `TrialUsageKind` | Default counted? | Notes |
| --- | --- | --- |
| `USER_TEXT` | yes | User sends a text message that starts or continues an assistant interaction. |
| `USER_AUDIO` | yes | User sends audio for transcription or triage. |
| `USER_IMAGE` | yes | User sends a clinical image or photo. |
| `USER_PDF` | yes | User sends a PDF, exam, laudo or document for processing. |
| `USER_FILE` | yes | User sends another supported file type. |
| `USER_ASSISTANT_ACTION` | yes | User explicitly requests reprocessing, regeneration or a comparable assistant action. |
| `ASSISTANT_REPLY` | no | Assistant output does not count by default in the MVP. |
| `MANUAL_ADJUSTMENT` | policy-specific | Requires admin permission, reason code, audit event and reconciliation note. |

Non-counted events must use `counted = false` and must not change `messagesConsumed`.

## Events that must not count

The following must not consume trial quota:

- assistant replies;
- assistant follow-up questions;
- system onboarding messages;
- trial warnings;
- billing or block notices;
- emergency escalation disclaimers sent without full clinical analysis;
- provider delivery receipts;
- provider status updates;
- duplicate inbound provider events;
- invalid webhook attempts;
- unsupported files rejected before processing;
- messages blocked before clinical processing because trial, billing, profile or membership gates failed.

Rejected or duplicate events may still be audited, but they must not increment `messagesConsumed`.

## Assistant replies

Assistant replies are non-counted by default because the user controls only the inbound request and should not lose quota due to response length, safety follow-ups or provider retries.

If the system stores an `ASSISTANT_REPLY` usage event for analytics or audit support, it must set:

- `kind = ASSISTANT_REPLY`;
- `counted = false`;
- `quantity = 0` or another non-incrementing value approved by the implementation policy;
- metadata limited to redacted delivery/status fields.

If the schema or implementation cannot safely support `quantity = 0`, the event may be omitted entirely or stored in a future conversation/event table instead of `TrialUsageEvent`.

Changing assistant replies to counted usage requires a pricing/billing ADR, updated product copy, updated acceptance criteria and migration review.

## Idempotency

Every `TrialUsageEvent` requires an `idempotencyKey`.

The idempotency key must be derived server-side from stable provider or product identifiers, such as:

- organization id;
- channel;
- provider message id hash;
- uploaded file id;
- normalized action id;
- processing attempt class.

Provider retries, duplicated WhatsApp events, re-delivery after timeout and worker retries must reuse the same idempotency key. A duplicated idempotency key must not create a second counted event and must not increment `messagesConsumed`.

## Tenant invariants

For every `TrialUsageEvent`:

- `organizationId` is required;
- `trialAccountId` must belong to the same organization;
- `fileId`, when present, must belong to the same organization;
- `actorUserId`, when present, must represent a user with valid tenant context for the interaction;
- provider ids must never be trusted without tenant mapping;
- cross-tenant mismatch must fail closed and create a minimized audit event.

Client-provided organization ids are never sufficient to count trial usage.

## Atomic update invariant

For counted usage:

1. check trial and billing gate before expensive clinical processing;
2. derive tenant context server-side;
3. derive idempotency key;
4. create the `TrialUsageEvent`;
5. increment `TrialAccount.messagesConsumed` in the same transaction;
6. evaluate expiration by message limit;
7. audit the resulting consumption or expiration event.

If the event already exists, the transaction must return the existing state without incrementing the counter.

If the counter reaches the limit on the current message, that current message may finish processing once if it passed the gate before consumption. The next clinical interaction must be blocked.

## Time limit invariant

The 7 day limit is evaluated using stored UTC timestamps:

- `startedAt` is the activation timestamp;
- `expiresAt` is the exact cutoff timestamp;
- the trial is expired when current time is greater than or equal to `expiresAt`.

Display may use `America/Sao_Paulo`, but access policy must use the stored instant. Time expiration is checked before AI, RAG, file processing or medication tools.

## Manual adjustments

Manual adjustments are exceptional and must require:

- admin/support permission;
- tenant scope;
- reason code;
- before and after counts;
- correlation id;
- audit event;
- no raw clinical content in metadata.

Manual adjustments must not hide an already expired-by-days state. A negative adjustment may fix a duplicate or support correction, but it must not silently reactivate clinical access without policy approval and audit.

## Reconciliation

Reconciliation compares:

`TrialAccount.messagesConsumed`

against:

the sum of `TrialUsageEvent.quantity` for events where `counted = true` and the event belongs to the same `trialAccountId`.

Reconciliation must:

- run per organization/trial account;
- ignore non-counted assistant, system, duplicate, rejected and provider status events;
- detect mismatch count, expected count and actual count;
- correct the projection only through a controlled service path;
- create a tenant-scoped audit event;
- never expose raw message content;
- preserve the expired state if either time or corrected count has reached the limit.

If reconciliation finds `messagesConsumed` below the event sum, the system must treat the higher event-derived count as effective for access decisions until corrected.

If reconciliation finds `messagesConsumed` above the event sum, the system may keep the stricter blocked state until an authorized adjustment is approved.

## Race condition requirements

Concurrent inbound messages must not allow more than the policy permits:

- counted event creation and counter update must be atomic;
- row locks, serializable transaction semantics or equivalent application locks must be used when needed;
- the transition from 29 to 30 consumed messages must be deterministic;
- duplicate provider retries must not create extra usage;
- access checks after count 30 must block clinical processing before AI work starts.

## Required audit events

The trial service must emit minimized tenant-scoped audit events for:

- `trial_started`;
- `trial_usage_counted`;
- `trial_usage_duplicate_ignored`;
- `trial_usage_not_counted`;
- `trial_expired_by_days`;
- `trial_expired_by_messages`;
- `trial_manual_adjustment`;
- `trial_reconciliation_mismatch`;
- `trial_reconciliation_corrected`.

Audit metadata may include count before/after, usage kind, counted flag, quantity, idempotency key hash, provider message id hash and reason code. It must not include raw message text, audio, image, PDF, laudo, prompt or provider payload.

## Open implementation decisions

- Whether non-counted `ASSISTANT_REPLY` events should be stored in `TrialUsageEvent` or moved to a future conversation event table.
- Whether `quantity = 0` should be allowed for non-counted usage events or whether omitted events are cleaner.
- Whether manual adjustments support negative quantities directly or use explicit adjustment records.
- Which locking strategy will be used with PostgreSQL and Prisma.
