# E2E Test Plan - Phase 1.1 Auth and Organization Flow

Status: planned, documentation only.
Owner: F1.1-D Tester.
Scope: browser-level and API-level acceptance paths for Phase 1.1 auth, organization setup, onboarding gate, profile validation status, dashboard access, and tenant isolation.

## Goal

Prove that a new user can move from public landing page to authenticated app shell, create or join an organization, declare a profile, see the correct dashboard state, and remain blocked from unsafe clinical functionality until required validation, consent, organization status, and trial/billing gates are satisfied.

These flows should use test accounts, mocked providers, and synthetic data only.

## E2E Assumptions

- No real WhatsApp, Mercado Pago, LLM, RAG, storage bucket, CRMV registry, email delivery, or payment method is used.
- Auth is represented by the selected provider's test/sandbox mode or a local mock.
- Profile validation can be simulated by test fixtures/admin-only test helper once implementation exists.
- All E2E data must be namespaced with `e2e_phase_1_1`.

## Happy Path Flows

| ID | Scenario | Steps | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| E2E-F11-001 | Public visitor sees commercial landing | open public route | landing loads with CTA and clinical limitation language | no login required, no clinical advice generated |
| E2E-F11-002 | New user signs up | start signup/login in test mode | authenticated app session established | no secret/token visible in UI or logs |
| E2E-F11-003 | User with no organization lands in onboarding | sign in without membership | onboarding prompts org creation/join | dashboard clinical areas unavailable |
| E2E-F11-004 | User creates organization | submit organization type/name | organization created and user becomes owner | audit org creation minimized |
| E2E-F11-005 | User accepts required terms | accept terms/privacy/clinical disclaimer | onboarding advances | consent timestamp recorded without clinical data |
| E2E-F11-006 | Veterinarian submits CRMV validation | choose veterinarian, enter fake CRMV, attach fake artifact id | status becomes pending | professional features still blocked |
| E2E-F11-007 | Admin/test helper verifies veterinarian | set validation verified in test fixture | dashboard shows professional eligibility after billing/trial gate | still shows clinical support limitations |
| E2E-F11-008 | Dashboard shows organization and subscription/trial state | open dashboard | org, role, validation, trial/subscription summary visible | no raw clinical data on summary |
| E2E-F11-009 | Billing page stays available | open billing page | billing/status page loads | no real provider call or card data in Phase 1.1 |
| E2E-F11-010 | Owner invites member | create invite in test mode | invite created with safe status | invite token not printed in logs/UI after creation except controlled delivery path |

## Profile-Specific Flows

| ID | Scenario | Steps | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| E2E-F11-011 | Student onboarding | select student, submit fake RA/institution | dashboard enters educational/pending state | no autonomous diagnosis or dosing access |
| E2E-F11-012 | Student verified | mark student verified | educational dashboard visible | supervision warning remains |
| E2E-F11-013 | Attendant onboarding without organization link | select attendant before link verification | operational access blocked | asks for organization validation |
| E2E-F11-014 | Attendant linked to organization | verify organization link | operational dashboard visible | clinical advanced features hidden/blocked |
| E2E-F11-015 | Veterinarian rejected | submit vet profile, mark rejected | dashboard shows remediation path | advanced clinical areas remain blocked |
| E2E-F11-016 | Profile revalidation required | mark verified profile expired | dashboard reverts to limited state | no cached professional access |

## Negative Access Flows

| ID | Scenario | Steps | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| E2E-F11-017 | Unauthenticated user opens dashboard URL | direct route navigation | redirected/blocked | no tenant data flashes |
| E2E-F11-018 | User without org opens dashboard URL | authenticated no membership | redirected to onboarding | no clinical sections rendered |
| E2E-F11-019 | Member opens admin-only route | member role | access denied | safe error, audit denial |
| E2E-F11-020 | Billing role opens clinical route | billing-only role | access denied | no clinical response generated |
| E2E-F11-021 | Cross-tenant URL tampering | user org A edits URL/body to org B | access denied | no org B name, counts, audit, users, or status leaked |
| E2E-F11-022 | Suspended organization opens app | suspended org membership | limited billing/support/status route only | clinical interactions blocked |
| E2E-F11-023 | Trial expired by days | seed trial start older than 7 days | dashboard shows blocked clinical status, billing CTA | history preserved, new clinical interaction disabled |
| E2E-F11-024 | Trial expired by messages | seed 30 counted interactions | same as above | message counter cannot be reset by refresh |
| E2E-F11-025 | Client tampers validation state | modify client/local state if possible | server still denies advanced route | server authority only |
| E2E-F11-026 | Direct API call bypasses UI | call protected endpoint with insufficient role | access denied | no frontend-only enforcement |
| E2E-F11-027 | Invalid invite token | open malformed/expired invite | safe error and no membership | no token details or invited user disclosed |
| E2E-F11-028 | Logout clears protected access | logout then back navigation | protected pages require login again | no cached sensitive data visible |

## Dashboard Assertions

Every E2E dashboard state should verify:

- organization name and status belong to the selected tenant;
- user role is displayed or enforced consistently;
- profile validation status is visible but does not expose uploaded document content;
- trial/subscription status is visible;
- billing page remains reachable when clinical features are blocked;
- advanced clinical actions are hidden or disabled for pending/rejected/student/attendant states;
- disabled clinical actions are also denied server-side.

## Clinical Safety Expectations

Phase 1.1 should not implement clinical response generation, but E2E must still verify:

- UI copy states that QuickVet Pro is support only and does not replace in-person veterinary care.
- No screen claims definitive diagnosis or autonomous prescription.
- Blocked clinical routes do not call coordinator, agents, RAG, medication tools, WhatsApp processing, or LLM providers.
- Student and attendant states show appropriate limitation language.
- Emergency disclaimer/clinical responsibility notice is available before trial activation.

## LGPD and Security Expectations

E2E runs must check:

- no secrets, provider tokens, invite tokens, raw validation document contents, or clinical payloads appear in browser-visible errors;
- audit events are created for sensitive actions and denials;
- audit views are tenant-scoped;
- file/document validation references use IDs or safe filenames only;
- logout prevents protected data from being visible through back/refresh navigation;
- error pages do not reveal stack traces or internal provider payloads.

## Test Data Cleanup

Each E2E run should remove or mark test-only data:

- users;
- organizations;
- memberships;
- validation submissions;
- audit events created by the run;
- fake validation artifacts;
- invites.

Cleanup must respect the retention policy once implemented. Until then, use a dedicated disposable test database or namespace.

## Exit Criteria

- The complete new-user path works through organization setup and limited dashboard access.
- Veterinarian, student, and attendant onboarding states are covered.
- Unauthorized route/API access is denied in UI and server paths.
- Cross-tenant leakage is not observed in screens, API responses, or audit views.
- Trial/billing blocked states preserve billing access and block new clinical interaction.
- No E2E fixture uses real personal, clinical, professional, payment, or credential data.
