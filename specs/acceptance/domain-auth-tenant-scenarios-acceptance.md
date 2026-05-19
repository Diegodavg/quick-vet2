# Domain Auth Tenant Scenarios Acceptance

Status: proposed for F1.6-D.
Owner: Auth Scenario Expander.
Scope: scenario artifacts for local auth guard, auth session policy, tenant isolation, membership role boundaries, and cross-tenant denial.

## Purpose

These artifacts define executable-design scenarios that future unit and integration tests can consume or mirror. They do not implement product behavior, provider integrations, database access, WhatsApp, billing, files, RAG, or AI.

## Files

- `tests/domain-scenarios/auth-guard-executable-scenarios.json`
- `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`
- `specs/acceptance/domain-auth-tenant-scenarios-acceptance.md`

## Functional Acceptance

- Auth guard scenarios cover missing runtime, explicit enablement, development, test, production, staging, preview, unknown runtime, and fixture-bypass attempts.
- Auth session scenarios cover missing session, anonymous session, expired session, revoked session, missing identity, missing active organization, organization mismatch, missing membership, inactive membership, and active allowed session.
- Tenant isolation scenarios cover same-tenant allow, active organization mismatch, membership missing, organization object mismatch, suspended organization, removed membership, and cross-tenant denial.
- Membership role scenarios cover owner, admin, clinician, attendant, student, viewer, role-management limits, and privilege escalation boundaries.
- Scenario expectations use stable reason/code values already present in the domain contracts where possible.
- Cross-tenant denial scenarios require generic denial behavior that does not confirm whether the target tenant or resource exists.
- Owner/admin role scenarios explicitly preserve separation between operational role and clinical authority.

## Security Acceptance

- Scenario artifacts use fake ids, fake names, and fake contact data only.
- Scenario artifacts contain no secret, token, cookie, password, API key, provider secret, phone payload, payment data, patient data, clinical text, image, audio, PDF, CRMV proof, RA proof, or file content.
- `local_dev` is blocked in production-like, staging, preview, unknown, and missing-runtime cases.
- Request-selected fixture ids cannot bypass the local auth runtime guard.
- Audit expectations are minimized to ids, event type, reason/code, correlation id, and short metadata.
- No scenario expects a log payload containing raw clinical, provider, payment, document, or media data.

## Clinical Boundary Acceptance

- Tenant and auth allow decisions must not imply clinical authority.
- Owner/admin membership must not automatically grant veterinarian-level clinical access.
- Attendant and student scenarios remain constrained to operational triage or educational modes when clinical policy is applied.
- Advanced clinical support at the membership role layer must still be followed by clinical profile validation and clinical safety policy.

## Out of Scope

- Executable test runner implementation.
- Prisma migrations or database tests.
- Clerk, Supabase Auth, Auth.js, WhatsApp, Mercado Pago, OpenAI, storage, queue, RAG, or vector database integration.
- UI changes.
- Real clinical or patient records.

## Done Criteria

- The two JSON scenario files are valid JSON.
- The acceptance file documents scope, security boundaries, clinical boundaries, and out-of-scope items.
- The artifacts stay within the F1.6-D ownership boundary.
- Future tests can map scenario `expected.code` or `expected.reason` to existing domain policy result values.
- Final handoff reports that this thread created scenario artifacts only.
