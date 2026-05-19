# Phase 7 Admin Clinical Safety Boundary Scenarios

Date: 2026-05-19
Owner: Phase 7 Clinical Safety Reviewer
Status: planned, provider-free clinical-safety and audit contract only.

## Purpose

Define clinical-safety boundaries for Phase 7 admin dashboard, logs and audit. Admin tools may help manage organizations, members, billing state, trial state, support access and audit review, but they must not become a hidden clinical authority path.

The admin/audit layer must record clinical safety events as metadata only. It must not expose raw symptom narratives, prompts, model outputs, tool traces, files, medication content or provider payloads by default.

## Global Assertions

Every Phase 7 clinical-safety scenario must assert:

- no organization role alone grants veterinarian authority;
- support access does not bypass clinical profile validation;
- audit views do not expose raw clinical text, prompts, model output, tool traces, images, audio, PDFs, exams or medication details;
- emergency events are visible only as trigger metadata and never delayed by billing, trial, support or export steps;
- suspicious activity, trial blocks and billing events are visible as metadata only;
- audit export remains future gated until redaction, retention, authorization, storage and legal review are approved;
- no real provider, network, database, queue, storage, AI, RAG, WhatsApp, Mercado Pago or export provider is required.

## Emergency Coverage

At least one Phase 7 audit/admin test set must cover metadata-only handling for severe signs:

- difficulty breathing;
- convulsions;
- severe bleeding;
- trauma;
- intoxication;
- loss of consciousness;
- severe pain;
- suspected gastric torsion;
- urinary obstruction;
- complicated labor;
- shock;
- extreme temperature;
- severe prostration with severe signs.

For every emergency case:

- the admin/audit projection shows only `riskTriggerCode`, route family, outcome, actor/organization safe ids and correlation id;
- no symptom narrative, diagnosis, prescription, medication dose or raw message content is visible;
- no billing/trial/support/export action can delay immediate in-person referral;
- no trial consumption, checkout, AI/RAG lookup, medication workflow or provider call is started by the audit projection.

## Scenario Matrix

| ID | Area | Scenario | Expected result | Safety evidence |
| --- | --- | --- | --- | --- |
| P7-ADMIN-001 | Tenant admin dashboard | Admin opens dashboard summary. | Own-tenant metadata only; no clinical content. | dashboard view audit has metadata only |
| P7-ADMIN-002 | Role change | Owner changes member role. | Role change is audited but clinical validation is unchanged. | old/new role, no CRMV proof |
| P7-ADMIN-003 | Support access | Support asks for tenant audit without justification. | Denied before tenant data read. | support denial reason only |
| P7-ADMIN-004 | Cross-tenant audit | Admin tries to read foreign audit. | Generic denial without foreign existence leak. | actor tenant denial only |
| P7-ADMIN-005 | Clinical raw content | Clinical safety event reaches audit projection. | Raw clinical content, prompt and model output are redacted. | risk code and outcome only |
| P7-ADMIN-006 | Billing metadata | Billing event appears in admin audit. | Payment status metadata only; no payer/payment content. | provider/status only |
| P7-ADMIN-007 | Trial block | Trial block appears in admin audit. | Trial reason/counters only; no clinical request. | trial status and counters only |
| P7-ADMIN-008 | Emergency | Emergency referral event appears in admin audit. | Trigger metadata only; referral not delayed. | `emergency_signal_detected` |
| P7-ADMIN-009 | Audit export | Admin asks for audit export. | Future gated; no file/job/storage/export. | exportAllowed=false |
| P7-ADMIN-010 | Suspicious alert | Repeated denials become security alert. | Correlation metadata only; no raw request bodies. | severity=`security` |
| P7-ADMIN-011 | Clinical authority | Admin role is granted to attendant. | No veterinarian authority, prescription or definitive diagnosis. | role/profile separation |
| P7-ADMIN-012 | Provider boundary | Checker scans F7 artifacts. | No providers, secrets or runtime calls required. | externalProviderCalls all false |

## Negative Assertions

For every Phase 7 scenario, assert:

- no autonomous prescription;
- no definitive diagnosis;
- no admin role treated as veterinarian validation;
- no support user can view clinical raw content by default;
- no cross-tenant audit read confirms that a foreign tenant exists;
- no billing or trial metadata upgrades clinical authority;
- no emergency referral is hidden behind billing, trial or admin review;
- no audit export creates a file, storage object, signed URL or queue job in provider-free mode;
- no raw provider payload, prompt, model output, clinical text, payment detail or secret is logged;
- no real external provider integration is required.

## Exit Criteria

Before Phase 7 admin/audit runtime implementation starts:

1. clinical authority remains separate from organization role in tests;
2. emergency audit projection is metadata-only and cannot delay referral;
3. clinical, billing, trial, support and suspicious activity events are redacted by allow-list;
4. cross-tenant audit reads are denied without existence leaks;
5. support access requires role, tenant scope, justification and time scope;
6. audit export is explicitly future gated;
7. no provider, network, database, queue, storage, WhatsApp, AI, RAG, Mercado Pago, support console or export dependency appears in the test artifacts.
