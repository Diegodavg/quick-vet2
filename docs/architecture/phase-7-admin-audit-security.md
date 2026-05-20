# Phase 7 Admin And Audit Security Architecture

Date: 2026-05-19
Owner: security-lgpd-reviewer
Status: architecture plan for Phase 7; documentation only.

## Purpose

This document defines the security, LGPD and clinical-boundary architecture for Phase 7 admin dashboard, operational logs, audit reads and future internal support access.

Phase 7 may define provider-free contracts, data minimization rules, RBAC boundaries, support justification, audit append-only behavior, future export controls and test expectations. It must not connect real providers, store real audit data, expose live support tooling, export tenant data or add external observability/logging sinks.

## Scope

In scope:

- tenant-scoped admin dashboard access;
- RBAC for tenant admins, billing, audit readers, support and security;
- internal support access with justification;
- audit append-only rules;
- log and audit minimization;
- financial data redaction;
- cross-tenant denial behavior;
- future export, retention and deletion expectations;
- separation between administrative role and clinical authority;
- provider-free test criteria.

Out of scope:

- live database-backed admin console;
- production audit storage or retention jobs;
- real export generation or download;
- real support desk integration;
- real observability provider;
- live auth, billing, WhatsApp, storage, LLM, RAG or Mercado Pago calls;
- Prisma migrations or queue workers.

## Design Posture

Admin is an operational control plane, not a clinical or cross-tenant bypass.

Phase 7 and the post-Phase 8 hardening pass must keep admin/audit as
provider-free contracts. A contract may describe inputs, decisions, redacted
outputs, audit events and failure behavior, but it must not require a real auth
provider, database, storage provider, observability sink, support desk, export
artifact, signed URL or tenant data.

The final admin access decision must combine independent dimensions:

```text
authenticated actor
  + server-derived tenant membership
  + operational role and capability
  + target resource tenant
  + support grant when platform/internal access is requested
  + purpose and justification
  + data classification and redaction profile
  + clinical profile gates when clinical support is requested
  -> allow redacted projection, deny, or require escalation
```

An administrative role can manage organization resources within policy. It cannot:

- create veterinarian authority;
- approve clinical profile validation by itself unless a specific validation workflow allows it;
- bypass emergency referral or compliance review;
- authorize autonomous prescription;
- read another organization's data;
- view raw clinical, document or payment content by default;
- edit or delete audit records silently.

## Provider-Free Contract Package

The admin/audit boundary is split into four contracts. Each contract must be
implemented later behind server-side policies and tested with synthetic ids
before any provider is connected.

### Admin Dashboard Read Contract

Purpose: return an operational tenant dashboard projection.

Trusted inputs:

- authenticated actor id resolved server-side;
- tenant membership and role resolved server-side;
- target organization resolved from trusted route or stored resource mapping;
- requested dashboard sections, filters and pagination;
- correlation id.

Required decision order:

1. resolve actor and active membership on the server;
2. resolve target organization from trusted data;
3. deny if actor tenant and target tenant do not match;
4. evaluate operational capability, billing/trial visibility and audit-reader
   capability independently from clinical profile;
5. select allow-listed dashboard fields and redaction profile;
6. return only operational metadata;
7. append audit event for sensitive dashboard views or denials.

Allowed output families:

- organization status and setup readiness;
- member counts, role counts and validation status counts;
- billing/trial state as redacted commercial metadata;
- WhatsApp/files/AI/RAG/FarmacoVet readiness as status codes;
- audit and operational log counts/status summaries;
- support access state for the current tenant.

Forbidden output families:

- raw clinical conversation text, messages, prompts, tool traces or model output;
- files, images, audio, PDFs, exams, validation document content or OCR text;
- payment instrument data, payer documents, raw Mercado Pago payloads or card
  data;
- raw provider payloads, tokens, cookies, secrets, storage paths or URLs;
- data from another tenant or proof that another tenant/resource exists.

### Audit Read Contract

Purpose: read audit projections without exposing raw event payloads.

Trusted inputs:

- actor id, role and membership resolved server-side;
- tenant scope derived from server context, not from client input;
- audit action filters and time window;
- support grant id only when internal support reads tenant audit;
- correlation id.

Required behavior:

- tenant admins and audit readers see only their own tenant audit projection;
- filters are applied server-side and cannot remove tenant scope;
- result rows are paginated and redacted before return;
- each sensitive read or denied read writes a new audit event;
- global security audit is internal-only and cannot be exposed to tenant users.

Audit read output may include action, actor id, actor role, target family,
target id when safe, outcome, reason code, correlation id, occurred_at and
metadata_redacted. It must not include raw clinical content, provider payloads,
payment data, secrets, prompts, full identifiers or foreign tenant details.

