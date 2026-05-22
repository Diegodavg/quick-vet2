# Integration Test Plan - Auth and Organization Boundaries

Status: planned, documentation only.
Owner: F1.1-D Tester.
Scope: boundaries between auth, users, organizations, profile validation, audit, trial/billing gates, dashboard access, and future provider adapters.

## Goal

Validate that Phase 1.1 modules work together without leaking data across organizations or granting clinical access from incomplete onboarding. These tests should use a controlled test database or in-memory repository when implementation begins, plus mocked external providers.

No real auth provider, Mercado Pago, WhatsApp, LLM, storage bucket, email, SMS, or clinical document should be used for these tests.

## Boundary Map

| Boundary | What Must Be Proven |
| --- | --- |
| Provider -> Auth | provider subject is accepted only from server-side trusted projection and never from client/user-editable metadata |
| Provider Identity Repository -> Auth | provider subject links to exactly one internal user through hash/fingerprint lookup, without returning raw subject, Membership or ClinicalProfile |
| Auth -> Users | provider subject maps to one internal user through an internal repository link; email/phone/name do not become `UserId` |
| Users -> Organizations | user sees only memberships in authorized organizations |
| Organizations -> Profile Validation | organization link and profile validation are separate gates |
| Profile Validation -> Access Policy | validation state controls clinical capability |
| Trial/Billing -> Access Policy | inactive trial/subscription blocks new clinical interaction |
| App Routes -> Access Policy | dashboard, onboarding, billing, admin and clinical screens apply server-side decisions |
| Sensitive Actions -> Audit | role changes, denials, profile submissions and admin actions create minimized audit events |
| Auth Events -> Safe Metadata | provider selection, route guard and identity mapping emit only `AuthSafeMetadata` fields |
| Auth Safe Metadata -> Audit | auth events map only a minimized safe subset to append-only audit candidates |
| Anti-Stale Auth -> Access Policy | revoked or expired sessions, stale claims and removed memberships are denied before tenant, WhatsApp, RAG, billing, admin or clinical execution |
| Audit Event Policy -> Append Repository | only policy-approved append-only events with idempotency, redacted metadata, tenant/correlation requirements and no raw payload can reach future persistence |

## Seed Data

| Entity | Description |
| --- | --- |
| `org_clinic_a` | active clinic, trial active |
| `org_clinic_b` | active clinic, active paid subscription |
| `org_suspended` | suspended organization |
| `owner_a` | owner of `org_clinic_a` |
| `admin_a` | admin of `org_clinic_a` |
| `member_a` | member of `org_clinic_a` |
| `billing_a` | billing role in `org_clinic_a` |
| `vet_verified_b` | verified veterinarian in `org_clinic_b` |
| `student_pending_a` | pending student in `org_clinic_a` |
| `attendant_unlinked` | attendant without verified organization link |

All seed data must be fake and generated for tests.

## Test Cases

