# Auth Adapter Executable Test Roadmap

Status: planned.
Owner: F1.3-C Backend Domain Reviewer.
Purpose: convert the auth adapter and policy review into executable tests before Clerk or any real auth provider is connected.

## Test Strategy

Tests should start with pure functions and deterministic fixtures. They must not require Clerk, Supabase Auth, Auth.js, Prisma client, WhatsApp, Mercado Pago, OpenAI, storage, network access, or real user data.

Use synthetic ids only. Never include real CRMV, RA, phone number, email, tutor data, animal data, clinical messages, PDFs, images, audio, tokens, cookies, payment references, or uploaded document content.

## Proposed Test Files

| File | Scope |
| --- | --- |
| `tests/unit/auth-policy.test.ts` | `decideAuthAccess`, expiration, membership checks, limitations |
| `tests/unit/local-auth-adapter.test.ts` | `getSession`, `requireUser`, `signOut`, local fixtures |
| `tests/unit/auth-fixture-integrity.test.ts` | uniqueness, synthetic data, fixture coverage |
| `tests/unit/organization-policy.test.ts` | tenant access, role permissions, role management |
| `tests/unit/profile-validation.test.ts` | CRMV, student, attendant validation submission behavior |
| `tests/unit/access-policy.test.ts` | profile plus trial/billing plus clinical action boundaries |
| `tests/unit/sensitive-auth-output.test.ts` | errors, logs, and audit candidates stay minimized |

## Phase 1 - Contract Shape Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-001 | `AuthProviderAdapter` exposes `provider`, `getSession`, `requireUser`, and `signOut` | Contract remains provider-neutral |
| AUTH-EXE-002 | `createLocalAuthAdapter` returns provider `local_dev` | Local adapter is visibly separated from real providers |
| AUTH-EXE-003 | `requireUser` returns normalized success for approved veterinarian fixture | Result includes session, identity, principal, and limitations |
| AUTH-EXE-004 | `requireUser` returns normalized failure for denied state | Result includes code, reason, recoverable flag, and safe required actions |
| AUTH-EXE-005 | `getSession` alone is documented as insufficient for protected actions | Tests should enforce protected helpers use `requireUser` or higher-level access policy |

## Phase 2 - Session State Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-010 | Missing session id with no default configured | `session_not_found` |
| AUTH-EXE-011 | Unknown session id | `session_not_found` with no stack trace |
| AUTH-EXE-012 | Anonymous session | `identity_missing` or mapped anonymous-session failure |
| AUTH-EXE-013 | Expired session by status | `session_expired` |
| AUTH-EXE-014 | Active session with `expiresAt <= now` | `session_expired` |
| AUTH-EXE-015 | Malformed `expiresAt` | fail closed; do not allow access |
| AUTH-EXE-016 | Revoked session | `session_revoked` |
| AUTH-EXE-017 | `signOut` on active session | first call returns `signed_out`; next call returns `already_signed_out` |
| AUTH-EXE-018 | `requireUser` after `signOut` | denied with revoked-session reason |

## Phase 3 - Tenant and Membership Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-020 | Active user with required active organization | allowed only when membership exists and is active |
| AUTH-EXE-021 | Active user without organization requesting protected tenant action | denied with `missing_active_organization` |
| AUTH-EXE-022 | Active organization mismatch | denied with `active_organization_mismatch` |
| AUTH-EXE-023 | Membership missing for target organization | denied without revealing whether the target tenant exists |
| AUTH-EXE-024 | Membership suspended or removed | denied with `membership_not_active` |
| AUTH-EXE-025 | Duplicate membership fixture for same user and organization | fixture integrity test fails |
| AUTH-EXE-026 | Principal has memberships in multiple organizations | tenant-scoped service test uses only the requested organization scope |
| AUTH-EXE-027 | Organization status is suspended or closed | tenant access policy denies private resources even if auth session is active |

## Phase 4 - Profile and Clinical Boundary Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-030 | Approved veterinarian fixture | professional access can proceed only after tenant, trial/billing, and clinical safety gates |
| AUTH-EXE-031 | Pending veterinarian fixture | advanced clinical support denied until CRMV validation is approved |
| AUTH-EXE-032 | Student fixture | educational mode only; medication dosing and professional-only actions denied |
| AUTH-EXE-033 | Attendant fixture | operational triage and referral only; diagnosis and medication recommendations denied |
| AUTH-EXE-034 | Owner/admin with attendant profile | organization management may be allowed, advanced clinical support remains denied |
| AUTH-EXE-035 | Rejected or expired clinical profile | advanced clinical support denied |
| AUTH-EXE-036 | Client-provided validation status says approved | ignored unless server-side profile state is approved |
| AUTH-EXE-037 | Emergency clinical marker with valid auth | immediate in-person veterinary referral remains required |

## Phase 5 - Fixture Integrity Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-040 | Session ids are unique | no duplicate session id |
| AUTH-EXE-041 | Organization ids are unique | no duplicate organization id |
| AUTH-EXE-042 | Membership ids are unique | no duplicate membership id |
| AUTH-EXE-043 | Every membership references known user and organization fixtures | no orphan fixture |
| AUTH-EXE-044 | Every session membership belongs to the session identity user | no cross-user membership leakage |
| AUTH-EXE-045 | Fixture set covers veterinarian, student, attendant, no-organization, expired, revoked, anonymous, pending validation, rejected validation, viewer, and admin/owner cases | missing fixture coverage fails or is explicitly documented |
| AUTH-EXE-046 | Fixture values are synthetic | no real-looking personal data, phone number, token, cookie, payment id, or clinical document content |

## Phase 6 - Sensitive Output Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-050 | Auth failure error serialization | contains code, safe message, reason, recoverable flag, and required actions only |
| AUTH-EXE-051 | Cross-tenant denial serialization | does not reveal target resource existence |
| AUTH-EXE-052 | Audit candidate for denied auth | contains actor id when available, organization id when available, reason code, correlation id, event type, and severity only |
| AUTH-EXE-053 | Audit candidate for sign-out | no token, cookie, password, email body, phone number, CRMV/RA proof, clinical content, file content, or payment data |
| AUTH-EXE-054 | Snapshot tests for error codes | snapshots use reason codes, not long human text or sensitive payloads |

## Phase 7 - Production Fail-Closed Tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| AUTH-EXE-060 | Production environment selects `local_dev` | throws or returns unrecoverable configuration failure |
| AUTH-EXE-061 | Production environment has no configured real provider | fails closed; no local fallback |
| AUTH-EXE-062 | Hosted environment receives fixture id from request input | fixture id ignored or rejected |
| AUTH-EXE-063 | Real provider unavailable | returns recoverable auth-provider unavailable state, not local session |
| AUTH-EXE-064 | Clerk adapter missing local user mapping | denies domain access until local user is resolved or created by approved flow |

## Minimum Done Criteria Before Clerk SDK

- Unit tests pass for `auth-policy`, `local-auth-adapter`, `organization-policy`, `profile-validation`, and `access-policy`.
- Fixture integrity tests pass and cover negative states, not only happy paths.
- Production fail-closed tests exist for adapter selection.
- Tests prove organization role does not grant clinical profile privileges.
- Tests prove valid auth does not bypass trial, billing, compliance, or clinical safety gates.
- Tests prove denied outputs and audit candidates are safe for logs.
- No executable test imports Clerk, Supabase Auth, Auth.js, Prisma client, WhatsApp, Mercado Pago, OpenAI, or real storage providers.