#### Audit Read Provider-Free Next Milestone

The next provider-free milestone turns audit read into a stricter contract for
filters, pagination, projection redaction, support wrong-scope denial and export
limits. It does not create a real endpoint, audit store, support tool, storage
artifact, provider dependency or dataset.

Decision order:

1. resolve actor and operational capability;
2. resolve tenant scope from membership or active support grant;
3. validate support grant tenant and scope when support is the actor path;
4. normalize filters into an allow-listed filter plan;
5. reject filters that attempt to replace or broaden tenant scope;
6. select redaction profile for each event family;
7. apply bounded pagination and deterministic sort;
8. return only redacted projection rows;
9. audit sensitive read, filter use, pagination threshold denial or support
   wrong-scope denial with minimized metadata.

Tenant-safe filter rules:

- filters are only narrowing constraints after tenant scope is fixed;
- client-provided tenant, role, support scope or target tenant is not authority;
- target filters require trusted same-tenant target mapping before rows are
  planned;
- free-text search over clinical narratives, files, prompts, provider payloads,
  support notes or payment content is outside the contract;
- filter audit metadata records filter keys and safe reason/status codes, not
  raw sensitive values.

Pagination rules:

- page size has a safe default and a policy maximum;
- cursor or offset state must bind to actor, tenant, filters, sort and
  correlation context;
- unbounded reads, all-time reads and policy-threshold page walking are export
  attempts;
- result metadata must not expose global totals, foreign tenant counts or
  existence hints.

Projection redaction rules:

- projection is allow-list first;
- unknown event family, unknown metadata key or redaction profile failure fails
  closed;
- write-time redaction does not remove the need for read-time validation;
- rows expose only investigation metadata, opaque/masked identifiers where
  possible, outcome, reason code and correlation id.

Support wrong-scope rules:

- a support grant scoped to billing/status cannot read audit rows;
- a support grant scoped to dashboard/status cannot read audit rows unless
  `audit.read_redacted` is explicitly present;
- a support grant scoped to one event family cannot read a broader audit family;
- wrong-tenant, wrong-scope, expired, closed or missing-required-authorization grants deny
  before row planning;
- denial response is generic and audit metadata uses reason codes only.

Export limit rules:

- audit read is not an export path;
- export-like page walking or excessive result limits must be denied or routed to
  the future export manifest contract;
- future export planning must re-derive tenant scope, reapply filters, select
  redaction and expiry, and stay manifest-only in provider-free mode.

### Support Access Contract

Purpose: allow exceptional internal support only for a defined tenant, purpose
and time window.

Support access requires all fields below before any tenant data is read:

- platform support or security role resolved server-side;
- target organization id resolved from trusted support workflow;
- reason code from an approved allow-list;
- ticket reference hash or approved incident reference;
- least-privilege scope and allowed modules;
- starts_at and expires_at;
- approver for elevated, security or break-glass scopes;
- correlation id;
- append-only audit for request, open, view, deny, close and expiry.

Support access must fail closed when the grant is missing, expired, closed,
wrong-tenant, wrong-scope or not approved. Support views must be redacted and
must not grant clinical authority, execute clinical AI, run RAG/FarmacoVet,
change clinical validation, export raw data or browse tenants globally.

### Future Export Contract

Purpose: define the shape of a future export without creating a real file or
provider dependency in this phase.

Phase 7 hardening may document export requests and projected manifests only.
It must not create real export files, storage objects, buckets, object keys,
signed URLs, download URLs, provider jobs, network calls or byte streams.

Required future controls:

- tenant scope derived server-side;
- requester permission and purpose;
- data-subject or organization scope;
- filters re-applied server-side;
- redaction profile selected before job planning;
- explicit expiry;
- audit events for request, creation, download and expiry;
- legal/DPO review for raw clinical, document, payment or validation proof
  export.

Default future exports are redacted metadata exports. Raw clinical content,
documents, media, prompts, provider payloads, secrets, payment details and
foreign tenant data are out of scope until a separate approved spec exists.

## Admin Capability Model

| Capability | Source of authority | Allowed access | Explicitly forbidden |
| --- | --- | --- | --- |
| Organization owner | Tenant membership | Own organization settings, member lifecycle, billing recovery, tenant audit projection | Foreign tenant data, payment instruments, clinical authority by role alone |
| Organization admin | Tenant membership | Delegated member/configuration actions inside own tenant | Owner self-escalation, cross-tenant reads, raw audit payloads |
| Billing manager | Tenant membership | Plan, subscription status, invoice/status metadata when redacted | Card, payer document, raw webhook, clinical content |
| Audit reader | Tenant membership | Own tenant audit projection and filtered security events | Raw clinical content, global security audit, foreign tenant events |
| Internal support | Platform role plus active grant | Time-bound redacted tenant support view for the approved scope | Global tenant browsing, permanent access, raw clinical/document/payment content by default |
| Security admin | Platform role plus incident scope | Minimized security events and incident correlation | Bulk clinical data reads, billing instruments, tenant export without approved workflow |
| Clinical user | Clinical profile policy | Clinical support according to profile and validation status | Authority from admin/support/billing role alone |

