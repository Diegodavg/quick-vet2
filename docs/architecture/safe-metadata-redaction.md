# Safe Metadata Redaction And Allow-List Helper

Date: 2026-05-20
Status: provider-free helper implemented with audit, billing, quality, files, WhatsApp, RAG clinical, AI Coordinator, specialist-agent, admin/support/audit-read, support-ticket hash and RAG safe-surface projection adoption slices.

## Purpose

QuickVet Pro needs one central helper for redaction and metadata allow-listing
before any log, audit event, admin projection, support view, export manifest,
queue payload, observability sink or quality report can store or display
metadata.

The helper is a provider-free boundary. It receives a metadata draft and a
trusted context profile, then returns a redacted shape with only approved keys.
It must not infer tenant, role, billing, clinical authority or provider trust by
itself.

Primary consumers:

- operational logs;
- audit writes;
- audit read projections;
- admin dashboard projections;
- WhatsApp ingestion and delivery metadata;
- files intake, access, download and deletion plans;
- billing/trial and Mercado Pago future webhook metadata;
- RAG retrieval/source metadata;
- AI Coordinator, agents, FarmacoVet and quality gates;
- support access and future redacted export manifests.

## Non-Goals

This helper is not:

- a clinical safety decision engine;
- a replacement for tenant isolation, RBAC, billing gates or clinical profile
  gates;
- a legal anonymization pipeline;
- a free-text sanitizer that makes raw clinical text safe for logging;
- an observability provider;
- a storage, audit store, queue, WhatsApp, Mercado Pago, LLM, embedding or vector
  database adapter.

Raw clinical text, prompts, payloads and files remain forbidden in logs/audit by
default even if another sanitizer exists.

## Provider-Free Boundary

The helper must remain deterministic and side-effect free:

- no network calls;
- no database queries;
- no storage reads or signed URL generation;
- no provider SDKs;
- no queue writes;
- no LLM, embedding or vector DB calls;
- no attempt to verify a provider signature by contacting a provider;
- no access to real file bytes, audio, image, PDF, prompt, model output or
  retrieved chunk text.

Inputs must already include trusted server-side context:

- `organization_id` when the event is tenant-scoped;
- trusted actor id or system actor;
- module/event family;
- route family or worker family;
- action or event name;
- correlation id;
- redaction profile name.

Client-provided `organization_id`, role, support scope, filter, provider status,
payment status or clinical authority is never trusted as authority.

## Default Envelope

Every returned metadata object should use a small stable envelope:

| Field | Requirement |
| --- | --- |
| `redaction_profile` | Required profile id used by the helper. |
| `redaction_version` | Required policy/helper version. |
| `module` | Normalized module name. |
| `event_family` | Normalized family such as `audit`, `whatsapp`, `files`, `rag`. |
| `action` or `event` | Allow-listed action/event name. |
| `outcome` | Enum such as `allowed`, `denied`, `blocked`, `accepted`, `rejected`, `ignored`. |
| `reason_code` | Enum only; no free clinical/payment/provider text. |
| `correlation_id` | Required for traceability. |
| `request_id` | Allowed when available and generated server-side. |
| `organization_id` | Required for tenant-scoped events. |
| `actor_id` or `system_actor` | Allowed as stable id; no actor name/email by default. |
| `target_type` and `target_id` | Allowed only when tenant-safe and not exposing a foreign tenant. |
| `safety_flags` | Codes only, never raw case description. |

Unknown profiles fail closed. Unknown metadata keys are stripped and recorded as
redaction violations; sensitive persistence paths must fail closed when the
violation means the event can no longer be audited safely.

## Context Profiles

