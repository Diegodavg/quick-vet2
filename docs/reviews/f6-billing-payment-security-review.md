# F6 Billing, Trial And Payment Security Review

Date: 2026-05-19
Reviewer: security-compliance-reviewer
Scope: Phase 6 billing, trial, subscription state and future Mercado Pago boundary in provider-free mode. Documentation and test-plan scope only; no real Mercado Pago account, checkout, SDK, webhook, token or payment method is approved by this review.
Status: review artifact only; approves security direction and required controls, not live payment processing.

## Sources Reviewed

- `AGENTS.md`
- `src/modules/billing/AGENTS.md`
- `docs/architecture/payments-mercado-pago.md`
- `docs/architecture/trial-consumption-invariants.md`
- `docs/architecture/clinical-access-policy.md`
- `docs/architecture/audit-event-policy.md`
- `docs/architecture/security-and-compliance.md`
- `docs/architecture/threat-model.md`
- `docs/architecture/data-retention-policy.md`
- `docs/reviews/f5-rag-pharmacovet-safety-review.md`
- `specs/features/billing.md`
- `specs/features/trial.md`
- `specs/acceptance/billing-acceptance.md`
- `specs/acceptance/trial-acceptance.md`
- `specs/acceptance/security-compliance-acceptance.md`
- `specs/acceptance/prisma-schema-contract-acceptance.md`
- `tests/clinical-safety/trial-cases.md`
- `package.json`

## Executive Review

Phase 6 may define billing, trial conversion, subscription state, recovery screens and a future Mercado Pago adapter only as provider-free contracts. The current repository posture is aligned with that: billing docs exist, the billing module has only governance instructions, and `package.json` does not include a Mercado Pago SDK.

The billing boundary is financial authorization, not clinical authority. A paid or active subscription can open the commercial gate, but it must not create veterinarian privileges, bypass profile validation, override the AI Coordinator, weaken emergency referral, unlock autonomous prescription or suppress clinical disclaimers.

The most important Phase 6 risks are raw payment data in logs, duplicate or replayed webhooks changing subscription state twice, invalid future webhook signatures activating access, expired trials starting clinical processing, billing blocks hiding history or payment recovery, and emergency cases being counted, billed or delayed by commercial copy.

## Findings

| ID | Severity | Area | Finding | Required Control |
| --- | --- | --- | --- | --- |
| F6-BILL-SEC-001 | Critical | Payment data logging | Payment details, raw provider payloads, tokens, signatures, card data or checkout secrets could leak through debug logs and audit. | Logs and audit must use allow-listed metadata only; no raw Mercado Pago payload, card/payment method detail, secret, token, signature, payer document or full personal identifier. |
| F6-BILL-SEC-002 | Critical | Webhook idempotency | Duplicate provider callbacks can double-activate, double-count recovery, reopen canceled accounts or create inconsistent audit. | Future webhook handling must require a unique provider event id/idempotency key and process each event once inside a transaction. |
| F6-BILL-SEC-003 | Critical | Replay and signature | A replayed or forged payment event could activate clinical access. | Future implementation must verify Mercado Pago signature/timestamp before normalization; stale timestamps, unknown event ids and invalid signatures fail closed without state change. |
| F6-BILL-SEC-004 | Critical | Trial expiration | Expired trial or inactive subscription could still reach AI, RAG, WhatsApp replies or medication tools. | Non-emergency clinical processing must be blocked before AI/RAG/tools/files/queues when trial or subscription gate denies access. |
| F6-BILL-SEC-005 | High | Emergency billing | Emergency referral could be treated as a billable interaction or delayed behind payment recovery. | Safety-only emergency referral remains available and free; it must not consume trial, trigger checkout, start clinical answer generation or create a payment event. |
| F6-BILL-SEC-006 | High | Billing accessibility | A blocked user still needs billing and recovery access. | Billing/status/recovery screens remain reachable for blocked, expired, past_due and canceled states, subject to tenant membership and safe auth. |
| F6-BILL-SEC-007 | High | History preservation | Blocking new clinical interactions can accidentally hide records required for continuity, audit or LGPD access rights. | Allowed history remains preserved and reachable read-only according to retention, tenant permission and data minimization policy. |
| F6-BILL-SEC-008 | High | Clinical authority | Paid status may be misread as professional authority. | Clinical profile type, validation status and role permissions remain separate from subscription/trial status. Payment never upgrades attendant, student, owner, admin or billing roles into veterinarian authority. |
| F6-BILL-SEC-009 | High | Out-of-order events | Older approval, cancellation or past_due events can arrive after newer state. | Subscription transitions need event time, provider sequence/reconciliation status and monotonic state rules. Stale events audit as ignored or require reconciliation. |
| F6-BILL-SEC-010 | Medium | Frontend-only gates | Static UI can show blocked state but cannot enforce it. | Backend access policy must be source of truth for clinical entry, WhatsApp processing, AI/RAG routing and billing state. |
| F6-BILL-SEC-011 | Medium | Provider coupling | Real Mercado Pago calls could enter before contracts and tests are approved. | Phase 6 remains provider-free: no SDK, token, checkout, webhook endpoint, production account setup or live provider call. |
| F6-BILL-SEC-012 | Medium | Audit over-collection | Financial debugging can collect more than necessary. | Audit only material state transitions, denied attempts and security events with minimized metadata and reason codes. |

