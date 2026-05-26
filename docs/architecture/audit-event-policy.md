# Audit Event Policy

Date: 2026-05-19
Owner: F1.4-D Persistence Risk Builder
Status: policy draft for future implementation

## Scope

This document defines the audit invariants for QuickVet Pro persistence and
service layers. Current post-phase slices may add provider-free contracts and
unit tests, but this policy still does not create migrations, providers,
production audit storage or real audit data.

The current Prisma planning schema names the persisted audit table `AuditLog`. Product and service contracts may use `AuditEvent` as a DTO name, but persisted records must map to `AuditLog` until a future ADR changes the naming.

## Core rule

`AuditLog.organizationId` is nullable only because some security or auth events happen before an organization can be resolved. Null `organizationId` is an exception, not a general permission.

Any event that touches tenant data, tenant configuration, tenant billing, tenant files, tenant clinical workflow, tenant WhatsApp routing, tenant AI/RAG workflow or tenant administration must include `organizationId`.

## Allowed global audit events

An audit event may omit `organizationId` only when all of these are true:

- no organization has been selected or resolved yet;
- the action does not read, write, infer, expose or mutate tenant data;
- the target is not a tenant-scoped resource;
- the event metadata cannot reveal tenant existence;
- the action is one of the approved global categories below.

Approved global examples:

| Category | Example action | Required notes |
| --- | --- | --- |
| `AUTH` | failed login before tenant resolution | Store actor if known, never token, cookie or password. |
| `AUTH` | provider callback rejected before user mapping | Store provider name and reason code only. |
| `SECURITY` | invalid webhook signature before tenant mapping | Store provider and correlation id, no raw payload. |
| `SECURITY` | rate limit at public endpoint | Store route family and hashed network metadata only. |
| `ADMIN` | system job started with no tenant target | Only for jobs that do not process tenant data. |

If an event has both a global actor and a tenant target, it is tenant-scoped and must include `organizationId`.

## Tenant-scoped audit events

The following actions must be tenant-scoped:

| Area | Required audit examples |
| --- | --- |
| Organization | organization created, updated, suspended, reactivated, deleted or export requested |
| Membership | invite created, invite accepted, role changed, member suspended, member removed |
| Clinical profile | profile submitted, evidence uploaded, profile approved, rejected, expired or revalidated |
| Trial | trial started, usage counted, usage ignored as duplicate, expired by days, expired by messages, manual adjustment |
| Billing | subscription created, activated, past due, canceled, provider webhook accepted, duplicate or rejected |
| Files | file upload accepted, rejected, scanned, quarantined, downloaded, deleted or retention expired |
| WhatsApp | inbound event accepted, duplicate ignored, invalid signature, outbound send attempted, send failed |
| AI and clinical safety | clinical gate denied, emergency escalation detected, compliance block, prompt injection block, unsafe answer blocked |
| RAG | retrieval attempted, retrieval denied, source policy violation, cross-tenant source blocked |
| Admin/support | tenant data viewed, sensitive setting changed, support access opened or closed |

Tenant-scoped audit writes must fail closed when `organizationId` is missing.

## Same-tenant invariants

For tenant-scoped events:

- `AuditLog.organizationId` must match the tenant of the target resource.
- `actorUserId`, when present, must have an active or historically valid relationship to the tenant according to the action context.
- `targetType` and `targetId`, when present, must identify a resource in the same organization.
- denied cross-tenant attempts must be recorded under the actor's resolved organization when available, not under the attempted foreign organization.
- if the actor has no tenant context and attempts to access a tenant resource, audit a global security denial without exposing the foreign tenant id, then stop.

The audit layer must not accept client-provided `organizationId` as the source of truth. Server-side policy must derive it from session, membership, route context, provider mapping or the persisted target resource.

## Required fields by event class

| Event class | `organizationId` | `actorUserId` | `targetType` / `targetId` | `correlationId` | `metadataRedacted` |
| --- | --- | --- | --- | --- | --- |
| Global pre-tenant auth | optional | optional | optional | recommended | reason code only |
| Tenant user action | required | required when authenticated | required for resource mutation | required for sensitive actions | redacted allowed keys |
| Provider webhook | required after tenant mapping | usually null | provider event or subscription target | required | provider id/status only |
| System job on tenant data | required | null | required when target exists | required | job id/status only |
| Security denial | required when actor tenant known | optional | safe target family only | required | denial reason only |
| Clinical safety event | required | optional | conversation/message/file id only when safe | required | trigger code, no raw content |

## Metadata minimization

`metadataRedacted` may contain stable, low-sensitivity keys that help investigation without exposing clinical, payment or identity secrets.

