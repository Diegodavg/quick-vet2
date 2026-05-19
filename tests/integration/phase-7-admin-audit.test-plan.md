# Integration Test Plan - Phase 7 Admin And Audit

Status: planned, no-dependency contract only.
Owner: Phase 7 Tester.
Scope: future integration coverage for admin dashboard, audit reads, role changes, support access, logs, security alerts and audit export gates. This plan is not executable until backend services, repositories, database strategy and provider doubles are approved.

## Purpose

Define how the future integration suite must prove that Phase 7 admin/audit behavior is tenant-scoped, auditable, log-safe and provider-free. These tests should compose auth context, organization membership, audit repository contracts, admin policy and UI-safe projections without connecting real providers.

## Out Of Scope

- No product implementation in this tester thread.
- No Prisma migrations or real database runtime.
- No package manifest or global static suite edits.
- No real auth, support console, log aggregation, audit export, Mercado Pago, WhatsApp, storage, queue, AI, RAG or notification provider calls.
- No real personal, clinical, payment, support-ticket, provider or patient data.

## Required Fake Fixtures

Future integration tests must use deterministic fake fixtures only:

- `org_phase7_clinic_a` and `org_phase7_clinic_b`;
- `user_phase7_owner_a`, `user_phase7_admin_a`, `user_phase7_member_a`, `user_phase7_support` and `user_phase7_attendant_a`;
- fake membership role history for owner, admin, member, attendant and viewer;
- fake audit events for admin dashboard, role change, support denial, cross-tenant denial, clinical redaction, billing metadata, trial block, emergency metadata, export gate and suspicious alert;
- fake correlation ids for every request.

## Boundary Matrix

| ID | Integration focus | Expected result | Audit/log assertions |
| --- | --- | --- | --- |
| P7-ADMIN-001 | Admin opens tenant dashboard | Own organization metadata only | Audit dashboard view, no clinical text |
| P7-ADMIN-002 | Owner changes member role | Same-tenant role change succeeds | old/new role only, no profile proof |
| P7-ADMIN-003 | Support request lacks justification | Denied before tenant data read | reason code and correlation id only |
| P7-ADMIN-004 | Admin reads foreign audit | Generic denial | no foreign tenant ids, names, counts or event ids |
| P7-ADMIN-005 | Clinical event projected to audit UI | Raw content redacted | trigger metadata only |
| P7-ADMIN-006 | Billing event projected to audit UI | Billing status metadata visible | no payer, card, payment detail or provider payload |
| P7-ADMIN-007 | Trial block event projected | Reason/counters visible | no raw clinical request or provider event body |
| P7-ADMIN-008 | Emergency event projected | Emergency trigger metadata visible | no symptom narrative, no referral delay |
| P7-ADMIN-009 | Audit export requested | Future gated | no export file, job, storage object or signed URL |
| P7-ADMIN-010 | Suspicious activity alert | Security event correlation visible | no raw request body or external log provider |
| P7-ADMIN-011 | Admin role and clinical authority | Clinical authority remains denied without profile validation | role/profile/status metadata only |
| P7-ADMIN-012 | Provider boundary | All provider doubles have zero calls | no network, database, queue, storage or provider SDK |

## Shared Assertions

Every future integration test must assert:

- tenant scope is derived server-side and never trusted from client body alone;
- denied responses do not confirm foreign tenant/resource existence;
- audit reads are tenant-scoped unless approved support access has role, justification, tenant scope and time scope;
- audit events use allowed metadata only;
- logs contain no raw clinical content, prompt, model output, tool trace, media, PDF, provider payload, token, cookie, secret, card data, full CRMV, full RA, full phone, full email or foreign tenant details;
- sensitive actions fail closed when audit cannot be written or durably queued;
- admin role changes do not change clinical profile validation or grant medication, diagnosis or veterinarian authority.

## Provider-Free Harness Requirements

The future integration harness must provide explicit zero-call fakes for:

- auth/session provider;
- audit repository;
- support access service;
- export queue and storage;
- external log/alert provider;
- Mercado Pago and WhatsApp boundaries;
- AI/RAG/LLM boundaries.

If any fake records a call outside its approved in-memory contract, the test must fail.

## Minimum Implementation Order

1. Implement audit metadata allow-list and redaction unit tests.
2. Implement tenant-scoped audit read policy.
3. Implement member role-change audit transaction or durable retry behavior.
4. Implement support access gate with justification and time scope.
5. Implement admin UI projection tests for billing, trial, clinical safety and emergency metadata.
6. Implement audit export gate before any export storage or job runtime exists.
7. Implement suspicious activity correlation tests before external alerting.

## Exit Criteria

- All P7-ADMIN scenarios relevant to implemented Phase 7 behavior pass.
- Cross-tenant audit reads are denied without existence leaks.
- Every sensitive admin/support action writes minimized audit metadata or fails closed.
- Provider fakes prove zero real provider, network, database, queue, storage, export or notification calls.
- No real clinical, personal, payment, support-ticket, provider or audit export data is present in fixtures, logs or UI projections.
