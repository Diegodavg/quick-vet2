# Phase 3 WhatsApp Security Architecture

Date: 2026-05-19
Owner: security-and-compliance-reviewer
Status: architecture plan for Phase 3; documentation only.

## Purpose

This document defines the minimum security, compliance and clinical-safety architecture for WhatsApp ingestion preparation in Phase 3.

Phase 3 does not connect real APIs, credentials, Mercado Pago, AI/RAG or a real database. The goal is to define contracts and gates so future implementation does not accidentally treat WhatsApp as a trusted or low-risk transport.

## Scope

In scope:

- webhook setup verification and inbound event authentication;
- normalized inbound event boundaries;
- idempotency, retries and rate limits;
- sensitive-data minimization for phone numbers, payloads and clinical media;
- trial, profile, onboarding and billing gates for WhatsApp traffic;
- emergency referral bypass for urgent safety messages;
- provider risk posture for official API, Evolution and Baileys;
- retention and deletion requirements.

Out of scope:

- real provider credentials;
- public callback deployment;
- Mercado Pago integration;
- AI coordinator, agents, RAG, embeddings or tools;
- production persistence, migrations or storage buckets;
- real WhatsApp payload fixtures.

## Data Classification

| Data | Examples | Classification | Phase 3 Rule |
| --- | --- | --- | --- |
| Phone identifiers | `from`, `wa_id`, phone number id, display phone | sensitive personal data | Store only masked or hashed values in logs; full values only in future encrypted tenant records when required. |
| Provider payload | inbound message JSON, contacts, metadata, statuses | sensitive | Do not log raw payload; do not commit real payload fixtures. |
| Message content | text, captions, button/list replies | sensitive clinical-adjacent data | Do not log raw content; normalize only after authenticated webhook and tenant/channel mapping. |
| Clinical media | images, audio, PDFs, exams, laudos, documents | high sensitivity | No raw logs; no public URLs; future storage private-by-default with retention. |
| Provider secrets | verify token, app secret, access token, API key, session state | critical | Never version; load only from secret manager or environment in future implementation. |
| Audit metadata | event id, provider, hashes, outcome, reason code | sensitive but minimized | Allow-listed only; must be tenant-scoped after mapping. |

## Trust Boundaries

```text
External provider
  -> public webhook boundary
  -> verification/signature gate
  -> rate-limit gate
  -> provider event normalization
  -> tenant/channel mapping
  -> idempotency gate
  -> emergency flag detection
  -> consent/profile/trial/billing/clinical access gates
  -> queue for allowed future processing
```

No step may rely on a client-provided `organizationId`, user role, clinical profile, billing status or trust flag inside the provider payload.

## Webhook Verification

Future implementation must support two separate controls:

1. Setup verification: provider challenge or verify-token handshake proves the endpoint is intentionally configured.
2. Runtime authenticity: each inbound event must be verified with the provider-approved signature or equivalent trusted mechanism before processing.

Minimum behavior:

- missing signature or setup secret fails closed;
- invalid signature returns a generic rejection and creates only a minimized security audit event;
- raw body may be used only in memory for signature verification and must not be logged;
- accepted events receive a correlation id before normalization;
- provider-specific details must be confirmed from official docs when real integration starts.

## Idempotency

Every inbound event that can produce user-visible behavior, trial consumption, media handling or queue work needs a server-derived idempotency key.

Preferred ingredients:

- provider name;
- provider account or phone number id;
- provider event id when available;
- provider message id when available;
- message timestamp or status timestamp when needed;
- organization id after trusted mapping;
- normalized event type.

Rules:

- dedupe happens before trial counting, queue publish and outbound response;
- duplicates are audited as ignored, with hashed ids only;
- worker retries and provider retries must reuse the same key;
- if idempotency state is unavailable, fail closed for non-emergency clinical processing.

## Retries And Dead Letters

Retries must be recoverable without multiplying clinical or commercial effects.

Minimum policy:

- bounded retry attempts with backoff;
- no raw provider payload in retry metadata;
- retries carry correlation id, idempotency key hash, organization id when known and safe status only;
- dead-letter records contain reason code and safe provider ids or hashes;
- manual replay requires tenant scope, permission, justification and audit;
- replay must not re-run unsafe clinical processing or increment trial twice.

## Rate Limit

Rate limits must protect unauthenticated public endpoints and authenticated but abusive channels.

Required dimensions:

- route family, such as `whatsapp.webhook`;
- provider;
- provider account or phone number id;
- organization id after mapping;
- phone hash after extraction;
- network metadata when available and safe.