Allowed examples:

- `reasonCode`;
- `outcome`;
- `duplicate`;
- `provider`;
- `providerEventId`;
- `providerMessageIdHash`;
- `resourceStatus`;
- `oldRole` and `newRole`;
- `profileType`;
- `validationStatus`;
- `trialStatus`;
- `messagesConsumedBefore`;
- `messagesConsumedAfter`;
- `usageKind`;
- `counted`;
- `quantity`;
- `riskTriggerCode`;
- `filePurpose`;
- `fileSensitivity`;
- `storageProvider`;
- `routeFamily`.

Prohibited examples:

- tokens, cookies, API keys, JWTs or secrets;
- passwords or one-time codes;
- raw clinical text;
- prompts, tool traces or full model output;
- raw WhatsApp, Mercado Pago, storage or auth provider payloads;
- full phone, email, CRMV, RA or document number when not masked;
- image, audio, PDF, exam, laudo or validation document contents;
- card, payer document, payer address or full payment details;
- foreign tenant names, ids or counts in cross-tenant denial messages.

## Read policy

Audit reads are tenant-scoped by default:

- tenant admins can read only their own organization audit events;
- support/admin views must require explicit permission, justification and tenant scope;
- global security audit views are internal-only and must not be exposed to tenant users;
- cross-tenant audit queries must return denial or empty results without confirming that another tenant exists.

### Provider-free audit read contract

Until a future implementation task is approved, audit read remains a contract
only. It must not connect to a production audit store, observability provider,
storage provider, support desk, export provider or real tenant dataset.

Required future inputs:

- actor identity resolved by server-side auth;
- active tenant membership or active support grant resolved on the server;
- requested time window, action filters, target family and pagination;
- correlation id;
- request purpose for sensitive views or support access.

Required future checks:

1. derive tenant scope from membership, trusted route context, persisted target
   mapping or approved support grant;
2. ignore or reject client-provided `organizationId` when it is used as an
   authority signal;
3. deny cross-tenant reads before event rows are loaded whenever possible;
4. apply filters after tenant scope and capability checks;
5. select a redaction profile by event family;
6. write a minimized audit event for sensitive read, filter use, export request
   or denial.

### Next provider-free audit read milestone

The next audit read milestone remains documentation and contract planning only.
It is intended to harden the read policy before any endpoint, audit store,
support console, storage/export workflow, provider call or real tenant dataset
exists.

Tenant-safe filters:

- `organizationId` is never accepted from the client as an authority signal;
- the effective tenant scope is injected by server-side policy before filters;
- filters may narrow the scoped result set, but must never widen it;
- target filters must be checked against trusted target-to-tenant mapping before
  a read plan is allowed;
- free-text search over raw clinical, provider, payment, prompt, file or support
  note content is not part of the contract;
- applied filter keys may be audited, but filter values must be minimized,
  hashed or converted to reason/status codes when sensitive.

Allowed provider-free filter families:

- time window: `occurredFrom`, `occurredTo`;
- audit taxonomy: `action`, `targetType`, `outcome`, `reasonCode`;
- actor metadata: `actorUserId`, `actorRole`;
- correlation: `correlationId`, `requestChannel`;
- support context: `supportGrantId`, `supportScopeCode`;
- data family: `eventFamily`, `redactionProfile`;
- severity/status: `severity`, `resourceStatus`.

Pagination and result limits:

- every audit read must include a bounded page request or receive a safe default;
- default page size should be small enough for manual review;
- maximum page size must be fixed by policy and not overridable by role alone;
- cursors or offsets must be scoped to the same tenant, same filters and same
  actor/read context;
- sort order must be deterministic, preferably `occurredAt` plus
  `auditEventId`;
- bulk reads, all-time reads and unbounded result sets are export attempts and
  must be denied or routed to the future export contract;
- page metadata may include current page size and safe cursor state, but must
  not include foreign tenant counts, global totals or existence hints.

Projection redaction:

- projection is allow-list first, not remove-list first;
- each event family must map to a redaction profile before rows are returned;
- unknown event family, unknown metadata key or redaction failure must deny the
  read or return an empty safe projection;
- `metadataRedacted` must be revalidated at read time, even if write-time
  redaction already happened;
- result rows must not expose full identifiers when a stable masked or opaque id
  is enough for investigation.

Current provider-free implementation:

- `evaluateAuditReadPolicy` builds only a tenant-scoped query contract and does
  not execute database reads.
- `buildAuditReadProjection` returns a minimized projection contract plus
  `metadataRedacted` using `governance_surface_safe`.
