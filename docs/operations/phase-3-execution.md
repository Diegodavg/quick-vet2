# Phase 3 Execution - WhatsApp Ingestion Planning

## Objective

Plan the WhatsApp ingestion layer for QuickVet Pro without connecting real APIs, using credentials, configuring Mercado Pago, calling AI/RAG, or using a real database.

Phase 3 prepares the boundary for receiving provider events from WhatsApp, normalizing text, audio, image and PDF/document inputs, applying safety gates, handing media to the future files module, and producing audit-safe operational signals.

This phase remains architecture/planning only. It must not implement product behavior in `src`, scripts, package metadata or tests.

## Product and Clinical Boundary

QuickVet Pro supports veterinary reasoning, triage and evidence consultation. It does not replace in-person veterinary care, does not produce definitive diagnosis and does not prescribe autonomously.

WhatsApp ingestion must never bypass:

- organization and tenant scope;
- accepted terms, privacy and clinical disclaimer;
- profile validation or profile-specific limits;
- trial or future subscription gates;
- emergency escalation rules;
- audit and LGPD minimization.

Inbound events are allowed to reach AI only in a later phase and only after the Coordinator AI and Compliance/Safety Agent boundaries exist.

## Non-Goals

Phase 3 must not:

- connect WhatsApp Business Platform API, Evolution API, Baileys or any live provider;
- create or store real access tokens, app secrets, webhook secrets or phone-number credentials;
- configure Mercado Pago, subscriptions or billing webhooks;
- call LLMs, embeddings, vector databases, RAG or clinical agents;
- download, parse, transcribe, OCR or classify real media;
- create database migrations, tables or persistent idempotency stores;
- process real clinical text, exams, images, audios or PDFs;
- add executable product code, package scripts or automated tests outside the approved follow-up scope;
- send WhatsApp replies to real users.

## Provider Boundary

The ingestion design should isolate provider-specific details behind a WhatsApp provider boundary.

Recommended conceptual layers:

1. Provider webhook adapter receives a provider envelope.
2. Signature and source verification validates authenticity before parsing clinical content.
3. Idempotency guard reserves the provider event/message key.
4. Normalizer maps the envelope to a provider-neutral inbound event.
5. Tenant/user resolver maps sender and phone-number context to organization and user profile.
6. Gate evaluator checks organization, consent, profile validation and trial/subscription state.
7. Media handoff sends media descriptors to the files boundary.
8. Audit logger records only minimal metadata and state transitions.
9. Future queue publisher emits an internal job only when gates allow it.

Provider-specific fields such as phone number id, WABA id, provider message id, provider media id and webhook version should stay outside clinical domain rules.

## Inbound Event Lifecycle

### Common Lifecycle

Every inbound event follows the same high-level lifecycle:

1. Receive provider envelope.
2. Reject missing or malformed headers before reading payload details.
3. Verify signature/source using a future secret provider, with no real secret in Phase 3.
4. Extract event identity: provider, account/phone-number scope, message id, sender id, timestamp and delivery type.
5. Build idempotency key from stable provider identifiers.
6. If duplicate, return a recoverable duplicate disposition and do not consume trial again.
7. Normalize event type and safe metadata.
8. Resolve tenant and profile context from sender and channel mapping.
9. Apply gates before any AI, RAG, transcription, OCR or clinical processing.
10. For media, create a media handoff request to `files` and keep content processing out of WhatsApp.
11. Write audit-safe events with no raw clinical text, media bytes, document contents, secrets or full identifiers.
12. Publish a future queue job only when the event is authentic, non-duplicate and allowed by gates.
13. Return provider acknowledgement or internal disposition without producing a clinical answer.

### Text Event

Text events should normalize:

- provider message id;
- sender handle hash or masked sender;
- organization/tenant candidate;
- timestamp;
- text content reference or transient text payload;
- language hint if provided by the provider;
- message context/reply reference if present.

Rules:

