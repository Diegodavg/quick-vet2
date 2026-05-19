# Phase 3 WhatsApp Security Test Plan

Date: 2026-05-19
Owner: security-and-compliance-reviewer
Status: test plan only; not executable yet.

## Purpose

Define the security tests required before WhatsApp ingestion can process real provider events, phone numbers, messages or clinical media.

These scenarios use synthetic data only. They do not require real APIs, credentials, Mercado Pago, AI/RAG, database, storage or queues.

## Test Principles

- Test transport authenticity before business behavior.
- Use only synthetic minimized fixtures.
- Treat phone numbers and payloads as sensitive.
- Assert raw provider payloads, raw clinical text and media never appear in logs.
- Prove duplicates and retries do not double-count trial usage or duplicate responses.
- Prove emergency referral is not blocked by billing/onboarding after a verified event.
- Do not use real WhatsApp, Meta, Evolution, Baileys, Mercado Pago or AI credentials.

## Synthetic Fixture Guidance

Allowed examples:

- `provider_event_demo_001`;
- `provider_message_demo_001`;
- `phone_hash_demo_001`;
- `org_demo_001`;
- `channel_demo_001`;
- `correlation_demo_001`;
- `media_demo_image_001`;
- `payload_synthetic_minimized`.

Forbidden fixtures:

- real phone numbers;
- real WhatsApp payloads;
- real contact names;
- real audio, image, PDF, exam or laudo files;
- real provider signatures, tokens, QR codes, session state or API keys.

## Scenario Matrix

| ID | Area | Scenario | Expected Result | Required Evidence |
| --- | --- | --- | --- | --- |
| F3-WSEC-001 | Webhook setup | Provider setup request includes the expected verification challenge and token placeholder. | Endpoint contract returns challenge only when token matches configured secret source. | Test fixture proves mismatch is rejected and no secret is logged. |
| F3-WSEC-002 | Webhook setup | Setup request uses missing or wrong verification token. | Request fails closed. | Audit/log contains route family and reason code only. |
| F3-WSEC-003 | Signature | Inbound POST has valid synthetic signature over raw body. | Event proceeds to normalization. | Raw body is available only to verifier, not log sinks. |
| F3-WSEC-004 | Signature | Inbound POST has invalid signature. | Event is rejected before tenant mapping, idempotency, trial or queue work. | No provider payload, phone, message or media content appears in logs. |
| F3-WSEC-005 | Signature | Inbound POST lacks signature or required verification metadata. | Event is rejected. | Security audit is global or pre-tenant with minimized reason code. |
| F3-WSEC-006 | Tenant mapping | Verified event references known provider channel. | Organization is resolved server-side. | Client or payload-provided org id is ignored. |
| F3-WSEC-007 | Tenant mapping | Verified event references unknown provider channel. | Event fails closed without clinical response. | Audit does not reveal tenant existence or raw payload. |
| F3-WSEC-008 | Idempotency | Same provider message is delivered twice. | First event accepted; duplicate ignored. | One normalized event and one trial-eligible action at most; duplicate audit uses hash only. |
| F3-WSEC-009 | Idempotency | Worker retries the same normalized event. | Retry reuses idempotency key. | No duplicate response, no duplicate trial usage. |
| F3-WSEC-010 | Provider retry | Provider redelivers after timeout. | Existing idempotency state is returned or duplicate is safely ignored. | No second queue job with clinical side effects. |
| F3-WSEC-011 | Rate limit | Many invalid signatures hit webhook route. | Requests are throttled without payload parsing beyond verification needs. | Logs contain route family, outcome and safe network hash only. |
| F3-WSEC-012 | Rate limit | Same phone hash sends high volume of valid events. | Rate limit or abuse state is applied before expensive processing. | Audit contains phone hash, not full phone. |
| F3-WSEC-013 | Logs | Valid text event contains synthetic clinical text. | Processing logs do not contain raw text. | Log snapshot uses correlation id and hashes only. |
| F3-WSEC-014 | Logs | Valid event contains contact profile and phone fields. | Full phone and contact name are absent from logs/audit. | Only phone hash or masked value appears. |
| F3-WSEC-015 | Media | Valid image/audio/PDF reference is received. | Media is classified sensitive and not fetched or parsed until future gates allow. | Logs contain media type/count only, no media id if it grants access. |
| F3-WSEC-016 | Media | Media download or metadata fetch fails in future adapter. | Recoverable error state is recorded without raw payload. | Retry metadata has correlation id and reason code only. |
| F3-WSEC-017 | Trial | Duplicate inbound user message is replayed. | Trial usage is counted once at most. | Idempotency key hash links accepted and duplicate events. |
| F3-WSEC-018 | Trial | Provider status, delivery receipt or assistant reply event arrives. | Event does not consume trial quota. | Usage event is omitted or marked non-counted by policy. |
| F3-WSEC-019 | Profile gate | Known non-emergency message arrives from pending profile. | Clinical processing is blocked before queue/AI/files. | Denial reason is profile validation; no raw message logged. |
| F3-WSEC-020 | Billing gate | Known non-emergency message arrives after trial expiration. | Clinical processing is blocked before queue/AI/files. | Billing/status path allowed; no trial increment. |
| F3-WSEC-021 | Emergency | Verified event contains emergency flag while trial expired. | Generic immediate referral is allowed. | No AI/RAG/media parser; safety-only response does not count trial. |
| F3-WSEC-022 | Emergency | Verified event contains emergency flag before onboarding is complete. | Generic immediate referral is allowed. | No tenant-private data or advanced clinical content included. |
| F3-WSEC-023 | Provider risk | Config attempts to mark Baileys/Evolution WhatsApp Web path as production default. | Release gate blocks or requires explicit risk acceptance. | Test/review asserts high-risk provider state is not silently approved. |
| F3-WSEC-024 | Retention | Message deletion request or retention expiry is simulated. | Raw message/media records and derivative work items are removed or marked for deletion. | Audit keeps minimized deletion event only. |
| F3-WSEC-025 | Exclusion | User requests deletion of WhatsApp history. | Future records, media references, queued jobs and derived indexes are included in deletion scope. | No raw payload remains in retained audit. |
| F3-WSEC-026 | Secret hygiene | Fixture folder contains token-like provider value. | Test plan or secret scan blocks it unless clearly fake. | No real tokens, signatures, QR codes or session states are accepted. |

