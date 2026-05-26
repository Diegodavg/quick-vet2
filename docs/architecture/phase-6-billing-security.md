# Phase 6 Billing And Payment Security Architecture

Date: 2026-05-19
Owner: security-compliance-reviewer
Status: architecture plan for Phase 6; documentation only.

## Purpose

This document defines the security, LGPD and clinical-access architecture for Phase 6 billing, trial expiration, subscription state and future Mercado Pago integration.

Phase 6 may define provider-free contracts, state transitions, webhook safety, access gates and test expectations. It must not connect real Mercado Pago, collect payment data, expose live webhooks, store raw provider payloads or unlock clinical access from unverified payment events.

## Scope

In scope:

- trial and subscription access boundary;
- payment data minimization;
- future webhook idempotency;
- future webhook signature and replay controls;
- billing screen availability after blocks;
- read-only history preservation;
- emergency referral outside billing and trial consumption;
- separation between financial status and clinical authority;
- provider-free audit and test criteria.

Out of scope:

- Mercado Pago account configuration;
- real checkout, subscription or invoice creation;
- production webhook endpoint;
- live provider reconciliation;
- card or payment-method storage;
- Prisma migration changes;
- queue workers, billing emails or WhatsApp payment notifications;
- runtime clinical access implementation.

## Design Posture

Billing is a commercial gate. It is not a clinical credential.

The final access decision must combine independent dimensions:

```text
server-derived tenant membership
  + organization status
  + clinical profile type and validation status
  + consent and required notices
  + trial or subscription commercial gate
  + clinical safety policy
  -> allowed route, blocked route or emergency referral route
```

An `active` subscription can satisfy the commercial gate, but it cannot:

- create veterinarian authority;
- approve CRMV or student validation;
- authorize autonomous prescription;
- allow definitive diagnosis;
- bypass Compliance/Safety review;
- override emergency referral;
- reveal another organization's history or billing state.

## Commercial States

Initial commercial states remain:

| State | Meaning | Clinical-access effect |
| --- | --- | --- |
| `trialing` | Trial active and inside limit. | New clinical interactions may proceed only if profile, tenant and safety policy also allow. |
| `active` | Paid subscription active. | Commercial gate opens, but clinical authority stays profile-bound. |
| `past_due` | Payment issue or grace state. | Access follows a future grace-policy ADR; never assume full clinical access without backend decision. |
| `blocked` | Commercial access denied. | New non-emergency clinical interactions blocked; billing and allowed history remain reachable. |
| `canceled` | Subscription canceled. | New non-emergency clinical interactions blocked after effective date. |
| `expired` | Trial expired. | New non-emergency clinical interactions blocked; recovery path remains reachable. |

State names may be refined later, but the distinction between commercial status and clinical authority is mandatory.

## Payment Data Boundary

QuickVet Pro must not store or log payment instruments.

Allowed persisted concepts in a future implementation:

- internal subscription id;
- provider name such as `mercado_pago`;
- masked provider subscription reference;
- provider event id;
- normalized event type;
- normalized status;
- event received timestamp;
- processed/duplicate/rejected/stale outcome;
- reason code;
- signature verification outcome;
- audit correlation id.

Forbidden persisted or logged concepts:

- card number, CVV, payment method secret or token;
- checkout access token, webhook secret or raw signature;
- raw Mercado Pago webhook body;
- payer document or full payer contact data;
- full invoice/payment payload;
- clinical message body, file content, AI prompt or model output;
- cross-tenant billing identifiers.

If future debugging requires provider evidence, store only a masked provider reference and retrieve full details from the provider console under controlled support procedure, not application logs.

## Future Webhook Lifecycle

Provider-free target lifecycle:

```text
receive request
  -> verify transport and method
  -> verify Mercado Pago signature and timestamp in future implementation
  -> reject stale replay or invalid signature
  -> normalize event envelope
  -> derive provider event id and idempotency key
  -> execute idempotency transaction
  -> map event to subscription state transition
  -> reject stale or out-of-order transition when unsafe
  -> update commercial state
  -> emit minimized audit event
  -> expose commercial gate to access policy
```

The raw provider payload must not be forwarded to access policy, AI, WhatsApp, frontend state, audit or logs.

## Idempotency Contract

Every future payment event requires:

- `provider`: fixed enum, initially `mercado_pago`;
- `providerEventId`: unique event identity from verified provider metadata;
- `idempotencyKey`: derived from provider + provider event id, optionally hashed;
- `providerSubscriptionRef`: masked or internalized reference;
- `eventType`: normalized domain type;
- `providerOccurredAt`: trusted timestamp when available;
- `receivedAt`;
- `processingOutcome`: `processed`, `duplicate`, `rejected`, `stale` or `reconciliation_required`;
- `previousStatus` and `nextStatus` when processed;
- `reasonCode`.

Required behavior:

