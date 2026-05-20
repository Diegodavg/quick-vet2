# Post-Phase 8 Safe Metadata Central Helper Review

Date: 2026-05-20
Reviewer: safe-metadata-security-docs
Scope: central redaction and allow-list helper for logs, audit, admin, audit
read, support, WhatsApp, files, billing, RAG, AI/agents, quality and future
export metadata.
Status: provider-free helper first slice reviewed; no endpoint, audit store,
observability provider, support tool, storage/export provider, provider SDK,
real data or runtime provider validation is approved by this review.

## Review Position

The direction is required before the project connects real audit storage,
observability, support tooling, export generation, WhatsApp, files, billing, RAG
or clinical AI providers. Existing documents already require safe logs and
minimized audit metadata, but module-local rules can drift. A central helper is
the right boundary to keep redaction consistent.

The helper must be provider-free and fail closed. It should accept trusted
server-side context plus a metadata draft, select a known redaction profile and
return only allow-listed keys. It must never trust client-provided tenant, role,
support scope, provider status, billing status, filter or clinical authority.

## Findings

| ID | Severity | Area | Finding | Required control |
| --- | --- | --- | --- | --- |
| SMH-001 | Critical | Coverage | Logs, audit, admin, WhatsApp, files, billing, RAG and quality can drift if each module owns its own metadata allow-list. | Create one shared provider-free helper and route every sensitive metadata sink through it. |
| SMH-002 | Critical | Tenant scope | Tenant-scoped events can leak or misattribute data if `organization_id` is missing or client-supplied. | Require trusted server-side tenant scope and fail closed when tenant-scoped metadata lacks it. |
| SMH-003 | Critical | Sensitive data | Raw clinical text, provider payloads, prompts, model outputs, files, payment data or secrets can enter logs through unknown keys. | Fail closed for unknown profile/key in sensitive paths; strip/reject forbidden values before persistence or external sink. |
| SMH-004 | High | Audit read | Stored `metadata_redacted=true` can hide historical bad metadata. | Reapply read-time projection with `audit_read_projection` and fail closed for unknown event families or keys. |
| SMH-005 | High | Support/export | Support and export can bypass normal UI redaction. | Require support/export-specific profiles, reason codes, ticket hash, expiry, redacted manifest and no file/URL/object creation in this milestone. |
| SMH-006 | High | Provider-free drift | Helper can accidentally become a provider or policy oracle. | Keep it pure: no DB, storage, queue, network, observability, WhatsApp, Mercado Pago, LLM, embeddings or vector calls. |
| SMH-007 | Medium | Reason codes | Free-text reasons can carry clinical, payment or provider details. | Use enum reason codes and reject long/free-form reason values in safe metadata. |
| SMH-008 | Medium | Hashing | Stable hashes can become cross-tenant trackers. | Scope hashes by tenant/context and avoid global correlation unless approved by ADR/legal/security. |

## Required Controls By Context

Logs and audit:

- use only `operational_log_minimal` or `audit_event_minimal`;
- require correlation id;
- require tenant scope for tenant-scoped actions;
- store codes, ids, counters, buckets and flags only;
- reject raw message, prompt, provider payload, payment data, file URL/path or
  secret.

Admin, audit read and support:

- use redacted projections, not raw stored metadata;
- derive tenant scope server-side before filters or projection;
- require support reason code, ticket hash, explicit scope and expiry;
- never infer clinical authority from admin, billing, audit or support role.

WhatsApp:

- allow provider profile, provider message id hash, media family, size bucket,
  idempotency hash and signature state;
- forbid phone number, contact name, message body, caption, signature value,
  headers and raw webhook payload.

Files:

- allow file id, kind, mime family, size bucket, lifecycle, consent/purpose flags
  and deletion plan codes;
- forbid filename free text, bytes, base64, EXIF/GPS, preview, OCR,
  transcription, object key, bucket, URL and local path.

Billing:

- allow provider name, event id hash, plan/status code, duplicate/stale flags and
  trial counters;
- forbid payment method, payer identity, checkout URL, receipt, webhook secret
  and raw Mercado Pago payload.

RAG, AI and quality:

- allow source type, source id hash, evidence class, citation count, permission
  outcome, risk trigger codes, gate id and blocker codes;
- forbid query text, retrieved chunk text, private document content, embeddings,
  prompts, model outputs, hidden reasoning, tool traces and raw eval transcript.

## Go/No-Go

Go for:

- architecture documentation;
- ADR and acceptance criteria;
- security review;
- provider-free helper implementation in the shared core module;
- provider-free audit metadata integration and unit tests;
- future provider-free unit tests per remaining profile.

No-go for:

- real audit store or observability sink;
- live support console;
- endpoint or repository enforcement claim without tests;
- storage/export provider, object key, signed URL or export file;
- WhatsApp, Mercado Pago, LLM, embedding, vector DB or storage SDK integration;
- real clinical, payment, document, provider or tenant data;
- declaring full production readiness from this provider-free slice.

## Residual Risks

- Runtime enforcement exists for the helper, audit-policy, billing, quality,
  files, WhatsApp, RAG clinical, AI Coordinator, specialist-agent and
  admin/support/audit-read provider-free slices.
- Remaining divergence risk moved to future endpoint/repository/provider layers,
  tenant-scoped hash policy and cursor binding.
- Provider-free unit tests for hash/cursor/provider-backed adapters are still
  pending.
- Endpoint, repository, middleware, queue and sink enforcement remain future
  work.
- Legal/DPO review is still required before external observability, support
  tooling, export or production provider integration.
- Final field names, reason code registry and hash scoping policy need approval
  before implementation.

## Next Tests

Prioritize provider-free tests for:

- all profiles documented in `docs/architecture/safe-metadata-redaction.md`;
- forbidden key/value injection across every module family;
- tenant-scoped hash/salt for support refs, provider ids, source ids, file ids
  and manifest ids;
- cursor signing/context binding for audit read;
- unknown profile/key fail-closed behavior;
- missing correlation id and missing tenant scope;
- cross-tenant denial without foreign tenant disclosure;
- audit read re-redaction of stored metadata;
- support grant wrong-tenant, wrong-scope, expired, closed and missing approval;
- export manifest denial variants with no file, URL, bucket, object key, byte
  stream or provider job;
- provider-free purity, proving the helper cannot call DB, storage, queue,
  network, observability, provider SDK, LLM, embeddings or vector DB.

## Validation Note

Executable validation is owned by the main coordination thread. This review
approves only the provider-free helper/audit slice and keeps all real providers,
data stores and external sinks blocked.