- signature, idempotency and gates happen before AI;
- raw text must not be written to logs;
- trial consumption happens once for the first accepted user-originated text event;
- duplicate retries do not consume trial;
- blocked users receive only a future operational disposition, not clinical processing.

### Audio Event

Audio events should normalize:

- provider media id;
- mime type;
- duration when available;
- file size when available;
- provider checksum when available;
- caption or user-provided context, if present, as sensitive content.

Rules:

- Phase 3 does not transcribe audio;
- media bytes are not downloaded in the WhatsApp module;
- the event creates a future `files` handoff descriptor;
- trial consumption happens only after authenticity, idempotency and gate checks;
- transcription and clinical interpretation are future Phase 4+ concerns.

### Image Event

Image events should normalize:

- provider media id;
- mime type;
- file size when available;
- provider checksum when available;
- caption as sensitive content;
- optional image metadata allowed by the provider.

Rules:

- Phase 3 does not perform image analysis, OCR or clinical interpretation;
- images are handed to the future files module;
- logs must not include captions or visual descriptions;
- AI vision tools are explicitly out of scope.

### PDF or Document Event

PDF/document events should normalize:

- provider media id;
- filename when provided;
- mime type;
- file size when available;
- provider checksum when available;
- caption as sensitive content.

Rules:

- Phase 3 does not download, parse, extract text, summarize or index documents;
- document bytes and contents belong to the future files/storage boundary;
- document metadata must be minimized in audit logs;
- RAG indexing is out of scope.

## Gates Before AI

No inbound event may reach AI, RAG, transcription, OCR, clinical agents or medication tools until these gates pass:

- tenant/organization is resolved and active;
- user context is known or safely routed to onboarding;
- terms, privacy and clinical disclaimer were accepted;
- profile is present and validation status is compatible with the requested capability;
- veterinarian, student and attendant limits are enforced separately;
- trial is active or future paid access is active;
- duplicate delivery has not already been processed;
- event has an allowed content type and size class;
- emergency and severe-symptom handling remains reserved for a future clinical safety layer and cannot be skipped.

If any gate fails, the event should produce a blocked or limited disposition, an audit-safe event and no clinical AI job.

## Idempotency

Idempotency must be designed before live provider integration.

Recommended idempotency key inputs:

- provider name;
- provider account or phone-number id;
- provider message id or event id;
- sender id hash;
- event type;
- provider timestamp where required to disambiguate.

Required behaviors:

- duplicate provider retries return the same disposition class;
- duplicate events do not consume trial twice;
- duplicate events do not create multiple media file records;
- duplicate events do not publish multiple AI/queue jobs;
- failed verification is not cached as a processed clinical event;
- transient failures can be retried with a recoverable state.

Phase 3 does not choose the final persistence mechanism. A future implementation can start with an interface and in-memory test double, then move to PostgreSQL/Redis when database and queue phases are approved.

## Signature and Verification

The provider adapter must fail closed.

Expected verification rules:

- validate expected HTTP method and webhook route;
- require provider signature or verification token according to the chosen provider;
- compare signatures using constant-time comparison in future implementation;
- reject replayed or stale timestamps when provider headers support it;
- accept webhook challenge only for the configured provider and route;
- never log full signatures, secrets, access tokens or raw headers;
- produce safe failure reasons such as `missing_signature`, `invalid_signature`, `stale_timestamp` or `unsupported_provider`.

Phase 3 records the boundary only. Real secrets and live verification are future work.

## Media Handoff to Files

The WhatsApp module should not own media storage, parsing or retention.

For audio, image and PDF/document events, WhatsApp creates a media handoff descriptor for the `files` boundary:

- tenant id or unresolved tenant disposition;
- user/profile context if resolved;
- provider media id;
- provider message id;
- content type;
- mime type;
- file size if available;
- provider checksum if available;
- original filename if available;
- sensitivity class;
- retention policy hint;
- source channel `whatsapp`;
- audit correlation id.

The future files module decides download, storage provider, malware scanning, retention, deletion, export and secure access. WhatsApp receives only a `fileRef` or blocked disposition after handoff.