## Access Decision Pipeline

Every admin or audit read must follow this order:

1. Authenticate the actor.
2. Resolve internal actor id.
3. Resolve active tenant membership on the server for tenant-admin flows.
4. Resolve target resource tenant from persisted target, route context or trusted mapping.
5. Reject if actor tenant and target tenant do not match.
6. For internal support, validate active support grant before reading tenant data.
7. Evaluate capability-level permission.
8. Select the redaction profile for the resource family.
9. Return only redacted projections.
10. Write an append-only audit event for sensitive views, mutations, denials and exports.

Client-provided `organizationId`, role, support scope or target id is never the source of truth.

## Internal Support Grant Contract

Future support access should be represented as an explicit grant:

| Field | Requirement |
| --- | --- |
| `grantId` | Internal opaque id. |
| `supportActorId` | Internal user id of the support actor. |
| `targetOrganizationId` | Required; one tenant only. |
| `reasonCode` | One of the approved support reasons. |
| `ticketRefHash` | Hash or opaque reference; no clinical or payment free text. |
| `scope` | Narrow capability list such as `audit.read_redacted` or `billing.status_read`. |
| `expiresAt` | Required and short-lived. |
| `approvedBy` | Required for elevated or incident scopes. |
| `status` | `requested`, `active`, `expired`, `closed` or `denied`. |
| `correlationId` | Required for investigation without raw content. |

Support flow:

```text
request support grant
  -> validate platform support role
  -> validate reason and target tenant
  -> approve or deny
  -> open time-bound grant
  -> read redacted projection only
  -> audit every sensitive view
  -> close or expire grant
```

Support free text is high risk and should be avoided in Phase 7. If a future workflow needs notes, it must use a redacted case-note policy and must not store clinical narratives, payment details or provider payload fragments in audit metadata.

Current provider-free safe metadata adoption:

- dashboard snapshots, admin decisions, support decisions, cross-tenant blocks
  and future export contracts expose a `metadataRedacted` projection with
  `governance_surface_safe`;
- audit read decisions and projection contracts expose minimized governance
  metadata with projection/filter counts and provider-free flags;
- persisted audit row projection uses `projectAuditReadRecord` to re-redact
  stored `metadataRedacted` at read time;
- support ticket text is not copied into admin/audit metadata; the current
  contract stores only `supportTicketIdPresent` until tenant-scoped ticket hash
  policy is approved;
- no database, endpoint, support console, export job, storage object, signed URL
  or provider call is created by this slice.

## Audit Architecture

Audit is append-only by default.

Allowed operations:

- create a new audit event;
- read a redacted projection according to tenant and role;
- append a correction event;
- append a lifecycle event for retention, anonymization or export;
- create a durable retry record when audit write failure policy allows it.

Forbidden operations:

- silently update historical event metadata;
- delete audit records from admin UI;
- expose raw provider payloads;
- expose raw clinical/document/payment content;
- allow tenant users to read global security audit;
- allow cross-tenant audit search by ordinary admin role.

Tenant-scoped event classes require `organizationId`. Global audit events are limited to pre-tenant auth/security events or approved system categories that do not touch tenant data and do not reveal tenant existence.

## Event Names

Suggested Phase 7 event names:

- `admin.dashboard_viewed`;
- `admin.member_role_change_requested`;
- `admin.member_role_changed`;
- `admin.member_role_change_denied`;
- `admin.audit_viewed`;
- `admin.audit_access_denied`;
- `admin.support_access_requested`;
- `admin.support_access_opened`;
- `admin.support_access_viewed`;
- `admin.support_access_closed`;
- `admin.support_access_denied`;
- `admin.export_requested`;
- `admin.export_created`;
- `admin.export_downloaded`;
- `admin.export_expired`;
- `audit.correction_appended`;
- `audit.retention_applied`;
- `audit.redaction_applied`;
- `security.cross_tenant_denied`.

## Redaction Profiles

