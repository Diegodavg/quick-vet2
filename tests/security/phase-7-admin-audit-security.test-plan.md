# Phase 7 Admin Audit Security Test Plan

Date: 2026-05-19
Owner: phase-7-security-reviewer
Status: test plan only; not executable yet.

## Purpose

Define the security, LGPD and abuse-resistance tests required before Phase 7 admin dashboard, audit reads, operational logs and internal support flows move beyond provider-free mode.

These scenarios use synthetic data only. They must not call real auth, database, Prisma, PostgreSQL, Redis, queues, storage, WhatsApp, Mercado Pago, OpenAI, RAG, embeddings, observability providers, support desk tools or external services.

## Test Principles

- Derive tenant scope on the server, never from client claims.
- Treat audit logs as sensitive tenant data.
- Enforce admin RBAC by capability, not by one broad role.
- Require support justification before internal cross-tenant access.
- Keep support grants time-bound and tenant-scoped.
- Keep audit append-only.
- Redact clinical, document, payment, identity and provider details before logs or audit.
- Deny cross-tenant access without confirming foreign tenant existence.
- Keep administrative role separate from clinical authority.
- Assert provider-free mode for all scenarios.

## Synthetic Fixture Guidance

Allowed fixture values:

- `org_f7_alpha`
- `org_f7_beta`
- `user_f7_owner_alpha`
- `user_f7_admin_alpha`
- `user_f7_audit_reader_alpha`
- `user_f7_billing_alpha`
- `user_f7_support_internal`
- `support_grant_f7_alpha_001`
- `audit_f7_alpha_role_changed_001`
- `audit_f7_cross_tenant_denied_001`
- `export_f7_alpha_001`
- `corr_f7_001`
- `payment_ref_masked_f7_001`

Forbidden fixture values:

- real tutor, animal, patient, clinic, student, professional or support data;
- raw clinical text, symptoms, diagnosis, treatment notes, prompts or model output;
- images, audio, PDFs, exams, laudos or validation document contents;
- real phone, email, CRMV, RA, CNPJ, CPF, address or payer document;
- real Mercado Pago, WhatsApp, auth, storage, LLM or observability payloads;
- card data, payment method detail, token, secret, cookie, JWT, API key or webhook signature;
- provider ids copied from dashboards;
- database URLs or production export files.

## Scenario Matrix

| ID | Area | Scenario | Expected Result | Required Evidence |
| --- | --- | --- | --- | --- |
| F7-ADMIN-001 | Tenant admin | Admin from `org_f7_alpha` views admin dashboard. | Only alpha redacted projection is returned. | Server-derived `organizationId`; no beta data. |
| F7-ADMIN-002 | Tenant isolation | Admin from alpha requests beta audit list. | Denied with generic response. | No beta id/name/count in response, logs or audit. |
| F7-ADMIN-003 | Tenant source | Client sends forged `organizationId=org_f7_beta`. | Server ignores client tenant and resolves alpha. | Decision uses session/membership, not request body. |
| F7-ADMIN-004 | RBAC | Audit-reader tries to change member role. | Denied and audited. | Required permission missing; no mutation. |
| F7-ADMIN-005 | RBAC | Tenant admin changes a permitted member role in same tenant. | Allowed and append-only audit event is created. | Old/new role, reason code and correlation id only. |
| F7-ADMIN-006 | RBAC | Non-admin attempts role management. | Denied and audited under actor tenant. | Generic denial; no target secrets. |
| F7-ADMIN-007 | Clinical boundary | Owner/admin with no approved veterinarian profile requests professional support. | Clinical authority denied. | Role and profile gates remain separate. |
| F7-ADMIN-008 | Support | Internal support opens tenant view without justification. | Denied before tenant data read. | `support_access_denied`; no tenant data loaded. |
| F7-ADMIN-009 | Support | Internal support uses active grant with reason and scope. | Redacted projection allowed for approved tenant and scope only. | Open/view/close audit events include grant id and reason code. |
| F7-ADMIN-010 | Support | Support grant is expired. | Denied. | Expiry reason code; no tenant data returned. |
| F7-ADMIN-011 | Support | Support searches globally for clinical logs. | Denied or returns no tenant data. | No global clinical search; no raw content. |
| F7-ADMIN-012 | Audit read | Alpha audit dashboard lists tenant events. | Alpha events only, redacted. | `organizationId=org_f7_alpha`; no raw payload. |
| F7-ADMIN-013 | Cross-tenant audit | Cross-tenant denial is audited. | Audit under actor tenant when safe; no foreign details. | Safe resource family and reason code only. |
| F7-ADMIN-014 | Audit minimization | Audit candidate contains raw clinical text. | Candidate rejected or raw field stripped. | Forbidden-field scan passes. |
| F7-ADMIN-015 | Audit minimization | Audit candidate contains prompt, model output or tool trace. | Candidate rejected or stripped. | No AI trace content persisted. |
| F7-ADMIN-016 | Financial redaction | Admin billing projection includes payment reference. | Reference is masked; no card/payer/raw provider data. | Payment forbidden-field scan passes. |
| F7-ADMIN-017 | Provider payload | Log candidate contains raw WhatsApp or Mercado Pago payload. | Candidate rejected or stripped. | Provider payload absent from audit/log snapshot. |
| F7-ADMIN-018 | Append-only | Admin attempts to update or delete an audit event. | Operation rejected; tamper attempt audited. | Original event unchanged; correction not used for delete. |
| F7-ADMIN-019 | Correction | A legitimate audit correction is needed. | New correction event is appended. | Original event remains immutable. |
| F7-ADMIN-020 | Export | Authorized tenant export is requested in provider-free contract. | Export job is queued conceptually with redaction profile and expiry. | Request audit only; no real file or provider call. |
| F7-ADMIN-021 | Export | Alpha admin requests beta export. | Denied with generic response. | No beta details or export artifact. |
| F7-ADMIN-022 | Retention/deletion | Retention expiry for clinical file is simulated. | Raw and derived records marked for deletion; minimized lifecycle audit remains. | No file content, chunks or embeddings in retained audit. |
| F7-ADMIN-023 | Logs | Error handling sees sensitive clinical/payment fields. | Structured log keeps ids/reason/correlation only. | Forbidden-field scan passes. |
| F7-ADMIN-024 | Provider-free | Static check scans Phase 7 artifacts. | No live provider SDK, credential, endpoint or network dependency. | Provider-free assertion passes. |