| ID | Scenario | Flow | Expected Result | Audit/LGPD Expectation |
| --- | --- | --- | --- | --- |
| AUTH-ORG-I-001 | First authenticated user creates organization | auth session -> create org -> create owner membership | organization and owner membership created | audit org creation with minimized metadata |
| AUTH-ORG-I-002 | Existing user joins organization by invite | valid invite -> membership created | user receives role from invite | invite token is never logged |
| AUTH-ORG-I-003 | Expired invite is used | expired invite token | reject; no membership created | audit denied invite use without token value |
| AUTH-ORG-I-004 | Invite for another email/user is used | mismatched identity | reject | do not disclose invited identity details |
| AUTH-ORG-I-005 | User lists organizations | user with one membership | only own org appears | no cross-tenant rows |
| AUTH-ORG-I-006 | User requests dashboard for another tenant | `owner_a` requests `org_clinic_b` | reject | audit denied cross-tenant access |
| AUTH-ORG-I-007 | Owner changes member role | owner updates `member_a` role | change succeeds | audit actor, target, old/new role, no clinical data |
| AUTH-ORG-I-008 | Member changes role | member attempts role update | reject | audit denied privileged action |
| AUTH-ORG-I-009 | Billing role opens billing data | billing role | billing status visible | no card, token, webhook payload, or provider secret exposed |
| AUTH-ORG-I-010 | Billing role opens member admin | billing role | reject unless explicitly allowed by policy | audit denied action |
| AUTH-ORG-I-011 | Suspended org opens dashboard | member of suspended org | show safe status/billing path; block clinical areas | no clinical data processing |
| AUTH-ORG-I-012 | Profile submission attaches validation artifact id | pending profile -> file id reference | profile becomes pending | raw file content not stored in profile/audit logs |
| AUTH-ORG-I-013 | Verified CRMV enables professional action | verified vet, active org, active trial/billing | advanced clinical route passes access gate | clinical disclaimers still required downstream |
| AUTH-ORG-I-014 | Pending CRMV blocks advanced action | pending vet | advanced clinical route rejected | require validation; no LLM/tool calls |
| AUTH-ORG-I-015 | Student gets educational gate only | verified or pending student as configured | educational pages allowed; medication dosing blocked | response/screen shows educational boundary |
| AUTH-ORG-I-016 | Attendant without verified link | attendant no link | clinical and WhatsApp interaction rejected | require org validation |
| AUTH-ORG-I-017 | Attendant linked to wrong tenant | attendant link org A, request org B | reject | no org B metadata leaked |
| AUTH-ORG-I-018 | Trial expired by days | org trial older than 7 days | block new clinical interaction, keep billing accessible | audit `trial_expired_by_days` |
| AUTH-ORG-I-019 | Trial expired by messages | 30 counted inbound events/files | block new clinical interaction, keep billing accessible | audit `trial_expired_by_messages` |
| AUTH-ORG-I-020 | Active subscription overrides expired trial | subscription active | allow clinical gate if profile permits | audit subscription state only, no payment details |
| AUTH-ORG-I-021 | Route protected by frontend only is bypassed | direct request to protected endpoint | server denies unauthorized action | no reliance on hidden UI |
| AUTH-ORG-I-022 | Organization deletion/closure | closed org status | deny new access, preserve allowed history/billing path | data retention policy respected |
| AUTH-ORG-I-023 | Audit viewer from same org | admin/owner queries audit | only own organization events visible | minimized payload |
| AUTH-ORG-I-024 | Audit viewer cross-tenant | admin from org A queries org B audit | reject | no event counts/details leaked |
| AUTH-ORG-I-025 | Provider subject from server session links to internal user | provider projection -> internal identity mapping candidate -> route guard | candidate is accepted only after internal link and membership checks | safe metadata has counts/codes only; no raw subject, email, token or payload |
| AUTH-ORG-I-026 | Provider subject from client request | client body/header tries to set subject/tenant | reject before user lookup | no fallback to `local_dev`; do not disclose whether user exists |
| AUTH-ORG-I-027 | Provider role claims clinician/admin | provider role claim -> clinical action | role alone does not grant clinical access | require internal clinical profile validation; no LLM/tool calls |
| AUTH-ORG-I-028 | User-editable provider metadata sets tenant/profile | editable metadata attempts org/profile override | reject metadata as authority | audit reason code without metadata values |
| AUTH-ORG-I-029 | Provider identity link missing | trusted provider projection -> repository contract with missing link | require internal identity link; do not build mapping input | no fallback to `local_dev`; no user existence details |
| AUTH-ORG-I-030 | Provider identity link ambiguous or stale | trusted provider projection -> ambiguous/stale internal links | reject before route, billing, admin, WhatsApp or clinical access | audit reason code only |
| AUTH-ORG-I-031 | Provider identity repository returns unsafe objects | repository mock returns raw subject, Membership, ClinicalProfile or raw payload logging | contract blocks lookup output | unsafe values are absent from safe summary and audit metadata |
| AUTH-ORG-I-032 | Auth provider callback rejected before tenant exists | provider callback -> auth audit event contract | global pre-tenant audit candidate allowed | no user/org existence, subject, email, phone, token or payload exposed |
| AUTH-ORG-I-033 | Tenant logout without server tenant scope | logout event without server-resolved organization | reject before append | no client tenant fallback |
| AUTH-ORG-I-034 | Auth audit metadata contains unsafe payload | auth metadata includes subject, claims, token, cookie, email, phone or clinical text | contract blocks audit event construction | unsafe values absent from serialized decision |
| AUTH-ORG-I-035 | Revoked session with cached active membership | revoked session snapshot -> protected route or WhatsApp access | reject as revoked before tenant/RBAC | no LLM, WhatsApp, file, billing or RAG call |
| AUTH-ORG-I-036 | Active session with malformed timestamp | session timestamp cannot be parsed | reject as malformed before tenant/RBAC | no tenant data loaded |
| AUTH-ORG-I-037 | Provider claim is stale or client supplied | stale/client claim says role, tenant or profile is valid | reject claim as authority | internal state must be recomputed |
| AUTH-ORG-I-038 | Session membership stale after removal | session shows active membership but server membership is removed/suspended/missing | reject before access | audit reason only, no foreign tenant or clinical data |
| AUTH-ORG-I-039 | Audit append repository receives denied policy decision | denied audit policy -> append repository contract | reject before persistence | no event persisted; reason code only |
| AUTH-ORG-I-040 | Audit append repository receives raw payload, raw provider reference or clinical text | audit event plus unsafe repository input | reject before persistence | unsafe values absent from serialized decision |
| AUTH-ORG-I-041 | Audit append repository lacks idempotency or correlation | sensitive audit event without repository idempotency/correlation | reject before future durable append | required action is returned without raw data |

