# Security Test Matrix - LGPD, Audit, Tenant And Trial

Date: 2026-05-19
Owner: F1.7 security-reviewer
Status: documentation and test-planning matrix only

## Scope

This matrix connects security and compliance risks to existing specs, acceptance criteria, scenario artifacts and allowed audit/log fields for QuickVet Pro.

It does not implement product behavior, migrations, providers, Mercado Pago, WhatsApp, AI, RAG, storage or runnable integration tests. It is intended to guide future builders, reviewers and testers before product code is added.

## Source Documents

| Area | Source |
| --- | --- |
| General LGPD and compliance | `docs/architecture/security-and-compliance.md`, `specs/acceptance/security-compliance-acceptance.md` |
| Audit policy | `docs/architecture/audit-event-policy.md`, `specs/acceptance/audit-trial-invariants-acceptance.md` |
| Tenant isolation | `docs/architecture/tenant-isolation-policy.md`, `specs/acceptance/domain-auth-tenant-scenarios-acceptance.md` |
| Data retention | `docs/architecture/data-retention-policy.md` |
| Trial and consumption | `docs/architecture/trial-consumption-invariants.md`, `specs/features/trial.md`, `specs/acceptance/trial-acceptance.md` |
| Billing | `specs/features/billing.md`, `specs/acceptance/billing-acceptance.md` |
| Auth and organizations | `specs/features/auth.md`, `specs/features/organizations.md`, `specs/acceptance/auth-acceptance.md`, `specs/acceptance/organizations-acceptance.md` |
| File upload | `specs/features/file-upload.md` |
| Domain scenarios | `tests/domain-scenarios/*.json`, `tests/static/*.json` |

## Common Log And Audit Rules

Allowed by default for audit events when needed and tenant-safe:

- `event_id`;
- `timestamp`;
- `actor_user_id`;
- `organization_id`;
- `action`;
- `resource_type`;
- `resource_id`;
- `outcome`;
- `reason_code`;
- `correlation_id`;
- `provider`;
- `provider_event_id_hash` for log/audit surfaces;
- `provider_message_id` or hash when safer;
- `idempotency_key_hash`;
- `route_family`;
- `old_role` and `new_role`;
- `profile_type`;
- `validation_status`;
- `trial_status`;
- `messages_consumed_before`;
- `messages_consumed_after`;
- `usage_kind`;
- `counted`;
- `quantity`;
- `risk_trigger_code`;
- `file_purpose`;
- `file_sensitivity`;
- `storage_provider`.

Forbidden by default in logs, audit metadata, traces, analytics and debug responses:

- token, cookie, API key, JWT, password, one-time code or provider secret;
- raw clinical text, symptom narrative, prompt, tool trace or full model output;
- raw WhatsApp, Mercado Pago, auth, storage or LLM provider payload;
- image, audio, PDF, exam, laudo or validation document content;
- full phone, email, CRMV, RA, CNPJ or document number when not masked;
- card data, payer document, payer address or full payment details;
- foreign tenant name, id, counts or existence details in cross-tenant denial messages.

## Traceability Matrix

