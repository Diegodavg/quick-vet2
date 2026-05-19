# Unit Test Plan - Auth and Organization Policy

Status: planned, documentation only.
Owner: F1.1-D Tester.
Scope: pure authorization and organization membership policy for Phase 1.1.

## Goal

Validate that authentication context, organization status, membership role, profile state, trial/subscription state, and clinical safety boundaries produce predictable access decisions before any external provider is connected.

These tests should be implemented as pure unit tests whenever possible. They should not require a database, auth provider, WhatsApp provider, billing provider, LLM, storage provider, or real clinical data.

## Contracts Under Test

- `ActorContext`
- `ProfessionalProfile`
- `OrganizationSummary`
- `OrganizationRole`
- `SubscriptionStatus`
- `VerificationStatus`
- `decideAccess`
- future organization membership permission helpers
- future dashboard access helpers

## Required Fixtures

Use synthetic IDs only:

- `org_clinic_a`
- `org_clinic_b`
- `user_owner_a`
- `user_admin_a`
- `user_member_a`
- `user_billing_a`
- `user_attendant_pending`
- `user_student_pending`
- `user_vet_verified`

Do not use real CRMV, RA, phone number, email, tutor name, animal name, clinical text, image, PDF, audio, or payment data.

## Role Matrix

| Role | Expected Phase 1.1 Access |
| --- | --- |
| owner | Manage organization, invite/remove members, access dashboard, manage billing, view own organization audit summary. |
| admin | Manage members except owner transfer, access dashboard, view organization settings, limited audit summary. |
| member | Access permitted app areas for own role/profile only. |
| billing | Access billing and subscription status, no clinical data by default. |
| no membership | No organization dashboard or clinical access. |

## Test Cases

| ID | Scenario | Setup | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| AUTH-ORG-U-001 | Authenticated user without organization opens dashboard | valid session, no organization | deny dashboard access, require organization creation | no clinical data queried or logged |
| AUTH-ORG-U-002 | User belongs to active organization | valid session, active org, member role | allow organization dashboard shell | audit access event with minimized metadata |
| AUTH-ORG-U-003 | User tries to access another tenant | user from `org_clinic_a` requests `org_clinic_b` | deny by default | log only actor, requested org, outcome, correlation id |
| AUTH-ORG-U-004 | Suspended organization requests dashboard | valid membership, org status `suspended` | allow billing/status page only; block clinical areas | no clinical interaction allowed |
| AUTH-ORG-U-005 | Draft organization requests clinical access | org status `draft` | deny clinical access; direct to onboarding | no LLM/RAG/tools invoked |
| AUTH-ORG-U-006 | Owner changes member role | owner membership, valid target member | allow policy decision | audit role-change with no clinical payload |
| AUTH-ORG-U-007 | Member tries to change roles | member role, target member | deny | audit denied sensitive action |
| AUTH-ORG-U-008 | Billing role opens billing page | billing membership | allow billing page | do not expose card data or secrets |
| AUTH-ORG-U-009 | Billing role opens clinical dashboard | billing membership only | deny clinical sections | message should not include clinical advice |
| AUTH-ORG-U-010 | Expired session requests protected route | missing/expired session | deny and require login | no organization lookup beyond safe identity check |
| AUTH-ORG-U-011 | Malformed organization id | valid session, invalid org id format | deny with validation error | no stack trace or raw token in response |
| AUTH-ORG-U-012 | Organization subscription active | active org, subscription `active` | clinical access may proceed to profile gate | access still limited by profile verification |
| AUTH-ORG-U-013 | Organization trial active | active org, valid active trial | clinical access may proceed to profile gate | access still limited by profile verification |
| AUTH-ORG-U-014 | Trial cannot be evaluated | org status `trialing`, no trial evaluation | deny clinical access | require trial evaluation; no provider call bypass |
| AUTH-ORG-U-015 | No active billing or trial | subscription `none`, inactive trial | deny clinical access; billing remains available | preserve history access policy, block new clinical interaction |
| AUTH-ORG-U-016 | Past due subscription | subscription `past_due` | deny new clinical interactions; allow billing | no WhatsApp clinical response generated |
| AUTH-ORG-U-017 | Role downgrade while session is active | cached session has old admin role, source role is member | deny privileged action after permission refresh | stale session cannot preserve elevated access |
| AUTH-ORG-U-018 | Multiple memberships choose organization scope | user in two orgs selects `org_clinic_a` | all reads/writes scoped to selected org | no data from other org appears |
| AUTH-ORG-U-019 | Admin accesses audit summary | admin role in active org | allow only allowed audit subset | audit rows are tenant-filtered and minimized |
| AUTH-ORG-U-020 | User requests raw audit payload | any non-admin role | deny raw sensitive metadata | no clinical text, documents, tokens, or payment details returned |

## Clinical Access Policy Cases

| ID | Scenario | Setup | Expected Result |
| --- | --- | --- | --- |
| AUTH-ORG-C-001 | Verified veterinarian requests `clinical_reasoning` | verified CRMV, active org, active billing/trial | allow professional access with standard clinical limits |
| AUTH-ORG-C-002 | Pending veterinarian requests `clinical_reasoning` | CRMV pending | deny advanced clinical support; request validation |
| AUTH-ORG-C-003 | Pending veterinarian requests `clinical_triage` | CRMV pending | allow limited triage if org and trial/billing permit |
| AUTH-ORG-C-004 | Student requests `medication_dosing` | student profile | deny autonomous dosing |
| AUTH-ORG-C-005 | Student requests RAG evidence | student profile | allow educational mode if other gates pass |
| AUTH-ORG-C-006 | Attendant with verified organization link requests triage | attendant verified link | allow operational triage only |
| AUTH-ORG-C-007 | Attendant requests diagnostic differentials | attendant profile | deny and require escalation to veterinarian |
| AUTH-ORG-C-008 | Attendant without verified organization link requests WhatsApp interaction | link missing or unverified | deny until organization link is validated |

## Negative Cases

- Missing actor context denies access.
- Missing `organizationId` on organization-scoped route denies access.
- Unknown role denies access.
- Unknown profile kind denies access.
- Unknown subscription status denies clinical access.
- Unverified profile never receives advanced clinical actions.
- Frontend-only flags are ignored for authorization.
- Client-supplied organization status is ignored.
- Client-supplied verification status is ignored.
- Any denied access decision must include a safe reason code and no sensitive payload.

## LGPD and Audit Expectations

- Policy unit tests must assert that audit candidates never include raw clinical text, uploaded file content, audio transcript, image content, PDF text, provider tokens, payment data, or full document numbers.
- Denied access should produce a minimal auditable event: actor id, organization id when known, action, outcome, reason code, and correlation id.
- Tests should prefer snapshots of structured reason codes over snapshots of human text to reduce accidental exposure.

## Exit Criteria

- Every organization-scoped action has allow and deny coverage.
- Cross-tenant access is denied in unit tests.
- Clinical actions are gated by organization, trial/billing, and profile verification.
- Dashboard, billing, onboarding, and organization management have explicit policy expectations.
- No test fixture contains real personal, clinical, payment, or credential data.
