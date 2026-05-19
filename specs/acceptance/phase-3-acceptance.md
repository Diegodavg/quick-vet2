# Acceptance - Phase 3 WhatsApp Ingestion

## General

- Phase 3 remains documentation/planning unless a later approved task explicitly unlocks implementation.
- No real WhatsApp, Evolution API, Baileys, Mercado Pago, AI/RAG, database, storage or queue runtime is connected.
- No credentials, tokens, app secrets, webhook secrets or private keys are added.
- No real clinical data, images, audios, PDFs or tutor/patient records are required.
- Clinical boundaries remain: support/triage only, no definitive diagnosis, no autonomous prescription and emergency escalation in later clinical flows.

## Provider Boundary

- Provider-specific webhook envelopes are separated from normalized inbound events.
- Official WhatsApp Business Platform API remains the recommended production path unless a later ADR changes it.
- Evolution API and Baileys are not treated as production defaults.
- Provider-specific identifiers do not leak into clinical domain rules.
- Provider verification happens before event normalization.
- Idempotency happens before trial consumption, media handoff and queue publication.

## Common Lifecycle

- Every event has a documented receive, verify, idempotency, normalize, resolve, gate, audit and future queue lifecycle.
- Malformed or unsupported events are rejected with safe dispositions.
- Unknown senders are routed to onboarding/blocked disposition, not clinical AI.
- Gate failures do not publish AI intake jobs.
- Provider acknowledgements do not contain clinical answers in this phase.

## Text Events

- Text events are normalized with provider message id, timestamp, sender hash/mask and context metadata.
- Raw text is treated as sensitive clinical content.
- Raw text is not included in logs or audit events.
- Accepted non-duplicate text can count as one trial interaction in a future implementation.
- Duplicate text does not count twice.
- Text is not sent to AI/RAG in Phase 3.

## Audio Events

- Audio events are normalized with media id, mime type, duration, size and checksum when available.
- Captions are treated as sensitive content.
- Audio creates a future media handoff descriptor for `files`.
- Audio is not downloaded, stored, transcribed or clinically interpreted in WhatsApp ingestion.
- Duplicate audio does not create duplicate file handoff records or consume trial twice.

## Image Events

- Image events are normalized with media id, mime type, size and checksum when available.
- Captions and filenames are treated as sensitive content.
- Image creates a future media handoff descriptor for `files`.
- Image analysis, OCR and vision model calls are out of scope.
- Duplicate image does not create duplicate file handoff records or consume trial twice.

## PDF and Document Events

- PDF/document events are normalized with media id, filename, mime type, size and checksum when available.
- Filenames, captions and document contents are treated as sensitive.
- PDF/document creates a future media handoff descriptor for `files`.
- Documents are not downloaded, parsed, summarized, indexed or sent to RAG in Phase 3.
- Duplicate document events do not create duplicate file handoff records or consume trial twice.

## Idempotency

- Idempotency key inputs are documented and stable across provider retries.
- Duplicate events return a safe duplicate disposition.
- Duplicate events do not consume trial more than once.
- Duplicate events do not create duplicate media handoff records.
- Duplicate events do not publish duplicate future queue jobs.
- Invalid signatures are not cached as processed clinical events.
- Retriable failures can be represented without losing idempotency guarantees.

## Signature and Verification

- Missing signatures or verification tokens are rejected.
- Invalid signatures are rejected.
- Unsupported provider payloads are rejected.
- Replay or stale timestamp rejection is documented for providers that support timestamps.
- Secrets and signatures are never logged in full.
- Failure reasons are safe coarse codes.

## Gates Before AI

- Tenant/organization must be resolved and active before clinical processing.
- Terms, privacy and clinical disclaimer must be accepted before clinical processing.
- Profile type and validation status must be checked before clinical processing.
- Veterinarian, student and attendant limits remain distinct.
- Trial or future paid state must be active before new clinical interaction processing.
- Gate failures produce blocked or limited operational dispositions.
- No AI, RAG, transcription, OCR, medication tool or clinical agent receives an event before gates pass.

## Media Handoff to Files

- WhatsApp ingestion owns media descriptors, not storage or parsing.
- `files` owns future download, storage, retention, deletion, export, scanning and access control.
- Handoff descriptors include source channel, provider media id, content type, mime type, size, checksum, sensitivity class and audit correlation id.
- Handoff descriptors avoid raw content and unnecessary personal data.
- Media failure states are retriable when appropriate.

## Audit and Logging

- Audit events use correlation ids, safe metadata and disposition codes.
- Logs do not include raw clinical text, captions, transcripts, image descriptions, document contents, media bytes, full phone numbers, signatures, tokens or unmasked personal identifiers.
- Gate result, duplicate state, content type, profile type and safe tenant context can be recorded when needed.
- Sensitive identifiers are masked, hashed or replaced by internal references.

## Future Queue Boundary

- Queue integration is documented as a future boundary only.
- AI intake jobs are allowed only for authentic, non-duplicate and gate-approved events.
- Blocked events do not publish AI intake jobs.
- Queue payloads use references and correlation ids rather than raw sensitive content.
- BullMQ/Redis runtime is not required for Phase 3 acceptance.

## Non-Goals Enforcement

- Acceptance does not require a running webhook.
- Acceptance does not require live provider sandbox setup.
- Acceptance does not require database migrations.
- Acceptance does not require new package scripts.
- Acceptance does not require runtime tests for non-existent behavior.
- Acceptance does not permit real credentials or real clinical media.

## Documentation Readiness

- `docs/operations/phase-3-execution.md` documents execution plan, risks and Phase 4 handoff.
- `docs/operations/phase-3-report.md` documents completion, boundaries and validation.
- `specs/features/phase-3-whatsapp-ingestion.md` documents feature requirements.
- `specs/acceptance/phase-3-acceptance.md` documents acceptance criteria.
- Any ADR update remains small and textual.