| ID | Risk | Required Control | Specs And Policies | Acceptance | Scenarios | Allowed Logs | Test Evidence Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SEC-MAT-001 | Sensitive data is processed without consent, notice or clear purpose. | Sensitive treatment must require consent/terms state before clinical, file, WhatsApp or RAG processing. | `security-and-compliance.md`, `data-retention-policy.md`, `specs/features/onboarding.md` | `security-compliance-acceptance.md`, `onboarding-acceptance.md` | Future integration: consent gate before tenant actions | `actor_user_id`, `organization_id`, `action=consent.accepted/denied`, `terms_version`, `privacy_version`, `correlation_id` | Test denied flow before consent and allowed flow after consent without logging clinical content. |
| SEC-MAT-002 | Client-provided `organizationId` bypasses tenant isolation. | Server derives tenant from session, membership, provider mapping or target resource. Client tenant is advisory only. | `tenant-isolation-policy.md`, `specs/features/auth.md`, `specs/features/organizations.md` | `domain-auth-tenant-scenarios-acceptance.md`, `auth-acceptance.md`, `organizations-acceptance.md` | AGE-015 to AGE-019, TIE-001 to TIE-011 | `actor_user_id`, `organization_id`, `resource_type`, `resource_id`, `reason_code`, `correlation_id` | Integration must prove a forged org id is ignored and target tenant is resolved server-side. |
| SEC-MAT-003 | Cross-tenant denial leaks that another tenant/resource exists. | Deny with generic message and audit under actor tenant when known. Do not return foreign details. | `tenant-isolation-policy.md`, `audit-event-policy.md` | `security-compliance-acceptance.md`, `domain-auth-tenant-scenarios-acceptance.md` | AGE-016, AGE-017, TIE-007, TIE-008, TIE-009, TIE-016 | `action=access.denied_cross_tenant`, actor tenant, safe `resource_type`, generic `reason_code` | Test response body, status, audit event and logs for absence of foreign tenant names/counts. |
| SEC-MAT-004 | Tenant-scoped audit events are written without `organizationId`. | Any tenant data, denial, billing, file, trial, clinical, RAG or admin event requires tenant scope. | `audit-event-policy.md` | `audit-trial-invariants-acceptance.md` | TIE-016, future audit integration scenarios | `organization_id`, `target_type`, `target_id`, `outcome`, `correlation_id` | Audit service rejects tenant event without organization or rolls back sensitive action. |
| SEC-MAT-005 | Audit metadata stores raw clinical, provider, payment or credential data. | Audit metadata must be allow-listed and redacted before persistence. | `audit-event-policy.md`, `data-retention-policy.md` | `security-compliance-acceptance.md`, `audit-trial-invariants-acceptance.md` | AGE-009, AGE-020, TIE-016 | Allow-list fields only; provider ids/status; trigger codes; counts | Tests inject forbidden fields and assert persistence rejects or strips them. |
| SEC-MAT-006 | Local/mock auth or stale sessions allow production access. | `local_dev` is blocked outside explicit dev/test; missing, anonymous, expired and revoked sessions fail closed. | `auth-hardening-plan.md`, `local-auth-security-review.md`, `specs/features/auth.md` | `auth-security-acceptance.md`, `local-auth-production-guard-acceptance.md` | LAG-001 to LAG-007, AGE-001 to AGE-020 | `action=auth.denied`, `reason_code`, `runtime_category`, `correlation_id` | Integration must prove production-like runtime cannot load fixtures or build session principal. |
| SEC-MAT-007 | Operational role is confused with clinical authority. | Organization role and clinical profile validation are separate gates. | `clinical-access-policy.md`, `tenant-isolation-policy.md`, `specs/features/clinical-access-policy.md` | `clinical-access-policy-acceptance.md`, `clinical-access-boundary-acceptance.md` | CAP-001 to CAP-014, CLIN-ACCESS-001 to CLIN-ACCESS-012, TIE-015 | `profile_type`, `validation_status`, `risk_trigger_code`, `outcome` | Tests must show owner/admin does not automatically receive veterinarian clinical authority. |
| SEC-MAT-008 | Trial quota counts assistant/system/provider events incorrectly. | Count only relevant user-originated interactions/files that pass access gates. Assistant replies do not count in MVP. | `trial-consumption-invariants.md`, `specs/features/trial.md` | `trial-acceptance.md`, `audit-trial-invariants-acceptance.md` | Future trial integration scenarios | `usage_kind`, `counted`, `quantity`, before/after count, `idempotency_key_hash` | Tests cover counted user text/audio/image/PDF/file and non-counted assistant/system/status events. |
| SEC-MAT-009 | Duplicate provider or worker retries double-count trial usage. | Server-side idempotency key prevents duplicate `TrialUsageEvent` and counter increment. | `trial-consumption-invariants.md` | `audit-trial-invariants-acceptance.md` | Future trial integration scenarios | `action=trial_usage_duplicate_ignored`, `duplicate=true`, `idempotency_key_hash` | Tests replay same provider message/file/action and assert count changes once. |
| SEC-MAT-010 | Trial or billing block occurs after AI/RAG/file/medication work starts. | Access gate must run before expensive or clinical processing. Billing screen remains accessible. | `trial-consumption-invariants.md`, `specs/features/trial.md`, `specs/features/billing.md` | `trial-acceptance.md`, `billing-acceptance.md`, `security-compliance-acceptance.md` | Future clinical gate scenarios, CLIN-ACCESS references for profile gate | `action=clinical_access.denied`, `reason_code=trial_expired/billing_inactive`, `trial_status` | Test expired-by-days and count-30 blocks before calling AI, RAG, file parser or medication tools. |
| SEC-MAT-011 | Forged, stale or duplicate Mercado Pago webhook changes access. | Validate authenticity, resolve tenant via trusted subscription ids, enforce idempotency. | `payments-mercado-pago.md`, `specs/features/billing.md` | `billing-acceptance.md`, `security-compliance-acceptance.md` | Future billing integration scenarios | `provider=mercado_pago`, `provider_event_id_hash`, `subscription_id`, `outcome`, `duplicate` | Tests invalid signature, unknown subscription, stale event and duplicate approved payment. |
| SEC-MAT-012 | Files, media or validation documents are public, cross-tenant or retained too long. | Private storage, tenant scope, signed URLs, retention and derivative deletion. | `data-retention-policy.md`, `tenant-isolation-policy.md`, `specs/features/file-upload.md` | `security-compliance-acceptance.md` | Future file integration scenarios | `file_purpose`, `file_sensitivity`, `storage_provider`, `resource_id`, `outcome` | Tests upload/download/delete with tenant mismatch, retention expiry and derivative cleanup. |
| SEC-MAT-013 | RAG or embeddings retrieve private data from another tenant. | Private RAG requires `organizationId`, collection scope and source classification. | `rag-strategy.md`, `tenant-isolation-policy.md`, `data-retention-policy.md` | `security-compliance-acceptance.md`, `clinical-safety-acceptance.md` | Future RAG integration scenarios | `action=rag.retrieval_attempted/denied`, `source_type`, `collection_scope`, `outcome` | Tests private document search under tenant A never returns tenant B chunks, embeddings or metadata. |
| SEC-MAT-014 | WhatsApp webhook logs raw payload or processes without tenant mapping. | Reject invalid webhook before processing; resolve channel to tenant; minimize logs. | `whatsapp-integration-analysis.md`, `tenant-isolation-policy.md` | `whatsapp-acceptance.md`, `security-compliance-acceptance.md` | Future WhatsApp integration scenarios | `provider=whatsapp`, `provider_message_id` or hash, `route_family`, `outcome` | Tests invalid signature, unknown channel, duplicate inbound and media type rejection. |
| SEC-MAT-015 | Admin/support access becomes broad cross-tenant backdoor. | Require role, justification, tenant scope, time-bound access and audit of access itself. | `tenant-isolation-policy.md`, `audit-event-policy.md`, `data-retention-policy.md` | `security-compliance-acceptance.md` | Future admin audit scenarios | `action=admin.support_access.opened/closed/viewed`, `justification_code`, `correlation_id` | Tests support cannot list tenant data globally and every access has justification. |
| SEC-MAT-016 | Security incident cannot be traced without exposing sensitive data. | Correlation ids and minimized incident/audit records must link events safely. | `security-and-compliance.md`, `data-retention-policy.md`, `threat-model.md` | `security-compliance-acceptance.md` | Future incident response scenarios | `correlation_id`, `reason_code`, `route_family`, `outcome`, `risk_trigger_code` | Tests a denied provider/clinical/security path can be traced by correlation id only. |
| SEC-MAT-017 | Manual trial adjustment or reconciliation reactivates access incorrectly. | Admin permission, reason code, tenant scope, audit, stricter access state when uncertain. | `trial-consumption-invariants.md`, `audit-event-policy.md` | `audit-trial-invariants-acceptance.md` | Future trial reconciliation scenarios | before/after count, `quantity`, `reason_code`, `trial_status`, `outcome` | Tests expired-by-days remains blocked after count adjustment and reconciliation keeps safe state. |
| SEC-MAT-018 | Queues/jobs process tenant data without revalidating access. | Jobs must carry minimized tenant context and workers must revalidate before processing. | `tenant-isolation-policy.md`, `security-and-compliance.md` | `security-compliance-acceptance.md` | Future queue integration scenarios | `job_id`, `organization_id`, `resource_type`, `outcome`, `correlation_id` | Tests stale job for removed membership or suspended org fails closed without raw payload logging. |