| Profile | Context | Allowed metadata examples | Forbidden in this profile |
| --- | --- | --- | --- |
| `audit_event_minimal` | Sensitive audit writes | actor id, organization id, action, target type/id, outcome, reason code, correlation id, count deltas, duplicate flag | raw clinical text, prompt, model output, provider payload, payment details, file name/content/URL |
| `operational_log_minimal` | App/worker logs | module, level, outcome, duration bucket, retry count, route family, correlation id, safe error code | request body, response body, stack traces with secrets, raw payload, message text, document content |
| `admin_projection_redacted` | Admin dashboard tiles/tables | ids, statuses, counts, timestamps, plan code, risk code, lifecycle, blocked reason code | clinical narrative, full contact data, payment data, prompts, file URLs, cross-tenant names/counts |
| `audit_read_projection` | Audit read response | action, outcome, reason code, event family, redacted target, timestamp, correlation id, support scope code | raw metadata, unknown keys, unbounded row sets, provider payload, free-text support notes |
| `support_access_minimal` | Internal support grant/view | support actor id, target tenant id, scope code, reason code, ticket hash, expiry, approval flag | free-text clinical notes, payment details, provider payload, permanent broad scope |
| `future_export_manifest` | Future export plan | manifest id, tenant id, filters hash, redaction profile, expiry, row count bucket, requester id | file bytes, storage object key, bucket, signed URL, download URL, raw export rows |
| `whatsapp_ingestion_safe` | WhatsApp webhook/intake | provider profile, provider message id hash, media kind, mime family, size bucket, signature state, idempotency key hash | phone number, contact name, message body, caption, raw webhook payload, headers, signature value |
| `files_intake_safe` | Upload/intake | file id, declared kind, normalized mime family, size bucket, lifecycle, quarantine flag, consent/purpose flags | original filename, path, object key, URL, bytes, base64, EXIF/GPS, OCR, transcription, prompt |
| `files_access_safe` | Access/download/delete | file id, lifecycle, access decision, retention state, deletion plan codes, temporary URL required flag | signed URL, download URL, object key, bucket, byte stream, cache key, content preview |
| `billing_event_safe` | Billing/trial/webhook | provider name, provider event/idempotency hashes, subscription status, plan code, duplicate/stale flags, trial count before/after | card/PIX/bank data, payer identity, payment receipt, raw provider payload, checkout URL, webhook secret |
| `rag_source_safe` | RAG/source policy | source type, source id hash, collection scope, evidence class, citation count, permission outcome, tenant scope result | query text, retrieved chunk text, embedding vector, private document content, prompt injection text |
| `quality_gate_safe` | Quality/release readiness | gate id, result, blocker codes, severity, provider-free flag, approval state, rollback readiness code | prompt, model output, raw eval transcript, provider credentials, real clinical data |
| `ai_agent_safe` | Coordinator/agents/FarmacoVet | profile type, capability mode, risk trigger codes, source type summary, prescription/diagnosis block codes | final answer draft, hidden reasoning, tool trace, medication dose/protocol text, raw case description |

Profiles can be split later, but no module should create its own ad hoc
allow-list when a central profile exists. The current code slices implement the
shared helper in `src/modules/core/safe-metadata.ts` and migrate audit, billing,
quality, files, WhatsApp, RAG clinical, AI Coordinator, FarmacoVet, triage,
diagnosis, compliance, admin projections, support access, future export
manifests and persisted audit-read projections through it.

The admin/support/audit-read slice is implemented as
`governance_surface_safe`, with the `surface` key distinguishing
`admin_dashboard`, `admin_projection`, `support_access`,
`future_export_manifest`, `audit_read` and `audit_read_projection`. It stores
only booleans, counts, reason codes, action/permission codes, tenant-safe ids
and provider-free runtime flags.

## Data Forbidden By Default

The following values are forbidden in logs, audit metadata, admin projections,
support views, export manifests, queue diagnostic metadata and external
observability unless a future ADR/spec explicitly approves a narrower flow:

- raw clinical messages, symptoms narrative, anamnesis, full assistant answer,
  full veterinarian note, triage narrative or case description;
- prompts, system prompts, hidden reasoning, model drafts, tool traces,
  retrieved chunks, embeddings or vector payloads;
- audio bytes, image bytes, PDFs, laudos, exam content, OCR, transcription,
  captions, base64 and file previews;
- original filenames when they can contain tutor, animal, case or exam details;
- storage bucket, object key, local path, signed URL, download URL, CDN URL,
  cache key or byte stream;
- full names, phone numbers, emails, addresses, document numbers, CRMV/RA,
  validation documents or identity proof content;
- payment card, PIX, bank, payer identity, receipt, charge detail, checkout URL
  or raw Mercado Pago payload;
- raw WhatsApp, Evolution, Baileys or other provider payloads;
- webhook signatures, authorization headers, cookies, sessions, tokens, API keys,
  secrets, passwords, private keys and database URLs;
- support free text that includes clinical, payment, provider or document
  details;
- foreign tenant names, ids, counts or target existence in cross-tenant denials.

Allowed substitutes should be codes, ids, one-way hashes, coarse buckets,
booleans, enums and counters.

## Module Rules

### Logs And Audit

- All sensitive audit writes use `audit_event_minimal`.
- Operational logs use `operational_log_minimal` and never replace audit for
  sensitive actions.