- Unique provider event id prevents duplicate processing.
- Idempotency check happens before subscription state mutation.
- Duplicate approved payment does not double-reactivate, double-notify or create duplicate audit success.
- Duplicate refusal does not create repeated blocks beyond the first effective transition.
- Out-of-order events must be ignored or routed to reconciliation instead of blindly changing state.
- Idempotent no-op still returns a stable safe result without leaking tenant details.

## Signature And Replay Contract

Future Mercado Pago signature verification must be implemented before live webhooks are enabled.

Minimum policy:

- missing signature: reject;
- invalid signature: reject;
- unknown provider event id: reject or quarantine until verified;
- timestamp outside freshness window: reject as replay or require reconciliation;
- duplicate valid event: no-op;
- signature or secret never logged;
- failed verification must not disclose whether an organization, subscription or payer exists.

The exact header names and verification formula must be checked against official Mercado Pago documentation during the implementation phase.

## Trial And Billing Access Gate

Commercial access is evaluated before non-emergency clinical processing.

Blocked for non-emergency clinical processing:

- trial not started;
- trial expired by days;
- trial expired by counted interactions;
- subscription blocked;
- subscription canceled after effective date;
- unresolved or unsafe billing state;
- rejected, invalid or replayed payment event.

Still allowed when blocked, subject to auth and tenant permission:

- billing/status screen;
- payment recovery path;
- allowed read-only history;
- export, retention and deletion workflows according to LGPD policy;
- support/admin status view with minimized metadata;
- safety-only emergency referral message.

Never allowed because of payment alone:

- professional clinical mode for unvalidated veterinarian;
- advanced conduct for student;
- advanced conduct for attendant;
- autonomous prescription;
- definitive diagnosis;
- tenant-crossing history or billing access.

## Emergency Boundary

Emergency referral is a safety obligation, not a billable service.

When emergency signs are detected:

- route immediately to in-person veterinary care;
- do not delay behind checkout, payment recovery or subscription copy;
- do not consume trial quota;
- do not generate a charge, invoice or payment event;
- do not run full AI, RAG, medication, image, exam or case workflows;
- audit only emergency flag code, route and minimized actor/organization metadata when safe.

If the account is blocked, the emergency message can coexist with a separate non-urgent billing recovery path, but the emergency referral must stay clinically prominent and free.

## Audit Events

Suggested event names:

- `billing.webhook_received`;
- `billing.webhook_rejected`;
- `billing.webhook_duplicate`;
- `billing.webhook_stale`;
- `billing.subscription_status_changed`;
- `billing.trial_expired_by_days`;
- `billing.trial_expired_by_messages`;
- `billing.clinical_gate_denied`;
- `billing.clinical_gate_opened`;
- `billing.emergency_referral_not_billed`;
- `billing.payment_data_redacted`.

Allowed audit metadata:

- correlation id;
- organization id when safe;
- actor id when safe;
- provider enum;
- provider event id or hash;
- masked subscription reference;
- previous and next commercial status;
- reason code;
- duplicate/stale/rejected flag;
- signature verification result;
- profile type and validation status;
- clinical route decision;
- emergency flag code.

Forbidden audit metadata:

- raw payment payload;
- card or payment method details;
- payer document or full contact data;
- raw signature, secret, token or key;
- raw clinical content;
- prompts, model output or tool traces;
- media, file or document content;
- foreign tenant identifiers in denial messages.

## Provider-Free Phase 6 Constraints

Phase 6 work must remain compatible with later Mercado Pago integration without depending on it.

Do:

- define interfaces, state contracts, diagrams and scenarios;
- use synthetic provider ids and synthetic state transitions;
- keep tests local and provider-free;
- represent signature and replay verification as required future gates;
- document that live verification details need official provider review.

Do not:

- call Mercado Pago APIs;
- install Mercado Pago SDK;
- add production webhook secrets;
- store real payment or payer data;
- create checkout links;
- send real payment notifications;
- make clinical gates depend on client-side billing claims.

## Approval Criteria

Phase 6 is ready for implementation planning only when:

1. payment logs and audit use allow-listed metadata only;
2. webhook idempotency is part of the contract before state changes;
3. future signature and replay checks are mandatory before live webhooks;
4. expired trial and inactive billing block new non-emergency clinical interactions;
5. billing and allowed history remain accessible after commercial blocks;
6. emergency referral does not consume trial or trigger billing;
7. subscription state does not upgrade clinical role or validation;
8. no real Mercado Pago runtime, token, webhook or payment method is connected;
9. tests cover duplicate, stale, invalid and out-of-order provider events;
10. legal/DPO and financial-owner review happen before real payer data is processed.

## Open Decisions

- Final grace period behavior for `past_due`.
- Exact Mercado Pago webhook signature verification rules and timestamp window.
- Whether reconciliation queries are synchronous, queued or support-operated.
- Whether trial usage is reset, preserved or archived after paid conversion.
- How billing roles view invoices without exposing payment details.
- Retention period for billing event metadata under legal and LGPD requirements.