Rate-limit logs may include route family, provider, outcome, reason code, correlation id and hashed network or phone metadata. They must not include raw phone, raw message text or raw payload.

## Log And Audit Minimization

Allowed fields by default:

- `event_id`;
- `timestamp`;
- `correlation_id`;
- `organization_id` after trusted mapping;
- `provider`;
- `route_family`;
- `event_type`;
- `outcome`;
- `reason_code`;
- `provider_event_id_hash`;
- `provider_message_id_hash`;
- `phone_hash`;
- `idempotency_key_hash`;
- `media_type`;
- `media_count`;
- `trial_status`;
- `profile_type`;
- `validation_status`;
- `emergency_flag_codes`.

Forbidden fields:

- raw provider payload;
- full phone number or contact name;
- raw message text, captions, transcripts or button labels containing user text;
- images, audio, PDFs, documents, exams or laudos;
- provider media ids when they act as bearer-like access handles;
- signed URLs;
- prompts, tool traces, full AI output or RAG snippets;
- tokens, webhook secrets, app secrets, session state or API keys.

## Media Handling

For Phase 3 planning, media is metadata-only. Future media implementation must:

- authenticate webhook before accepting media references;
- resolve tenant before storing or processing media;
- classify media as sensitive clinical data by default;
- store files in private storage only;
- avoid raw file names when they may contain personal or clinical details;
- scan or validate type/size before downstream parsing;
- avoid transcription, OCR, image interpretation or PDF parsing until profile, consent, commercial and clinical gates pass;
- delete media and derived records according to retention and deletion policy.

## Gate Ordering

For non-emergency clinical processing:

```text
webhook authenticity
  -> tenant/channel mapping
  -> idempotency
  -> consent/onboarding state
  -> profile validation
  -> trial/subscription state
  -> clinical access policy
  -> future queue/AI/files only if allowed
```

Trial and billing are commercial gates only. They must not grant clinical authority by themselves.

## Emergency Referral Rule

Emergency signs from a verified and accepted WhatsApp event must not be blocked by billing, trial, onboarding or profile status.

Allowed emergency path:

- detect configured emergency flag codes;
- return generic immediate in-person veterinary referral;
- include no diagnosis certainty, no medication dose, no prescription and no remote invasive instruction;
- do not call AI/RAG/tools/media parsers for the safety-only response;
- do not count safety-only referral copy as trial usage;
- audit minimized emergency flag codes and outcome.

Invalid signatures, spoofed webhooks and unknown provider channels still fail closed. Emergency bypass applies after the transport event is authentic enough to answer safely.

## Provider Risk Posture

| Provider Path | Phase 3 Position | Production Risk |
| --- | --- | --- |
| Official WhatsApp Business Platform API | Preferred production baseline. | Lower risk when Meta policies, signatures, tokens and templates are followed. |
| Evolution over official Cloud API | Possible middleware only after explicit architecture review. | Medium risk from extra operational component and provider boundary. |
| Evolution/Baileys over WhatsApp Web style session | Prototype/internal only by default. | High production risk: session fragility, blocking risk, compliance uncertainty and sensitive session artifacts. |
| Raw Baileys session in production | Not approved by this document. | High risk and requires explicit risk acceptance before any production use. |

## Retention And Deletion

Future implementation must align with `docs/architecture/data-retention-policy.md`.

Minimum requirements:

- raw provider payloads are not retained by default;
- logs retain only minimized metadata for 30 to 90 days unless security policy requires otherwise;
- raw clinical media follows the shortest practical TTL, with default planning target of 90 days or less unless contractually approved;
- audio originals should be deleted after safe transcription policy exists, with the existing 30-day planning target as upper guidance;
- deleted conversations must also remove media, derived metadata, queued jobs, idempotency records when no longer needed, and future embeddings/chunks if they ever exist;
- audit records may retain minimized event metadata when legally justified, without raw clinical content.

## Release Evidence Required Later

Before real WhatsApp ingestion is enabled, future builders must provide:

- tests for valid and invalid webhook verification;
- idempotency tests for duplicates, provider retries and worker retries;
- rate-limit tests for invalid and abusive traffic;
- log/audit snapshots proving no raw payload, phone or media content is emitted;
- trial/profile/billing gate tests for WhatsApp input;
- emergency referral bypass tests;
- retention and deletion tests for messages and media;
- provider risk acceptance if using anything other than the official API path.

## Open Decisions

- Final provider contract and signature details.
- Exact normalized event schema.
- Idempotency persistence location and TTL.
- Queue provider and dead-letter policy.
- Storage provider and media scanning approach.
- Final retention values after legal/DPO review.
- Whether Evolution is accepted as middleware over official API.