- Audit metadata is append-only once persisted; correction requires a new audit
  event with safe before/after counts or codes.
- Unknown profile, unknown event family or unknown metadata key fails closed for
  security-sensitive audit paths.

### Admin And Support

- Admin projections use `admin_projection_redacted`.
- Audit read projections use `audit_read_projection` at read time even when the
  stored metadata already says `metadata_redacted=true`.
- Support access uses `support_access_minimal`; justification is reason code plus
  ticket hash, not free text.
- Admin, billing, audit reader, support or security roles do not grant clinical
  authority.
- Current provider-free admin/support/audit-read adoption adds
  `metadataRedacted` to dashboard snapshots, admin decisions, clinical-authority
  boundaries, support justification decisions, cross-tenant blocks and future
  export contracts; audit read decisions and projections also receive
  minimized governance metadata.
- Persisted audit rows are projected through `projectAuditReadRecord`, which
  reapplies audit metadata redaction at read time before `metadataRedacted`
  leaves the boundary.
- Support ticket references are no longer persisted as free text in audit/admin
  metadata; the provider-free contract stores `supportTicketIdPresent` and,
  when a trusted tenant and technical ticket reference exist,
  `supportTicketIdHash`. Unsafe ticket-like text falls back to presence-only and
  is not copied into durable metadata.

### WhatsApp

- WhatsApp logs and audit entries must use provider id hashes, idempotency key
  hashes, normalized media families and status codes.
- Current provider-free WhatsApp adoption exposes provider/profile codes,
  presence flags, counters, gate states, media/status metadata and
  tenant-scoped hashes for idempotency, provider event and provider message
  references in `metadataRedacted`.
- Phone number, contact name, message body, caption, raw webhook payload,
  signature value and provider headers are forbidden.
- Unknown or invalid provider shape must fail before AI, RAG, billing consumption
  or file processing.

### Files

- File intake uses `files_intake_safe`; access/download/delete uses
  `files_access_safe`.
- Quarantine, retention and deletion states are allowed as codes.
- Current provider-free files adoption exposes booleans, counters, lifecycle,
  media/mime summary, future URL/storage contract state and tenant-scoped hashes
  for file/upload/storage references in `metadataRedacted`; object keys, URLs,
  names and content remain omitted.
- URL/path/object key/file content are forbidden in logs, audit, admin and export
  manifests.
- Future deletion plans can list derivative classes to remove, but not provider
  paths or object keys.

### Billing

- Billing metadata uses `billing_event_safe`.
- Payment status can control access only through billing/trial policy, never
  through metadata from the client.
- Raw Mercado Pago payload, payer data, checkout URL, webhook secret and payment
  method details are forbidden.

### RAG And AI

- RAG source metadata uses `rag_source_safe`.
- Source type, evidence class, citation count and permission outcome are allowed;
  query text, retrieved chunk text, embeddings and private document content are
  forbidden.
- AI Coordinator, agents and FarmacoVet use `ai_agent_safe`.
- Safety events store trigger codes, role/profile mode and block codes, not raw
  clinical text or model drafts.
- Current provider-free RAG adoption exposes package status, retrieval status,
  source/evidence/citation counts, source policy outcome, bucket counts and
  tenant-scoped hashes for request/source/document/evidence references in
  `metadataRedacted`; query text, matched terms, sanitized excerpts, findings,
  source URLs, document ids and raw source/evidence ids remain omitted.
- RAG source policy and citations can be projected for admin, support, audit,
  export or coordinator-boundary use only through the safe surface projection.
  That projection exposes counts, policy outcomes, block/warning codes,
  severity, source type, bucket, evidence strength and tenant-scoped hashes. It
  does not expose raw source/document/evidence/citation ids, source references,
  labels, titles, URLs, query terms, excerpts, findings or user document
  content. Without trusted tenant scope, hashes are omitted.
- Current provider-free AI Coordinator adoption exposes decision, route, intent,
  risk, source-family and counter metadata in `metadataRedacted`; raw clinical
  text, final draft, model output, tool trace and medication instructions remain
  omitted.
- Current provider-free specialist-agent adoption exposes FarmacoVet, triage,
  diagnosis and compliance status, outcome, mode, count and primary-code
  metadata in `metadataRedacted`; symptoms, clinical summaries, medication
  names, active ingredients, dose/protocol text, field names, findings, final
  drafts, model outputs and tool traces remain omitted.

### Quality

- Quality gates use `quality_gate_safe`.
- Release readiness can store blocker codes, provider-free state, approval state
  and rollback readiness.