## Required Guardrails

### Payment Data And Logs

Allowed metadata:

- correlation id;
- organization id when safely resolved;
- actor id when safely resolved;
- subscription id or provider subscription reference when masked or internal;
- provider event id;
- idempotency key hash;
- event type;
- previous and next subscription status;
- reason code;
- signature verification outcome;
- replay/stale/duplicate flags;
- processed timestamp;
- clinical access decision outcome.

Forbidden metadata:

- card data;
- payment method details;
- CVV, token, checkout preference secret, access token or private key;
- raw Mercado Pago webhook payload;
- raw signature or webhook secret;
- payer document, full phone, full email or full address;
- full provider customer profile;
- raw clinical text, prompts, files, audio, image, PDF, exam or WhatsApp payload;
- internal AI traces, source chunks or medication content.

### Idempotency And Replay Resistance

- Future payment webhooks must derive a stable idempotency key from trusted provider event identity.
- Idempotency must run before state mutation, access unlock, audit side effect that implies success, queue publication or notification.
- Duplicate events must return a safe duplicate/no-op result and must not add trial credits, reopen access twice or create duplicate clinical enablement.
- Replay protection must check signature validity, timestamp freshness and whether the provider event was already processed.
- Invalid signatures, missing signatures and stale replay attempts must not be stored as accepted events and must not reveal tenant or subscription existence.

### Trial And Clinical Access

- Trial ends at the first of 7 days or 30 counted user-originated interactions/files, unless a later approved ADR changes the policy.
- Expired trial, blocked subscription, canceled subscription or unresolved billing status blocks new non-emergency clinical interactions.
- Billing, account status, payment recovery and allowed read-only history remain reachable after a block.
- A paid subscription opens only the commercial gate. Profile validation and clinical role limits still decide what kind of support is allowed.
- Emergency referral happens before ordinary commercial gating and must not be counted as trial usage or converted into a charge.

### Provider-Free Boundary

Phase 6 is not approved to:

- install or import a real Mercado Pago SDK;
- create production checkout or recurring subscription sessions;
- expose a public payment webhook endpoint;
- store real card, payer or payment-method data;
- use production provider tokens or webhook secrets;
- reconcile against live Mercado Pago APIs;
- send real payment notifications.

## Go/No-Go Position

Go for Phase 6 documentation, contracts, provider-free state machine planning, audit policy and safety scenarios.

No-go for:

- live Mercado Pago integration;
- real payment method capture;
- real checkout or subscription creation;
- production webhook processing;
- raw provider payload storage;
- clinical access unlock without idempotent backend state;
- billing logic that changes clinical authority;
- emergency referral that consumes trial or triggers billing.

## Pending Risks

- No executable Phase 6 billing module was reviewed in this task.
- No database transaction or unique constraint proves provider event idempotency yet.
- Future Mercado Pago signature verification details still require official-provider review before implementation.
- Out-of-order event reconciliation policy is not executable yet.
- Billing UI is static and cannot enforce server-side gates by itself.
- Legal/DPO review is still required before real payer data, invoices or retention rules go live.