| Data family | Admin projection | Forbidden in projection/log/audit |
| --- | --- | --- |
| Clinical conversation | conversation id, status, risk trigger code, timestamps, route family | raw clinical text, prompt, model output, tool trace |
| Files and documents | file id, purpose, sensitivity, scan/status, timestamps | image, audio, PDF, exam, laudo, validation document content |
| Billing | plan/status, masked provider reference, reason code | card data, payer document, address, payment method details, raw webhook |
| Identity | internal actor id, masked email/phone when approved, role/profile status | password, token, full document, unmasked phone/email by default |
| Validation | profile type, validation status, decision reason code | CRMV/RA proof document content, full document number |
| WhatsApp | channel id, provider message id hash, delivery/status codes | raw provider payload, full phone, contact name when not needed |
| RAG and AI | source family, citation/source ids, policy outcome | chunks, embeddings text, full retrieved content, prompt chain |
| Audit | action, actor, organization, target type/id, outcome, reason, correlation | foreign tenant detail, raw payloads, secrets, clinical/payment content |

## Cross-Tenant Denial

For cross-tenant attempts:

- deny before resource load whenever possible;
- return a generic message such as access denied or not found;
- do not confirm foreign tenant or resource existence;
- audit under the actor's resolved tenant when safe;
- if no tenant is resolved, audit a global security denial with safe resource family only;
- do not log attempted foreign tenant names, ids, counts or target attributes.

## Export Architecture For Future Work

Exports are not implemented in Phase 7. Future export must be explicit and controlled:

```text
request export
  -> verify tenant/admin/support permission
  -> verify purpose and data subject or organization scope
  -> select redaction profile
  -> queue provider-free export job
  -> create encrypted/short-lived artifact in approved storage
  -> audit request, creation, download and expiry
  -> delete artifact on expiry
```

Default export must prefer minimized metadata and tenant-owned operational records. Raw clinical content, documents, payment details and validation proofs require a later approved legal/DPO workflow.

## Retention And Deletion

Phase 7 must follow `docs/architecture/data-retention-policy.md`.

Required behavior for future implementation:

- retention jobs are tenant-aware;
- deletion or anonymization covers primary records and derived data;
- file deletion includes storage object, previews, parsed text, chunks, embeddings and caches when applicable;
- export artifacts expire and are deleted;
- audit retention keeps only lawful minimized events;
- deletion events never include raw deleted content;
- legal hold is explicit, time-bound and audited.

Audit records are not ordinary editable content. If retention requires anonymization, create a lifecycle event and preserve only fields required for security, billing, dispute or legal obligations.

## Provider-Free Phase 7 Constraints

Do:

- define interfaces, policies, event names and test scenarios;
- use synthetic tenant, actor, audit and support ids;
- model exports as future contracts only;
- require redaction and tenant gates before implementation;
- keep all scenarios local and provider-free.

Do not:

- add a production support console;
- connect external logging or support desk providers;
- add live auth, database, storage, WhatsApp, Mercado Pago, OpenAI, RAG or observability calls;
- store real clinical, document, payment or audit records;
- create real export files containing tenant data;
- add provider credentials, secrets or SDKs.

## Failure Modes

| Failure | Safe behavior |
| --- | --- |
| Tenant cannot be resolved | Deny; audit global security event only if no tenant data was touched. |
| Role cannot be confirmed | Deny by default; no tenant details in response. |
| Support grant is missing or expired | Deny; audit support denial with reason code. |
| Support grant has wrong scope | Deny before audit rows are planned; audit reason code only. |
| Audit read page exceeds limit | Deny or route to future export manifest contract; do not return rows. |
| Redaction profile is unknown | Deny read or return empty safe projection. |
| Audit write fails for sensitive mutation | Roll back or create durable retry according to future policy; never silently proceed. |
| Export redaction fails | Cancel export; audit failed export with reason code only. |
| Cross-tenant target is requested | Deny before load; generic response; minimized audit. |

## Approval Criteria

Phase 7 is ready for implementation planning only when:

1. tenant scope is server-derived for every admin and audit read;
2. RBAC splits tenant admin, billing, audit reader, support, security and clinical authority;
3. internal support requires justification, target tenant, time limit and audit;
4. audit is append-only by default;
5. admin/audit projections use allow-listed redacted metadata;
6. logs contain no raw clinical, document, payment, provider or credential content;
7. financial data is redacted;
8. cross-tenant events do not leak foreign tenant existence;
9. future export, retention and deletion flows are documented as controlled workflows;
10. no real provider, credential, export, storage or observability integration is connected.

## Open Decisions

- Final role names and permission matrix for tenant admin, billing, audit reader and support.
- Whether support grants require dual approval for all sensitive scopes or only elevated scopes.
- Final retention period for audit events and support grant records.
- Whether audit integrity will use database constraints only or also hash chaining/signing.
- Exact export formats and redaction profiles for LGPD data subject requests.
- Legal/DPO approval flow for raw clinical export or deletion exceptions.
