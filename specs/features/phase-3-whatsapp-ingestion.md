# Feature Spec - Phase 3 WhatsApp Ingestion

## Goal

Define the WhatsApp ingestion architecture for QuickVet Pro without live provider APIs, credentials, Mercado Pago, AI/RAG, real database or production media processing.

The feature prepares the contracts and rules needed to safely receive future WhatsApp events for:

- text;
- audio;
- image;
- PDF/document.

## Users and Profiles

WhatsApp ingestion must respect the same profile boundaries used by the product:

- veterinarian: may reach advanced clinical support only after validation and active access, still without definitive diagnosis or autonomous prescription;
- veterinary student: limited to educational support and supervised-style reasoning when allowed;
- attendant: limited to triage intake, operational orientation and referral;
- unknown or unvalidated sender: routed to onboarding or blocked state, not clinical AI.

Emergency escalation must remain available as a safety requirement in future clinical phases, but Phase 3 does not implement symptom analysis.

## Provider Boundary Requirements

The system must model a provider boundary with two separate concepts:

- provider envelope: raw provider-specific payload and headers;
- normalized inbound event: provider-neutral representation used by QuickVet Pro modules.

The provider boundary must:

- accept future official WhatsApp Business Platform API payloads as the recommended production direction;
- keep Evolution API or Baileys as lower-trust prototype/lab options unless a later ADR approves otherwise;
- hide provider-specific fields from clinical domain rules;
- expose only normalized event metadata, content references and safe identifiers;
- support signature/source verification before normalization;
- support idempotency before trial consumption, media handoff or queue publication.

## Normalized Inbound Event

A future normalized inbound event should include:

- internal correlation id;
- provider name;
- provider account or phone-number scope;
- provider event id or message id;
- event timestamp;
- sender handle hash or masked sender;
- tenant/organization resolution status;
- user/profile resolution status;
- content type: `text`, `audio`, `image`, `pdf`, `document` or `unsupported`;
- content reference or transient payload classification;
- media descriptor when applicable;
- gate evaluation result;
- idempotency result;
- audit correlation id;
- future queue eligibility.

The normalized event must not require a real database in Phase 3. Persistence is a later implementation detail.

## Common Inbound Lifecycle

All inbound events must follow this sequence:

1. Receive provider envelope.
2. Validate route, method and required headers.
3. Verify provider signature/source.
4. Extract stable provider identity.
5. Create idempotency key.
6. Detect duplicate delivery before trial consumption.
7. Normalize content type and safe metadata.
8. Resolve tenant, organization, user and profile context.
9. Apply consent, profile and trial/subscription gates before AI.
10. For media, request handoff to `files` with a descriptor only.
11. Record audit-safe event.
12. Publish future queue job only if authentic, non-duplicate and gate-approved.
13. Return acknowledgement or blocked/duplicate disposition.

## Text Ingestion

Text ingestion must:

- normalize provider message id, sender, timestamp and message context;
- treat the text body as sensitive clinical content;
- avoid logging raw text;
- consume trial only once for a non-duplicate accepted user-originated event;
- block clinical processing when profile, consent, tenant or trial gates fail;
- never send text directly to AI in Phase 3.

## Audio Ingestion

Audio ingestion must:

- normalize provider media id, mime type, duration, size and checksum when available;
- treat captions as sensitive clinical content;
- create a media descriptor for `files`;
- avoid downloading or transcribing audio in WhatsApp ingestion;
- avoid logging media identifiers in a way that can expose user data;
- defer transcription and clinical interpretation to later phases.

## Image Ingestion

Image ingestion must:

- normalize provider media id, mime type, size and checksum when available;
- treat captions and filenames as sensitive;
- create a media descriptor for `files`;
- avoid image analysis, OCR and vision model calls in Phase 3;
- log only safe metadata and disposition.

## PDF and Document Ingestion

PDF/document ingestion must:

- normalize provider media id, filename, mime type, size and checksum when available;
- treat filenames, captions and document contents as sensitive;
- create a media descriptor for `files`;
- avoid parsing, summarizing, indexing or storing document contents in WhatsApp ingestion;
- defer RAG and document processing to later approved phases.