## Dashboard Access Matrix

| User State | Landing | Onboarding | Dashboard | Billing | Clinical Areas | Admin |
| --- | --- | --- | --- | --- | --- | --- |
| not authenticated | allow public | deny | deny | deny | deny | deny |
| authenticated no org | allow | allow create org | deny | deny | deny | deny |
| org draft | allow | allow continue | limited setup only | limited if plan step exists | deny | deny |
| active org, profile pending | allow | allow validation | allow limited dashboard | allow | deny advanced clinical | role-based |
| active org, verified vet, active trial/subscription | allow | allow status | allow | allow | allow within safety policy | role-based |
| active org, student | allow | allow status | allow educational dashboard | allow | educational only | role-based |
| active org, attendant verified link | allow | allow status | allow operational dashboard | allow | triage only | role-based |
| trial/subscription blocked | allow | allow status | allow read-only/status | allow | deny new clinical interaction | role-based limited |
| suspended org | allow | allow support/status | limited | allow if needed | deny | owner/admin only limited |

## Provider Mock Expectations

- Auth provider mock returns only a trusted server-side projection; it must not expose or log raw provider payload.
- Auth provider mock subject is not a `UserId`; internal repository link is required before route access.
- Auth provider mock returns identity only; it must not be trusted for clinical profile approval.
- Provider roles, email, phone and display name may enrich onboarding UX later, but do not authorize tenant, billing, RBAC or clinical access.
- Provider identity repository mock must use a hash/fingerprint lookup and must
  not return raw provider subject, Membership, ClinicalProfile, token, cookie,
  email, phone, CRMV, RA or raw provider payload.
- Billing provider mock returns normalized subscription state only; raw provider webhook payload is not exposed to policy decisions.
- File/storage mock returns file IDs only for validation artifacts.
- Audit mock records minimized events and rejects raw clinical/file/token payloads in tests.
- Auth event mocks must assert `AuthSafeMetadata` excludes subject, session id,
  token, cookie, email, phone, display name, CRMV, RA, raw provider payload and
  clinical text.
- Auth audit event mocks must assert only reason code, outcome, provider enum,
  route family, permission and target family are mapped into audit metadata.
- Anti-stale auth mocks must expose separate session snapshot and current
  server-side membership/profile state so stale cached access can be denied.

## Negative Cases

- Missing organization scope on read returns no rows or error, never global data.
- Repository query without `organizationId` fails in test helper.
- Cached permission claims are stale after role change.
- Deleted membership cannot access existing session routes.
- Provider subject missing, client-supplied, or user-editable blocks mapping.
- Provider identity link missing, ambiguous, stale, blocked, raw, or returning
  final domain objects blocks mapping before any clinical or WhatsApp action.
- Provider mapping failure cannot select `LocalAuthAdapter` or fixture users.
- Auth audit events with raw subject, raw provider payload, PII, credential,
  clinical data, unknown metadata or missing server tenant scope fail closed.
- Audit append repository contract with denied policy, non-append-only event,
  missing idempotency, missing required correlation, raw payload, clinical
  content, raw provider references, PII, credential, provider, database,
  Prisma, storage or queue request fails closed before any persistence.
- Revoked, expired, malformed, stale-claim, stale-membership, removed-membership
  and non-recomputed-RBAC states fail before provider, tenant, WhatsApp, RAG,
  billing, admin, file or clinical execution.
- Profile validation for one organization cannot be reused in another without explicit policy.
- Trial status from client request body is ignored.
- Billing status from client request body is ignored.
- Dashboard access cannot be unlocked by editing client state.
- Error responses do not include stack traces, provider secrets, raw documents, or clinical text.

## Clinical and LGPD Expectations

- Integration tests must assert no clinical pipeline, LLM, RAG, WhatsApp response, or medication tool is invoked when auth, organization, profile, trial, or billing gates deny access.
- Dashboard and onboarding copy may mention limitations, but must not provide diagnosis, prescription, or advanced clinical guidance.
- Audit events should use controlled action names and reason codes.
- Denied cases should be traceable through correlation id without logging sensitive payloads.
- All tenant-scoped reads and writes must carry organization scope.

## Exit Criteria

- Cross-tenant isolation is proven across organization, dashboard, audit, profile validation, and membership flows.
- Server-side authorization is covered for every protected route/API boundary in Phase 1.1.
- Role and profile gates are integrated with billing/trial gates.
- Sensitive action audit events are generated and minimized.
- External providers are mocked behind internal contracts.