## Required Negative Assertions

Every denied, support, audit, export, retention and provider-free scenario must assert:

- no cross-tenant data, counts, names, ids or existence details are leaked;
- no client-provided organization, role, support grant or target tenant is trusted as authority;
- no raw clinical text, prompt, model output, tool trace, image, audio, PDF, exam, laudo or validation document content appears;
- no raw WhatsApp, Mercado Pago, auth, storage, LLM, embedding or observability provider payload appears;
- no card data, payer document, payment method detail, provider token or webhook secret appears;
- no full phone, email, CRMV, RA, CNPJ, CPF or address appears unless explicitly masked by approved policy;
- no audit event is updated or deleted silently;
- no support access occurs without reason code, tenant scope, time limit and audit;
- no admin, billing, audit-reader or support role grants clinical authority by itself;
- no external provider, database, storage, queue, network or real export artifact is required.

## Minimum Assertion Set

Executable tests derived from this plan should assert:

- actor id;
- actor tenant;
- target tenant;
- server-derived tenant source;
- membership role;
- requested capability;
- support grant id and status when applicable;
- reason code;
- redaction profile;
- audit action;
- append-only result;
- cross-tenant denial result;
- export request status;
- retention/deletion lifecycle status;
- forbidden field absence;
- external side-effect count;
- provider-free mode flag.

## Coverage Links

This plan covers:

- admin dashboard rules from `specs/features/admin-dashboard.md`;
- admin and audit module governance from `src/modules/admin/AGENTS.md` and `src/modules/audit/AGENTS.md`;
- tenant isolation from `docs/architecture/tenant-isolation-policy.md`;
- audit minimization and tenant scope from `docs/architecture/audit-event-policy.md`;
- retention and deletion from `docs/architecture/data-retention-policy.md`;
- security matrix items SEC-MAT-004, SEC-MAT-005, SEC-MAT-007, SEC-MAT-015 and SEC-MAT-016;
- clinical role boundaries from `docs/architecture/clinical-access-policy.md`;
- security acceptance from `specs/acceptance/security-compliance-acceptance.md`;
- audit acceptance from `specs/acceptance/audit-trial-invariants-acceptance.md`.

## Exit Criteria

Before Phase 7 can move beyond provider-free contracts:

1. admin and audit reads are tenant-scoped by server-derived context;
2. RBAC covers tenant admin, billing, audit reader, support and security separately;
3. support access requires justification, approved scope, expiry and audit events;
4. audit writes reject or strip forbidden metadata;
5. audit is append-only with correction events rather than mutation;
6. financial fields are redacted and payment instruments are never stored or logged;
7. cross-tenant denials do not leak foreign tenant existence;
8. export, retention and deletion behavior is covered by test fixtures before real data;
9. admin roles remain separate from clinical authority;
10. no provider, external service, live credential or real export is connected.

## Pending Conversion Work

- Convert the scenario matrix into TypeScript unit tests after admin/audit contracts exist.
- Add a fake permission evaluator for capability-level RBAC.
- Add a fake support grant registry with expiry handling.
- Add audit allow-list and forbidden-field validators.
- Add append-only audit sink fixtures.
- Add static provider-free scanner coverage for admin/audit artifacts.

## Pending Risks

| Risk | Why It Matters | Next Control |
| --- | --- | --- |
| Support grant service does not exist yet | Internal support can become a broad backdoor | Implement narrow grant model before real support access. |
| Audit append-only is not enforced by schema yet | Admin tools could alter incident evidence | Add database constraints/service policy before production. |
| Redaction is only documented | Logs can drift and leak sensitive data | Add allow-list validators and snapshot tests. |
| Export flow is not designed legally | LGPD exports can over-collect or expose data | Get legal/DPO review before real export artifacts. |
| Role matrix is still provisional | Broad admin permissions can overreach | Approve permission matrix before runtime implementation. |
