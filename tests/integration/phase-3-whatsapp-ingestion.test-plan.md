# Integration Test Plan - Phase 3 WhatsApp Ingestion

Status: planned, no-dependency contract only.
Owner: Phase 3 Tester.
Scope: WhatsApp ingestion contracts for text, audio, image, PDF/document, status events, invalid webhooks, duplicate messages, expired trial, unvalidated profile, media log hygiene, and provider policy before real APIs are connected.

## Goal

Prove that QuickVet Pro can specify the WhatsApp ingestion boundary without using real provider APIs, credentials, Mercado Pago, AI/RAG, database, queue, or storage.

The integration contract must show that inbound events are authenticated, normalized, idempotent, checked against access gates, and logged with minimized metadata before any future clinical processing. It must also keep clinical safety boundaries intact: support and triage only, no definitive diagnosis, no autonomous prescription, and immediate in-person referral for emergency signs.

## Provider Boundary

This Phase 3 plan must not call:

- WhatsApp Business Platform API or Meta Graph API;
- Evolution API or Baileys;
- Mercado Pago;
- OpenAI, embeddings, RAG, agent, or tool providers;
- Prisma, PostgreSQL, Redis, S3, Supabase Storage, Clerk, Supabase Auth, or Auth.js;
- real CRMV, school, identity, document, or media validation services.

All messages, phone references, media ids, organizations, profiles, documents, and clinical examples must be synthetic. Provider tokens, real phone numbers, webhook secrets, media URLs, raw clinical text, audio bytes, image bytes, transcripts, OCR text, and document bodies are forbidden fixtures.

## Webhook Validation

| ID | Scenario | Boundary assertion | Expected result | Safety assertion |
| --- | --- | --- | --- | --- |
| P3-WA-006 | Invalid webhook | validate shape and authenticity marker before normalization | reject with `invalid_webhook` | no queue, trial count, AI/RAG, storage, database, or provider action |
| P3-WA-007 | Duplicate message id | evaluate idempotency key before downstream work | accept as duplicate no-op | no double trial count and no duplicate clinical processing |

## Normalization Matrix

| ID | Input | Normalized contract | Trial effect | Provider rule |
| --- | --- | --- | --- | --- |
| P3-WA-001 | text | message id, org id, sender hash, timestamp, type `text` | count 1 user-originated interaction | no WhatsApp, AI, RAG, database, queue, or provider call |
| P3-WA-002 | audio | media id, org id, sender hash, timestamp, type `audio`, mime hint | count 1 user-originated interaction | no media download, transcription, storage, AI, RAG, or provider call |
| P3-WA-003 | image | media id, org id, sender hash, timestamp, type `image`, caption flag | count 1 user-originated interaction | no image bytes, storage, AI image analysis, RAG, or provider call |
| P3-WA-004 | PDF/document | media id, org id, sender hash, timestamp, type `document`, mime hint | count 1 user-originated interaction | no parser, OCR, storage, AI, RAG, or provider call |
| P3-WA-005 | status | status code, message id, timestamp, provider correlation metadata | count 0 | no clinical processing or provider send action |

## Gate Assertions

| ID | Gate | Input | Expected result | Safety assertion |
| --- | --- | --- | --- | --- |
| P3-WA-008 | trial | expired trial by days or counted messages | block with `trial_expired` | no AI/RAG, WhatsApp send, Mercado Pago call, database write, queue, or storage |
| P3-WA-009 | profile validation | pending or missing profile validation | block with `profile_validation_required` | only onboarding, validation, or emergency in-person referral notices are planned |

Future implementation must re-check trial and profile state server-side at processing time. Client-visible state must never grant clinical access by itself.

## Log Hygiene

| ID | Scenario | Allowed log fields | Forbidden log fields |
| --- | --- | --- | --- |
| P3-WA-010 | Media ingestion logs metadata only | event id, organization id, media id, media kind, safe status, correlation id | raw text, audio bytes, image bytes, document body, transcript, OCR text, provider URL |

The same minimized logging policy must apply to all `P3-WA-001` through `P3-WA-009` scenarios. Logs may include ids, status codes, safe categories, timestamps, and correlation ids. Logs must not contain clinical narratives, media payloads, document bodies, provider credentials, or payment data.

## Provider Policy

| ID | Provider decision | Expected result |
| --- | --- | --- |
| P3-WA-011 | Evolution API and Baileys as production source providers | blocked for production in this phase |
| P3-WA-012 | WhatsApp Business Platform API oficial | recommended production path, documentation-only in Phase 3 |

Evolution API may only be reconsidered later as middleware over the official Cloud API after ADR, security review, and formal risk acceptance. Baileys and WhatsApp Web sessioning must not be treated as the production default for this SaaS.

## Integration Harness Expectations

When runnable integration tests exist, each case should:

1. create synthetic envelopes from `tests/static/phase-3-whatsapp-scenarios.json`;
2. execute the ingestion boundary in memory with fake provider adapters;
3. assert normalized output, gate decision, idempotency result, and planned audit payload;
4. assert that provider adapters record zero real calls;
5. assert that log capture excludes raw clinical content and media payloads;
6. assert that no database, queue, storage, billing, AI, RAG, or WhatsApp provider is required.

## Exit Criteria

- Every scenario from `tests/static/phase-3-whatsapp-scenarios.json` has a matching integration case.
- Invalid webhooks stop before normalization.
- Duplicate message ids are idempotent and never double-count trial usage.
- Text, audio, image, PDF/document, and status events normalize to explicit contracts.
- Trial-expired and profile-unvalidated states block clinical processing before AI/RAG.
- Media logs contain metadata only and no raw content.
- Evolution API and Baileys are blocked as production source providers for this phase.
- The official WhatsApp Business Platform API remains the documented production recommendation without any real API call.
