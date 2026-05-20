# Post-Phase 8 Admin/Audit Provider-Free Review

Date: 2026-05-20
Reviewer: security-lgpd-docs-reviewer
Scope: admin dashboard, audit read, support access, operational logs and future
redacted export in provider-free code, test and documentation mode.
Status: provider-free review artifact only; does not approve live admin tooling, support
console, production audit store, storage, export files, signed URLs, providers
or real data.

## Executive Review

The hardening direction is acceptable for provider-free contract work. The admin
surface remains an operational control plane, not a clinical authority layer and
not a cross-tenant support console. Audit read is treated as sensitive read
access, not as a harmless log viewer.

The required posture is fail-closed: derive tenant scope server-side, check
capability before loading private data, return only redacted projections and
audit sensitive views or denials with minimized metadata.

## Findings

| ID | Severity | Area | Finding | Required control |
| --- | --- | --- | --- | --- |
| P8-ADM-001 | Critical | Tenant scope | Admin dashboard or audit read can leak cross-tenant data if client `organization_id` is trusted. | Derive tenant scope server-side from membership, trusted route context, persisted target mapping or approved support grant. |
| P8-ADM-002 | Critical | Support access | Support can become a permanent internal backdoor. | Require support role, target tenant, reason code, ticket hash, least-privilege scope, expiry, approval when elevated and audit for request/open/view/deny/close/expiry. |
| P8-ADM-003 | Critical | Export | Future export can bypass redaction by creating real files or URLs too early. | Keep export as manifest/contract only until separate ADR/spec; no storage object, bucket, object key, signed URL, download URL, provider job or byte stream in this phase. |
| P8-ADM-004 | High | Audit read | Audit read can become bulk export if filters and pagination are loose. | Apply tenant scope before filters, paginate, limit result size, redraft metadata and audit sensitive reads. |
| P8-ADM-005 | High | Log hygiene | Admin/audit logs can store clinical, payment, provider or prompt content. | Enforce metadata allow-list before persistence or sink; store ids, reason codes, outcomes and correlation ids only. |
| P8-ADM-006 | High | Clinical boundary | Owner/admin/support roles can be mistaken for veterinarian authority. | Keep operational role, billing role, audit role, support role and clinical profile validation as separate gates. |
| P8-ADM-007 | Medium | Denial leakage | Cross-tenant denial messages can reveal resource existence. | Return generic denial/not found and avoid foreign tenant ids, names, counts or target details in response/log/audit. |
| P8-ADM-008 | Medium | Provider-free drift | Observability, support desk or storage SDKs can enter through admin features. | Block provider SDKs, credentials, URLs and network calls until approved ADR, spec and tests exist. |

## Required Contract Checks

Admin dashboard read must verify:

- actor and membership resolved server-side;
- target tenant resolved from trusted data;
- requested sections allowed for role;
- clinical authority not inferred from admin role;
- output redacted and metadata-first.

Audit read must verify:

- tenant scope before filters;
- same-tenant audit projection only;
- support grant required for internal tenant audit reads;
- no raw clinical/payment/provider/prompt/file fields;
- sensitive reads and denials are audited.

Support access must verify:

- reason code and ticket hash;
- starts_at and expires_at;
- least-privilege scope;
- active status at read time;
- approval for elevated or break-glass scope;
- audit trail for every sensitive view.

Future export must verify:

- redaction profile selected before any job planning;
- export is a manifest/contract in this phase;
- no real provider, storage, file, URL, byte stream or download;
- raw clinical, document, payment and provider data require a later approved
  LGPD/legal/clinical workflow.

## Go/No-Go Position

Go for:

- documentation/spec hardening;
- provider-free TypeScript contracts;
- provider-free unit tests;
- acceptance criteria;
- ADR registration;
- operational report and review.

No-go for:

- live endpoint implementation;
- real audit reads;
- real support session;
- real storage/export;
- signed URL or download URL;
- observability/support desk provider;
- real tenant data;
- admin role granting clinical authority.

## Residual Risks

- Runtime enforcement is not proven by this documentation pass.
- Repository, endpoint, middleware and persistence enforcement are still future.
- No production audit store or append-only constraint exists in this scope.
- No legal/DPO approval exists for real export or support workflows.
- Final role names and permissions still need approval before implementation.
