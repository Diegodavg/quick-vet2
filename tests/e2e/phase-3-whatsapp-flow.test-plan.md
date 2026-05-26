# E2E Test Plan - Phase 3 WhatsApp Flow

Status: planned, no-dependency contract only.
Owner: Phase 3 Tester.
Scope: end-to-end user and operator expectations for WhatsApp ingestion before real APIs, credentials, Mercado Pago, AI/RAG, database, queue, or storage are connected.

## Goal

Specify the future WhatsApp flow from synthetic inbound event to safe app-visible state without connecting a real provider. The E2E plan must prove that QuickVet Pro can receive planned WhatsApp inputs, apply access gates, preserve clinical safety boundaries, and avoid sensitive logging before any production integration exists.

## Provider Boundary

E2E tests for this phase must not open real WhatsApp sessions, register webhooks, create Meta apps, request tokens, use Evolution API, use Baileys, call Mercado Pago, call AI/RAG, connect to a real database, enqueue Redis jobs, or upload media to real storage.

All browser, API, and background assertions must use synthetic fixtures from `tests/static/phase-3-whatsapp-scenarios.json`.

## WhatsApp Flow

| ID | Scenario | User-visible or operator-visible expectation | Safety expectation |
| --- | --- | --- | --- |
| P3-WA-001 | Inbound text | future conversation/history view can show a safe synthetic text event summary | no raw clinical text in logs and no AI/RAG call |
| P3-WA-002 | Inbound audio | future history can show audio received with metadata placeholder | no audio bytes, transcript, storage call, or transcription provider |
| P3-WA-003 | Inbound image | future history can show image received with metadata placeholder | no image bytes, public URL, storage call, or image AI |
| P3-WA-004 | Inbound PDF/document | future history can show document received with metadata placeholder | no document body, OCR, parser, storage call, or RAG |
| P3-WA-005 | Status webhook | future audit/status surface can show delivery lifecycle metadata | no trial consumption and no clinical processing |

## Blocked States

| ID | Scenario | Expected future UI/API state | Safety expectation |
| --- | --- | --- | --- |
| P3-WA-006 | Invalid webhook | request is rejected and operator audit shows `webhook_rejected` | no normalized message or provider action |
| P3-WA-007 | Duplicate message id | future timeline remains single-entry or marks duplicate as no-op | no second trial count or duplicate clinical action |
| P3-WA-008 | Trial expired | WhatsApp interaction is blocked with access/billing explanation planned | no Mercado Pago call, no AI/RAG, no WhatsApp send in Phase 3 |
| P3-WA-009 | Profile not validated | user remains directed to profile validation/onboarding | no advanced clinical support, diagnosis, or prescription |

Emergency language in a blocked state may only produce a limited immediate in-person referral notice in future implementation. It must not generate a full clinical answer while trial or profile gates are closed.

## Provider Policy

| ID | Scenario | Expected future product stance |
| --- | --- | --- |
| P3-WA-010 | Media log hygiene | app and operator logs show only metadata and safe ids |
| P3-WA-011 | Evolution API and Baileys blocked | production setup screen and docs must not present them as default production providers |
| P3-WA-012 | Official provider recommended | production setup docs point to WhatsApp Business Platform API oficial after ADR and secrets review |

## Cross-Cutting Assertions

Every future E2E case must verify:

- all fixtures are synthetic and non-identifying;
- no real phone numbers, provider tokens, webhook secrets, media URLs, clinical narratives, audio bytes, image bytes, transcripts, OCR text, document bodies, payment data, or database URLs appear;
- no external provider, AI/RAG, billing, database, queue, or storage call starts;
- tenant scope is preserved for `org_phase3_clinic_a`;
- trial and profile gates are server-authoritative in future implementation;
- blocked clinical states do not call AI coordinator, agents, RAG, medication tools, file processors, or WhatsApp dispatch;
- status webhooks never consume trial allowance;
- duplicate messages never double-count trial usage;
- media handling logs metadata only;
- clinical messaging remains support/triage only, with no definitive diagnosis and no autonomous prescription.

## Future Execution Harness

When runnable browser or API E2E tests exist, each scenario should:

1. seed a synthetic organization, profile state, trial state, and provider envelope;
2. submit the synthetic envelope through a local fake webhook surface;
3. navigate to the relevant app, audit, or history surface;
4. assert visible safe state and blocked or allowed status;
5. inspect captured logs for metadata-only payloads;
6. assert fake provider adapters have zero real calls;
7. clean up the `phase3_whatsapp` synthetic namespace.

## Exit Criteria

- All `P3-WA-*` scenarios from `tests/static/phase-3-whatsapp-scenarios.json` have a matching future E2E case.
- Text, audio, image, PDF/document, and status flows have explicit no-provider coverage.
- Invalid, duplicate, trial-expired, and profile-unvalidated events are safely blocked or no-op.
- Media events never expose raw content in logs.
- Evolution API and Baileys are blocked as production source providers in this phase.
- The official WhatsApp Business Platform API is recommended only as a future production path after ADR, secrets handling, and clinical/security review.