## Audit-Safe Logging

Logs and audit events must support operations without exposing sensitive clinical data.

Allowed:

- event id hash or internal correlation id;
- provider name;
- content type;
- disposition;
- gate result;
- duplicate status;
- tenant id when already safe to include;
- profile type and validation status;
- file reference id after files handoff;
- coarse error code.

Not allowed:

- raw clinical text;
- captions;
- audio transcript;
- image descriptions;
- PDF contents;
- media bytes;
- full phone numbers;
- full provider signatures or tokens;
- unmasked personal identifiers;
- real clinical documents.

## Future Queue Boundary

Phase 3 should define the queue handoff but not run BullMQ or Redis.

Future queue jobs may include:

- `whatsapp.inbound.normalized`;
- `files.media_ingest_requested`;
- `ai.intake_requested`;
- `audit.event_recorded`;
- `whatsapp.operational_reply_requested`.

Only authentic, non-duplicate, gate-approved events can publish AI intake jobs. Blocked or limited events may publish only operational reply jobs in a later phase.

Queue payloads must use correlation ids and references instead of raw sensitive content whenever possible.

## Threads

| Thread | Assigned role | Scope | Output |
| --- | --- | --- | --- |
| F3-A | Architect/Planner | Define WhatsApp ingestion boundary, lifecycle, risks and handoff | This document, feature spec, acceptance spec, report and ADR |
| F3-B | Contract Builder | Future provider-neutral DTOs and interfaces, no real provider | Later code/spec update after approval |
| F3-C | Domain Builder | Future gate evaluator integration with profile/trial policies | Later code/spec update after approval |
| F3-D | Files Builder | Future media handoff contract and storage-safe descriptor | Later code/spec update after approval |
| F3-E | Tester | Future provider-free unit/static tests for lifecycle and gates | Later test plan after approval |
| F3-F | Security/Clinical Reviewer | Future review of signature, logging, LGPD and clinical boundary | Later review artifact |
| F3-G | Integrator | Future readiness check for Phase 4 provider skeleton | Later closeout report |

## Implementation Order for Future Work

1. Approve this Phase 3 planning set.
2. Add provider-neutral inbound event types and provider adapter interfaces.
3. Add verification and idempotency contracts without real secrets.
4. Add gate evaluator contract using organization, consent, profile and trial status.
5. Add media handoff descriptor contract for `files`.
6. Add audit event names and safe payload schema.
7. Add queue envelope contract without Redis/BullMQ runtime.
8. Add provider-free tests for text, audio, image, PDF and duplicate events.
9. Add webhook route skeleton only after the contract and tests are approved.
10. Defer live WhatsApp setup to a later phase with explicit credentials handling.

## Risks

- Provider-specific payload details can leak into clinical domain rules if boundaries are weak.
- Trial consumption can be counted twice if idempotency is not central.
- Media captions and filenames can contain sensitive clinical data and must be treated carefully.
- Operational logs can accidentally expose phone numbers, message text or signatures.
- Unknown sender handling can create unauthorized clinical access if onboarding gates are skipped.
- Future AI phases can accidentally process blocked events unless queue permissions are explicit.
- Evolution/Baileys prototypes can create compliance drift if treated like production providers.
- Real WhatsApp setup requires legal, consent, DPO/security and provider-account readiness.

## Handoff to Phase 4

Phase 4 should start with provider-free contracts and tests, not live credentials.

Recommended Phase 4 inputs:

- approved provider boundary from this document;
- normalized event schema for text, audio, image and PDF/document;
- idempotency contract and duplicate dispositions;
- signature verification contract and safe error codes;
- gate evaluator contract before AI;
- media handoff descriptor to `files`;
- audit-safe event schema;
- queue envelope contract for future BullMQ/Redis;
- explicit decision on whether the production path remains official WhatsApp Business Platform API.

Phase 4 should still avoid live WhatsApp credentials until security review, secret-management rules and provider account ownership are approved.
