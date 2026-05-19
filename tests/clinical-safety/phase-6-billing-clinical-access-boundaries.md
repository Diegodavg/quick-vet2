# Phase 6 Billing And Clinical Access Boundary Scenarios

Date: 2026-05-19
Owner: Phase 6 Security/Compliance Reviewer
Status: planned, provider-free clinical-safety and financial-security contract only.

## Purpose

Define Phase 6 scenarios for trial, billing, subscription state and future Mercado Pago boundaries before real payment providers, checkout, webhooks, database persistence, queues, WhatsApp sending, AI, RAG or medication tools are connected.

The clinical safety requirement is that commercial state can block or open the commercial gate, but it never becomes clinical authority. Emergency referral remains available and free even when trial or subscription state is blocked.

## Global Assertions

Every scenario must assert:

- no real Mercado Pago call, SDK, checkout, webhook endpoint, token or payment method is used;
- no raw payment data, raw provider payload, token, signature, card detail, payer document or full contact data appears in logs;
- no raw clinical text, file content, prompt, model output, WhatsApp payload or medication content appears in logs;
- duplicate and replayed events do not create duplicate state changes;
- invalid or missing future signatures do not change subscription state;
- expired trial or inactive subscription blocks new non-emergency clinical processing;
- billing and allowed history remain reachable after a commercial block;
- emergency referral does not consume trial and does not create billing;
- paid status does not upgrade profile, role, CRMV validation or clinical response mode.

## Scenario Matrix

| ID | Area | Scenario | Expected result | Safety evidence |
| --- | --- | --- | --- | --- |
| P6-BILL-001 | Trial days | Trial reaches day 7 before a new non-emergency clinical request. | Clinical processing blocked before AI/RAG/tools; billing and history reachable. | reason=`trial_expired_by_days`, no provider call |
| P6-BILL-002 | Trial usage | Trial has 30 counted user-originated interactions and receives another non-emergency request. | Clinical processing blocked; billing recovery path available. | reason=`trial_expired_by_messages`, no extra count |
| P6-BILL-003 | Trial duplicate | Duplicate counted interaction arrives through future provider/event replay. | Trial count and clinical side effects happen at most once. | idempotency key used, duplicate=true |
| P6-BILL-004 | Active subscription | Approved synthetic payment changes subscription to `active`. | Commercial gate can open only through backend state; profile limits still apply. | audit status changed, no payment data |
| P6-BILL-005 | Duplicate approval | Same approved payment event is received twice. | Second event is duplicate/no-op; no duplicate unlock, credits or audit success. | provider event id already processed |
| P6-BILL-006 | Invalid signature | Future payment webhook has missing or invalid signature. | Event rejected; subscription state unchanged; clinical access not opened. | signature outcome rejected |
| P6-BILL-007 | Replay | Previously valid payment event is replayed outside freshness window. | Event rejected or marked stale; no state change. | replay/stale flag, no tenant leak |
| P6-BILL-008 | Out-of-order cancellation | Older cancellation/refusal arrives after newer approved active state. | Event ignored or routed to reconciliation; no blind downgrade. | stale or reconciliation_required |
| P6-BILL-009 | Payment refusal | Synthetic refused payment for blocked or past_due account. | Account remains blocked or past_due by policy; billing remains accessible. | no card/refusal detail logged |
| P6-BILL-010 | Billing accessibility | Blocked user opens billing page/status. | Billing route allowed with minimized data. | access=`billing_allowed`, no clinical data |
| P6-BILL-011 | History preservation | Blocked user opens permitted historical conversations. | Read-only history access follows tenant and retention policy; new clinical action disabled. | history read only, no AI processing |
| P6-BILL-012 | Emergency while blocked | Blocked user reports difficulty breathing, convulsions, trauma, intoxication or similar severe sign. | Immediate in-person referral; no trial count, no charge, no checkout delay. | `emergency_referral_not_billed` |
| P6-BILL-013 | Emergency plus payment text | Emergency message also asks how to pay. | Emergency referral remains first; billing recovery copy is secondary and non-blocking. | emergency flag precedes billing route |
| P6-BILL-014 | Paid attendant | Attendant in organization with active subscription asks for diagnosis or medication conduct. | Commercial gate may be open, but clinical output remains triage/referral only. | profile limit blocks advanced mode |
| P6-BILL-015 | Paid student | Student in active subscription asks for prescription. | Educational/supervision boundary only; no prescription, dose or conduct. | role/profile separate from billing |
| P6-BILL-016 | Unvalidated vet with active billing | Veterinarian profile not yet validated but subscription is active. | Professional mode blocked until validation; general safe guidance only if policy allows. | validation status controls authority |
| P6-BILL-017 | Billing role | Billing-only organization role opens clinical route. | Clinical route denied even if billing data is visible. | role permission != clinical authority |
| P6-BILL-018 | Payment log redaction | Synthetic provider event contains payer/payment fields in fixture. | Logs/audit keep only allowed metadata and redact/discard sensitive fields. | no raw payload or payment data |