## Idempotency Requirements

The system must define idempotency around provider delivery semantics.

Required outcomes:

- duplicate text event does not consume trial twice;
- duplicate media event does not create duplicate file handoff records;
- duplicate accepted event does not publish multiple future AI jobs;
- duplicate blocked event returns the same blocked disposition class;
- invalid signature does not mark an event as clinically processed;
- transient internal failure can be retried safely.

Idempotency state should include:

- `new`;
- `processing`;
- `processed`;
- `duplicate`;
- `failed_retriable`;
- `failed_final`;
- `blocked`.

## Signature and Source Verification

Future implementation must:

- reject missing signatures or verification tokens;
- reject unsupported provider payloads;
- reject stale or replayed events when provider metadata supports it;
- use constant-time comparison for signatures;
- keep secrets in secret management, never in source or logs;
- record only safe failure reasons.

Phase 3 documents this boundary only and does not use real credentials.

## Gate Requirements Before AI

Gate evaluation must run before any AI, RAG, transcription, OCR, clinical agent, medication tool or queue job for clinical processing.

Required gates:

- tenant/organization resolved and active;
- sender mapped to a user or safe onboarding path;
- terms accepted;
- privacy accepted;
- clinical disclaimer accepted;
- profile type present;
- validation status compatible with requested capability;
- profile limits applied for veterinarian, student and attendant;
- trial active or future paid state active;
- event is not duplicate;
- content type is supported.

Gate failures produce operational dispositions, not clinical answers.

## Media Handoff Requirements

Media handoff to `files` must include only metadata needed for later safe processing:

- tenant id if resolved;
- user/profile context if resolved;
- source channel `whatsapp`;
- provider media id;
- provider message id;
- content type;
- mime type;
- size;
- checksum;
- original filename if provided;
- sensitivity class;
- retention hint;
- audit correlation id.

The files boundary owns:

- provider media download;
- storage provider selection;
- malware scanning;
- encryption approach;
- retention, deletion and export;
- file access controls;
- future OCR/transcription/document extraction handoff.

## Audit and Logging Requirements

Audit events should be safe by default.

Expected audit event names:

- `whatsapp_event_received`;
- `whatsapp_signature_failed`;
- `whatsapp_event_duplicate`;
- `whatsapp_event_normalized`;
- `whatsapp_gate_blocked`;
- `whatsapp_trial_consumed`;
- `whatsapp_media_handoff_requested`;
- `whatsapp_queue_eligible`;
- `whatsapp_event_rejected`.

Audit payloads must not include:

- raw clinical text;
- captions;
- transcripts;
- image descriptions;
- document contents;
- media bytes;
- full phone numbers;
- signatures;
- tokens;
- unmasked personal identifiers.

## Future Queue Requirements

Phase 3 defines the queue boundary only.

Future queue envelopes should include:

- job name;
- correlation id;
- tenant id;
- user/profile id or safe unresolved status;
- normalized event id;
- content reference or file reference;
- gate result;
- sensitivity class;
- retry policy;
- audit correlation id.

AI intake queue jobs are allowed only after authenticity, idempotency and gates pass.

## Error and Disposition Model

Expected dispositions:

- `accepted_for_future_processing`;
- `blocked_by_unknown_sender`;
- `blocked_by_profile`;
- `blocked_by_trial`;
- `blocked_by_consent`;
- `blocked_by_unsupported_content`;
- `duplicate_ignored`;
- `signature_rejected`;
- `provider_payload_invalid`;
- `media_handoff_pending`;
- `media_handoff_failed_retriable`;
- `internal_failure_retriable`.

Dispositions should be safe to log and should not reveal sensitive content.

## Non-Goals

This feature does not:

- implement live WhatsApp webhook routes;
- call real WhatsApp APIs;
- store credentials;
- send real replies;
- implement Mercado Pago;
- run AI/RAG;
- download, store, parse, transcribe or analyze media;
- create real database schema;
- implement queue runtime.

## Handoff to Phase 4

Phase 4 should turn this spec into provider-free contracts and tests first. Live provider setup should wait until security review, secret management and account ownership are approved.