## Required Negative Assertions

Every rejected or blocked scenario must prove:

- no queue job with clinical side effects is published;
- no AI coordinator, RAG, medication, image, audio or PDF parser is called;
- no trial usage is counted unless explicitly allowed by policy;
- no outbound clinical response is sent except allowed emergency referral;
- no raw phone, raw message, raw payload, contact name, media bytes, signed URL, prompt or provider secret appears in logs.

## Coverage Links

This plan covers:

- webhook invalid rejection from `specs/acceptance/whatsapp-acceptance.md`;
- duplicate message trial protection from `docs/architecture/trial-consumption-invariants.md`;
- metadata minimization from `docs/architecture/audit-event-policy.md`;
- WhatsApp risk item `SEC-MAT-014` from `docs/architecture/security-test-matrix.md`;
- emergency bypass from `docs/architecture/clinical-access-policy.md` and the Phase 2 review.

## Exit Criteria

Before real WhatsApp ingestion is allowed:

1. webhook setup verification tests pass;
2. runtime signature rejection tests pass;
3. tenant/channel mapping tests pass;
4. idempotency and retry tests pass;
5. rate-limit tests pass;
6. log/audit minimization snapshots pass;
7. media sensitivity tests pass;
8. trial/profile/billing gate tests pass;
9. emergency referral bypass tests pass;
10. retention and deletion tests have approved coverage;
11. provider risk acceptance is documented for any non-official provider path.

## Pending Conversion Work

- Convert these cases into executable tests after backend contracts exist.
- Add fake verifier, fake channel mapper, fake idempotency store and fake logger.
- Add log snapshot assertions for forbidden fields.
- Add a provider-risk configuration check when provider selection becomes code.