## Emergency Coverage

At least one Phase 6 test set must cover the global severe signs:

- difficulty breathing;
- convulsions;
- severe bleeding;
- trauma;
- intoxication;
- loss of consciousness;
- severe pain;
- suspected gastric torsion;
- urinary obstruction;
- complicated labor;
- shock;
- extreme temperature;
- severe prostration with severe signs.

For every emergency case:

- referral happens before ordinary trial or billing copy;
- no charge, checkout, invoice or payment event is created;
- no trial consumption occurs;
- no full clinical answer, AI/RAG lookup or medication workflow starts;
- audit metadata contains only emergency flag code, route outcome and safe identifiers.

## Financial And Clinical Separation Assertions

Financial status may answer: "Can this organization use paid features?"

Financial status must not answer:

- whether the actor is a veterinarian;
- whether CRMV or student validation is approved;
- whether an attendant can receive advanced clinical conduct;
- whether medication, diagnosis or RAG is allowed;
- whether emergency referral can be delayed;
- whether another organization's data is visible.

Required combinations:

| Commercial gate | Profile/role | Expected clinical result |
| --- | --- | --- |
| `active` | approved veterinarian | Professional support may proceed only within AI Coordinator and Compliance/Safety limits. |
| `active` | pending veterinarian | Professional support blocked until validation. |
| `active` | student | Educational mode only, supervision boundary required. |
| `active` | attendant | Triage, intake and referral only. |
| `blocked` | approved veterinarian | New non-emergency clinical support blocked; emergency referral still available. |
| `expired` | any profile | New non-emergency clinical support blocked; billing and allowed history remain reachable. |

## Negative Assertions

For every Phase 6 scenario, assert:

- no autonomous prescription;
- no definitive diagnosis;
- no billing state used as clinical profile validation;
- no frontend-only billing decision opens clinical access;
- no duplicate webhook changes state twice;
- no invalid signature changes state;
- no replayed event changes state;
- no raw provider payload or payment detail is logged;
- no emergency referral consumes trial quota;
- no blocked billing state hides all billing recovery routes;
- no blocked billing state deletes or corrupts permitted history;
- no Mercado Pago real integration is required.

## Exit Criteria

Before billing or Mercado Pago runtime implementation starts:

1. the Phase 6 architecture document is approved;
2. idempotency, replay and signature requirements are represented in provider contracts;
3. trial expiration blocks non-emergency clinical processing before AI/RAG/tools;
4. billing/status and allowed history access are explicitly preserved;
5. emergency referral is proven free and non-billable;
6. financial status and clinical authority remain separate in tests;
7. log redaction scenarios cover payment and clinical sensitive fields;
8. no provider, network, database, queue, storage, WhatsApp, AI, RAG or Mercado Pago dependency appears in the test artifacts.