- Raw eval transcripts, prompts, model outputs and real clinical data remain
  forbidden.

## Failure Modes

The helper must fail closed for:

- unknown redaction profile;
- unknown event family in a sensitive path;
- missing correlation id;
- missing `organization_id` for tenant-scoped events;
- metadata key not allow-listed for the selected profile;
- forbidden value pattern detected, such as URL, token, object key, raw payload
  marker, base64 blob or full provider body;
- attempt to mark raw content as safe by setting `metadata_redacted=true` from
  client input;
- cross-tenant denial metadata that identifies the foreign tenant or target.

For operational logs, the system may emit a minimized redaction failure code. For
sensitive actions that require durable audit, the business action must fail or be
queued in a documented recovery path if it cannot be audited safely.

## Done Criteria For Full Adoption

The first provider-free helper exists, but full adoption is not complete until
all items below are true:

- all log/audit/admin/WhatsApp/files/billing/RAG/quality callers use the helper
  before persistence, response projection, queue diagnostic metadata or external
  sink;
- profile registry covers every context listed in this document;
- unknown profile and unknown key fail closed in sensitive paths;
- forbidden data tests cover clinical text, provider payload, payment data,
  prompts, model output, file metadata/URL/path, credentials and cross-tenant
  leakage;
- unit tests prove no provider, DB, storage, queue, LLM, embedding or vector call
  is possible from the helper;
- audit read revalidates redaction at read time;
- support/export paths cannot bypass the helper;
- ADR and acceptance criteria are updated;
- security review confirms no raw sensitive data is introduced in fixtures,
  logs, docs examples or tests.

Current done means the shared helper, audit integration, billing integration,
quality integration, files safe-log projection, WhatsApp safe-log projection,
RAG clinical safe-log projection, AI Coordinator audit-safe projection, unit
tests for FarmacoVet, triage, diagnosis and compliance `ai_agent_safe`
projections, admin/support/export/audit-read `governance_surface_safe`
adoption, tenant-scoped reference hash helper, audit-read cursor context
binding, WhatsApp/files tenant-scoped hash adoption, RAG safe-log tenant-scoped
hash adoption, billing audit metadata tenant-scoped hash adoption,
support-ticket tenant-scoped hash adoption, architecture, ADR, acceptance,
RAG safe-surface projection, scorecard, operational thread and review are
updated. Salt readiness now has a provider-free production boundary that
allows placeholders only outside production and fails closed for production
without reviewed secret management and rotation. Runtime provider integrations
remain explicitly out of scope. Safe repository/endpoint surface contracts now
require tenant scope, correlation id and safe projections before future
persistence, HTTP, queue, support, export or observability boundaries.

## Tenant-Scoped Hash Policy

Durable technical references must not be copied into logs, metadata, audit
projection, support context or export manifests as raw strings. When a future
module needs to persist or expose a reference to provider event id, provider
message id, idempotency key, file id, object key, support ticket, RAG source id,
document id or cursor, it must use a tenant-scoped hash with:

- trusted `organizationId`;
- explicit reference kind;
- server-side salt material and salt version;
- no raw reference in output;
- no salt material in output;
- no cross-tenant/global digest reuse unless a later ADR approves it.

The current implementation is provider-free and uses deterministic placeholder
salt material only for contracts/tests. Salt readiness is now evaluated by a
provider-free contract that never returns salt material and blocks placeholder
salts in production. Real salt storage, provider wiring and final secret
manager selection remain future work.

Audit-read cursor binding is the first adopter. The cursor is accepted only when
it was issued for the same tenant, actor, correlation id, filters, projection
and order. Cursor mismatch or malformed cursor fails before query/projection and
surfaces only safe metadata such as `cursorRequested`, `cursorValid`,
`cursorOutcome` and `cursorBound`.

WhatsApp and files are the next adopters. WhatsApp safe logs expose hashes for
idempotency, provider event and provider message references when tenant scope is
known. File upload/access contracts expose file/storage-object hashes and do not
return raw future object keys or upload ids in safe surfaces.

RAG safe logs also adopt tenant-scoped hashes for request, source, document and
evidence references. Raw identifiers may remain in internal RAG contracts used
for source-policy validation and coordinator synthesis. Durable logs,
admin/support views and export manifests must use the dedicated RAG safe-surface
projection, which exposes only hashes, counts, codes and booleans.