- `projectAuditReadRecord` projects an already-loaded audit record and reapplies
  audit metadata redaction before returning row-level `metadataRedacted`.
- `buildAuditReadCursor` emits an opaque provider-free cursor envelope
  `audit_read_cursor_v1` bound to tenant, actor, correlation id, filters,
  projection and deterministic order.
- `evaluateAuditReadPolicy` accepts a cursor only when the envelope matches the
  current read context; malformed or context-mismatched cursors fail before
  query/projection and expose only safe cursor state.
- Accepted cursors are represented in the query contract as
  `qvhash_v1_audit_cursor_*`; raw cursor envelopes are not returned.
- Unsafe legacy keys inside stored metadata are omitted at read time; unsafe
  allowed values such as URLs/tokens are replaced by deterministic redaction
  markers.
- This read-time behavior is intentionally provider-free and still does not
  create endpoint, repository, audit store, support console, storage, URL,
  export file or provider job.
- Future audit write/read repositories and endpoints must first validate the
  payload with the safe surface contract. A rich internal package, raw provider
  payload, prompt, raw clinical text, raw RAG ID/reference, URL, storage object,
  export job or support note must be denied before audit persistence or HTTP
  response construction.

Audit-read cursor binding:

- cursor scope includes organization, actor kind/user, support grant state when
  applicable, correlation id, normalized filters, projection mode/fields and
  order;
- cursor reuse across actor, tenant, filter, projection, order or correlation
  context is treated as `deny_cursor_context_mismatch`;
- malformed cursor is recorded as safe cursor outcome metadata and still denied
  before query/projection;
- cursor metadata must never include cursor bytes, decoded JSON, raw ids from a
  foreign tenant, filter values that identify another tenant, provider payloads
  or clinical text;
- production cursor signing/salt storage and rotation remain future hardening
  tasks before any real endpoint.

Internal support wrong-scope behavior:

- a support grant for one tenant cannot read another tenant;
- a support grant for one module or action cannot read audit families outside
  that scope;
- a support grant for dashboard/status review cannot read audit rows unless it
  explicitly includes `audit.read_redacted`;
- expired, closed, missing-required-authorization, wrong-tenant and wrong-scope grants all
  fail closed before rows are loaded;
- denial audit metadata must use reason codes such as
  `support_scope_mismatch`, `support_tenant_mismatch` or
  `support_grant_expired` without revealing the attempted foreign resource.

Export boundary:

- audit read is for paginated investigation, not dataset extraction;
- repeated pagination that exceeds a policy threshold must be treated as an
  export-like attempt and denied or routed to the future export manifest
  contract;
- export manifests must re-derive tenant scope, reapply filters, choose a
  redaction profile, set expiry and record audit events, but this milestone
  creates no file, object key, URL, byte stream, provider job or real storage
  artifact.

Allowed audit projection fields:

- `auditEventId`;
- `organizationId` for the actor's tenant only;
- `actorUserId`;
- `actorRole`;
- `action`;
- `targetType`;
- `targetId` when safe;
- `outcome`;
- `reasonCode`;
- `correlationId`;
- `occurredAt`;
- `metadataRedacted`.

Forbidden projection fields:

- raw clinical text, message body, prompt, model output or tool trace;
- file content, image, audio, PDF, exam, laudo, OCR or transcription;
- raw WhatsApp, Mercado Pago, auth, storage, LLM, embedding or observability
  provider payload;
- card data, payer document, payment method details or full provider webhook;
- tokens, cookies, API keys, JWTs, signatures, one-time codes or secrets;
- foreign tenant ids, names, counts, resource attributes or existence hints.

Audit read must not become an export path. A future export request must use the
separate redacted export workflow, with its own permission, purpose, expiry and
audit trail.

## Failure policy

Audit writes for sensitive actions should be part of the same transaction when practical. If a sensitive action succeeds but audit write fails, the system must either roll back the action or create a durable retry record that does not expose sensitive data.

Clinical safety blocks, trial expirations, billing state changes, role changes, profile validation decisions and file access decisions must not silently proceed without an audit path.

## Implementation notes for future builders

- Keep a registry of allowed `AuditLog.action` values before provider integrations.
- Keep a registry of allowed `targetType` values before admin UI reads are implemented.
- Add service-level validation because nullable `organizationId` cannot express this policy by schema alone.
- Add tests for tenant-scoped audit without `organizationId`, cross-tenant target mismatch and redacted metadata allow-listing.
- Keep audit-read cursors bound to the exact read context and represented only
  by tenant-scoped hashes after validation.
- Treat audit records as append-only unless a future retention/anonymization ADR defines a controlled exception.