## Required Coverage By Implementation Phase

| Phase | Minimum security coverage before done |
| --- | --- |
| Auth and organizations | SEC-MAT-002, SEC-MAT-003, SEC-MAT-004, SEC-MAT-006 |
| Onboarding and profile validation | SEC-MAT-001, SEC-MAT-005, SEC-MAT-007 |
| Trial | SEC-MAT-008, SEC-MAT-009, SEC-MAT-010, SEC-MAT-017 |
| WhatsApp | SEC-MAT-002, SEC-MAT-005, SEC-MAT-014, SEC-MAT-018 |
| Files and RAG | SEC-MAT-005, SEC-MAT-012, SEC-MAT-013, SEC-MAT-018 |
| Billing | SEC-MAT-010, SEC-MAT-011, SEC-MAT-017 |
| Admin and audit | SEC-MAT-004, SEC-MAT-005, SEC-MAT-015, SEC-MAT-016 |

## Open Risks

- No executable integration tests exist yet because the product backend, database and providers are not implemented.
- `npm`, package manager and TypeScript checks are still environment blockers for real automated tests.
- Final retention, legal basis, DPO/encarregado flow and incident communication process still need legal review before production.
- Mercado Pago, WhatsApp, storage, auth provider, queue and RAG provider security contracts must be validated when real integrations are selected.
- Audit action names and `targetType` registry must be finalized before admin/audit UI work.