Billing safe metadata adopts tenant-scoped hashes for provider event and
idempotency references, including last/converted provider event fields. Raw
provider event ids and idempotency keys may remain in internal webhook and
idempotency contracts, but durable audit/admin/support/export surfaces must use
the hash fields.

Support access metadata adopts tenant-scoped hashes for technical support ticket
references. Raw `supportTicketId` may remain in internal support justification
contracts while access is evaluated, but durable audit/admin/support/export and
audit-read projections must use `supportTicketIdHash` or presence-only metadata
when the value is unsafe for hashing.

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Each module builds its own redaction logic | Drift and sensitive leakage | One central registry, import rule and tests per profile |
| Unknown keys are silently persisted | Raw provider/clinical/payment data leaks | Fail closed for sensitive paths and record redaction violation codes |
| Reason codes become free text | Clinical or payment data leaks through "safe" fields | Enforce enum registry and reject long/free-form values |
| Hashes become stable trackers | Re-identification across exports or tenants | Use scoped hashes/salts and avoid cross-tenant/global correlation unless approved |
| Audit read trusts stored `metadata_redacted` | Historical bad metadata leaks at read time | Reapply projection profile on every read |
| Support access bypasses profile | Internal backdoor | Require support profile, scope code, expiry, audit and redacted projection |
| Export manifests become real exports too early | Bulk leakage | Keep manifest-only until export ADR/spec/tests/legal review |
| Observability provider receives raw metadata | Subprocessor/LGPD exposure | Helper before external sink, provider DPA and retention review before integration |
| RAG metadata includes chunks or prompts | Private knowledge or prompt injection leak | Store only source codes, ids/hashes, evidence class and citation counts |
| Repository or endpoint accepts internal rich packages | Raw clinical/provider/RAG data leaks at persistence or HTTP boundary | Gate future payloads through safe surface contracts |

## Next Tests

Next executable work should add provider-free tests for:

- one allow/deny case for every profile in this document;
- forbidden field injection across logs, audit, admin, WhatsApp, files, billing,
  RAG, AI and quality;
- unknown profile, unknown key and missing correlation id fail-closed behavior;
- tenant-scoped audit without `organization_id`;
- cross-tenant denial that does not reveal foreign tenant identity;
- support grant wrong-tenant, wrong-scope, expired, closed and missing approval;
- audit read re-redaction of stored metadata at read time;
- tenant-scoped hash helper deny/allow behavior for technical references;
- audit read cursor binding for tenant, actor, filters, projection, order and
  correlation id, including malformed cursor and raw cursor leakage checks;
- WhatsApp safe logs that omit raw idempotency, provider event and provider
  message references while exposing tenant-scoped hashes;
- file upload/access contracts that omit raw upload ids, object keys, URLs,
  tokens, original names and raw content while exposing tenant-scoped hashes;
- RAG safe logs and RAG safe-surface projections that omit raw request ids,
  source ids, document ids, evidence ids, citation ids, source references,
  labels, URLs, excerpts, findings and query terms while exposing hashes,
  counts, codes and booleans only;
- billing audit metadata that omits raw provider event ids, idempotency keys,
  last provider event ids and converted-by provider event ids while exposing
  tenant-scoped hashes;
- support access metadata that omits raw ticket ids while exposing
  tenant-scoped ticket hashes, and falls back to presence-only for unsafe ticket
  text;
- tenant-scoped salt readiness that allows placeholder material only outside
  production, denies production without trusted manager/rotation and never
  serializes raw salt material;
- safe surface contracts that require tenant scope and correlation id, allow
  only safe projections for repository/endpoint consumers and deny raw clinical
  text, provider payloads, prompts, URLs, secrets, raw RAG IDs/references,
  cross-tenant flags and provider runtime flags;
- future export manifest that cannot produce file, URL, bucket, object key, job
  or byte stream;
- provider-free purity, proving no network, DB, storage, queue, LLM, embeddings,
  vector DB, WhatsApp or Mercado Pago adapter can be called;
- regression fixtures with tokens, URLs, provider payloads, base64, prompts,
  retrieved chunks, payment details, OCR/transcription and clinical narratives.

## Related Documents

- `docs/architecture/audit-event-policy.md`
- `docs/architecture/security-test-matrix.md`
- `docs/architecture/phase-7-admin-audit-security.md`
- `docs/architecture/phase-8-production-hardening.md`
- `docs/architecture/tenant-isolation-policy.md`
- `docs/architecture/data-retention-policy.md`
- `specs/acceptance/phase-7-acceptance.md`
- `specs/acceptance/audit-trial-invariants-acceptance.md`
