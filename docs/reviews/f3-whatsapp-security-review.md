# F3 WhatsApp Security And Compliance Review

Date: 2026-05-19
Reviewer: security-and-compliance-reviewer
Scope: Phase 3 WhatsApp ingestion readiness without real APIs, credentials, Mercado Pago, AI/RAG or real database.
Status: review artifact only; no product code or provider integration approved by this document.

## Sources Reviewed

- `AGENTS.md`
- `docs/architecture/decisions.md`
- `docs/architecture/whatsapp-integration-analysis.md`
- `docs/architecture/threat-model.md`
- `docs/architecture/security-and-compliance.md`
- `docs/architecture/data-retention-policy.md`
- `docs/architecture/audit-event-policy.md`
- `docs/architecture/clinical-access-policy.md`
- `docs/architecture/trial-consumption-invariants.md`
- `docs/architecture/security-test-matrix.md`
- `docs/reviews/f2-clinical-security-review.md`
- `specs/features/whatsapp.md`
- `specs/acceptance/whatsapp-acceptance.md`

## Executive Review

Phase 3 may prepare WhatsApp ingestion contracts, security policies and test plans only. It must not connect real WhatsApp, Meta, Evolution, Baileys, Mercado Pago, storage, AI/RAG, queue or database providers yet.

The primary security posture is fail closed for authenticity, tenant mapping, idempotency, retries, rate limiting and sensitive payload handling. The only user-facing exception is a verified emergency signal from an allowed channel: billing, trial, onboarding or profile gates must not block a generic immediate in-person veterinary referral, but that referral must not run diagnosis, prescription, RAG, media interpretation or advanced clinical analysis.

## Findings

| ID | Severity | Area | Finding | Required Control |
| --- | --- | --- | --- | --- |
| F3-SEC-001 | High | Webhook authenticity | WhatsApp ingestion cannot trust public POST requests, client-provided tenant ids or provider payloads by shape alone. | Define provider-specific verification before enqueue: verification handshake for setup, signature validation for inbound events, trusted channel mapping and rejection before processing when invalid. |
| F3-SEC-002 | High | Replay and duplicates | Provider retries, delivery replays or worker retries can duplicate clinical responses and trial usage. | Derive server-side idempotency keys from trusted provider/channel identifiers; dedupe before trial consumption, queue publication and outbound response. |
| F3-SEC-003 | High | Logs and audit | Phone numbers, contact names, message text, media ids and full provider payloads are sensitive. | Use structured, allow-listed logs only: correlation id, provider, route family, outcome, masked phone hash, provider event/message id hash and reason code. |
| F3-SEC-004 | High | Clinical media | Audio, images, PDFs, laudos and documents received by WhatsApp may contain clinical and personal data. | Never log raw media, raw captions, transcripts, signed URLs or provider media payloads; store only private metadata until real storage policy exists. |
| F3-SEC-005 | High | Trial/profile gates | WhatsApp can become a side door around onboarding, consent, profile validation and trial/subscription policy. | Apply tenant, consent, profile, clinical access and commercial gates before any non-emergency clinical processing or trial counting. |
| F3-SEC-006 | High | Emergency handling | Billing/onboarding walls can delay urgent veterinary guidance. | Detect emergency flags early after a verified event and allow only generic immediate in-person referral even when trial, billing, onboarding or profile gates are incomplete. |
| F3-SEC-007 | High | Provider choice | Evolution/Baileys introduces higher production risk when used through WhatsApp Web style sessions. | Treat official WhatsApp Business Platform API as production baseline; require explicit risk acceptance before Evolution as middleware and block Baileys from default production use. |
| F3-SEC-008 | Medium | Rate limit | Public webhooks and phone-based channels can be abused for volume, spam or cost amplification. | Define rate limits by route family, provider channel, organization, phone hash and network metadata where available, with safe audit and no raw payload logs. |
| F3-SEC-009 | Medium | Retry policy | Retries can amplify outages or create inconsistent state if they include raw payloads or bypass dedupe. | Queue only minimized normalized events; retry with bounded attempts, backoff, dead-letter state, correlation id and dedupe preservation. |
| F3-SEC-010 | Medium | Retention and deletion | WhatsApp payloads and media derivatives can outlive the approved purpose. | Align with retention policy: raw message payloads are not retained by default, media follows shortest practical TTL, and deletion must remove storage objects, normalized records, queues and derived indexes when they exist. |

## Phase 3 Go/No-Go Gate

Phase 3 is allowed to define:

- webhook verification contract and failure states;
- normalized inbound event shape with synthetic fixtures only;
- idempotency, retry and rate-limit invariants;
- log and audit allowlists for WhatsApp ingestion;
- trial/profile/billing gate ordering for non-emergency clinical traffic;
- emergency referral bypass rules that do not run clinical AI;
- provider risk posture for official API, Evolution and Baileys;
- retention and deletion requirements for messages, payloads and media.

Phase 3 is not allowed to implement or configure:

- real WhatsApp, Meta, Evolution or Baileys credentials;
- real provider webhooks or public callback URLs;
- Mercado Pago billing state changes;
- AI/RAG, embeddings, medication tools or clinical agents;
- production database persistence;
- raw WhatsApp payload fixtures from real users;
- product code under `src/`, package metadata or scripts for this reviewer task.

## Required Security Controls Before Future Implementation

1. Webhook setup must require a configured verification token or equivalent provider handshake, stored outside Git.
2. Every inbound POST must be authenticated by provider-specific signature or trusted equivalent before normalization.
3. Signature failures must be rejected before tenant mapping, queue publication, trial usage or outbound responses.
4. Tenant mapping must be derived server-side from provider account, phone number id, channel id or an approved mapping table.
5. Unknown channel mapping must fail closed, except for internal security audit with minimized metadata.
6. Idempotency must run before trial counting and before enqueueing any work that can produce a response.
7. Retries must reuse the same idempotency key and must not create duplicate trial usage or duplicate clinical responses.
8. Rate limits must protect both invalid requests and valid but abusive traffic.
9. Logs must never include raw clinical text, raw provider payload, full phone, contact profile, media bytes, transcripts, captions, prompts or provider secrets.
10. Emergency referral must be available for verified emergency messages even when commercial or onboarding gates fail, without consuming trial for safety-only copy.

## Pending Risks

- Provider-specific signature details must be confirmed against official documentation before implementation.
- Final WhatsApp provider decision remains governed by ADR-0002; Evolution/Baileys production use still needs explicit risk acceptance if chosen.
- No executable backend, queue, storage, database or provider adapter exists yet for these controls.
- Retention and deletion automation is not implemented.
- Audit action names and normalized event contracts are not finalized in code.
- Legal/DPO review is still required before real WhatsApp personal data or clinical media are processed.

## Reviewer Position

Phase 3 can proceed only as a security-first ingestion design and test-planning phase. It should leave the codebase ready for future WhatsApp contracts, but still disconnected from real providers, real credentials, real clinical media and real clinical AI processing.
