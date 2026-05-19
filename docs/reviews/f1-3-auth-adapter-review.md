# F1.3-C Auth Adapter Conceptual Review

Status: review complete, documentation only.
Owner: F1.3-C Backend Domain Reviewer.
Scope: conceptual review of the current local auth adapter, auth provider contract, auth policy, organization policy, profile validation helpers, and related docs before any Clerk integration.

## Reviewed Artifacts

- `src/modules/auth/provider-adapter.ts`
- `src/modules/auth/local-auth-adapter.ts`
- `src/modules/auth/auth-policy.ts`
- `src/modules/auth/types.ts`
- `src/modules/auth/dev-session-fixtures.ts`
- `src/modules/organizations/organization-policy.ts`
- `src/modules/organizations/types.ts`
- `src/modules/users/profile-validation.ts`
- `src/modules/users/types.ts`
- `docs/architecture/local-auth-adapter.md`
- `docs/architecture/local-auth-security-review.md`
- `docs/architecture/auth-provider-evaluation.md`
- `docs/architecture/tenant-isolation-policy.md`
- `tests/unit/local-auth-adapter.test-plan.md`
- `tests/domain-scenarios/auth-org-profile-scenarios.json`

## Review Outcome

The current direction is sound for a provider-neutral foundation. The contract separates the external auth provider from the internal Quick Vet domain, and the local adapter already feeds shared policy functions rather than granting access directly. This is the right boundary before Clerk.

The adapter is not ready to become the default dependency for protected product flows until executable tests prove the failure modes. The most important requirement is that `local_dev` remains a deterministic development/test helper and can never become a production fallback.

## Strengths

- `AuthProviderAdapter` exposes normalized result types for session lookup, required user resolution, and sign-out.
- `LocalAuthAdapter` delegates access decisions to `decideAuthAccess` instead of duplicating auth policy.
- Auth provider identity, local user id, memberships, and clinical profile are represented as separate concepts.
- Organization roles and permissions live in the organizations module, not in the adapter.
- Profile validation helpers keep veterinarian, student, and attendant paths separate.
- Fixtures are deterministic and synthetic enough for early UI and policy development.
- Existing docs already require no real provider calls, no secret usage, and no production use of the local adapter.

## Blocking Risks Before Clerk

| ID | Risk | Why it matters | Required mitigation |
| --- | --- | --- | --- |
| AUTH-REV-B-001 | `local_dev` has no executable production block yet | A hosted environment must never fall back to mock identity | Add an explicit environment guard around adapter selection and executable tests that production fails closed |
| AUTH-REV-B-002 | Default session can allow an owner veterinarian when no session id is supplied | Convenient local behavior can hide missing session plumbing | Require explicit fixture selection in tests for protected flows or constrain the default to local-only UI scaffolds |
| AUTH-REV-B-003 | Auth success can be mistaken for tenant authorization | `requireUser` verifies session and membership, but resource services still need tenant-scoped policy | Define tests proving tenant-scoped actions call tenant access policy with target `organizationId` |
| AUTH-REV-B-004 | Clinical access can be confused with organization role | Owner/admin roles include operational privileges, but clinical permissions must still depend on profile validation | Add tests where owner/admin with attendant or student profile cannot access advanced clinical support |
| AUTH-REV-B-005 | Clerk integration could leak provider concepts into domain modules | SDK-specific claims can bypass local source of truth if used directly | Keep Clerk behind a new adapter and forbid SDK imports outside auth boundary |

## High Priority Risks

| ID | Risk | Observation | Required mitigation |
| --- | --- | --- | --- |
| AUTH-REV-H-001 | Malformed dates may not expire safely | `Date.parse` returning `NaN` would make an invalid expiration compare as not expired | Executable tests must cover malformed `expiresAt` and require fail-closed behavior before production auth |
| AUTH-REV-H-002 | Duplicate fixture session ids would silently overwrite | The local map is built by session id and does not visibly reject duplicates | Add fixture integrity tests for unique session ids, user ids, organization ids, and membership ids |
| AUTH-REV-H-003 | Fixture coverage is incomplete for planned states | Current sessions cover approved vet, pending student, approved attendant, no organization, expired, and anonymous; missing pending vet, rejected/expired profile, viewer, platform admin, suspended membership | Add fixture coverage or explicit test builders before relying on the adapter for executable test coverage |
| AUTH-REV-H-004 | Status vocabulary differs across docs and code | Some docs mention `verified`; current profile type uses `approved` | Standardize acceptance criteria on code vocabulary or add a migration note before tests are written |
| AUTH-REV-H-005 | Principal includes all memberships | This is useful for organization switching, but tenant-scoped services must avoid using unrelated memberships as data access context | Add tests ensuring service-level tenant scope uses only the requested organization membership |
| AUTH-REV-H-006 | No audit boundary is executable yet | Docs specify minimized audit, but adapter errors do not create audit candidates | Define an audit event contract or test helper before sensitive auth failures are shipped |

## Medium Priority Risks

| ID | Risk | Observation | Required mitigation |
| --- | --- | --- | --- |
| AUTH-REV-M-001 | `activeOrganizationId` override is accepted in local request | This helps tests, but production must resolve active organization server-side | Tests must prove client-supplied organization scope is never trusted as final tenant authority |
| AUTH-REV-M-002 | `getSession` can return revoked session as `ok: true` after sign-out | `requireUser` denies revoked state, but callers could misuse `getSession` alone | Acceptance should state that protected actions must use `requireUser` plus policy checks, not raw `getSession` |
| AUTH-REV-M-003 | Error messages are safe but not fully classified for UI | `mapAuthFailureToAdapterError` collapses many policy reasons to `access_denied` while keeping reason separately | Tests should assert reason codes remain available for routing while human text stays generic |
| AUTH-REV-M-004 | Assurance level is only a limitation | MFA or verified-email requirements for admin/billing are not enforced yet | Add future acceptance criteria for sensitive actions requiring stronger assurance |
| AUTH-REV-M-005 | Fixtures include plausible CRMV-like value | It is synthetic, but could be mistaken for proof if copied into demos | Keep fixture labels visibly fake and never use fixture data as validation evidence |

## Required Edge Cases

- Missing session id with no default session configured.
- Missing session id with default session configured in local development.
- Unknown session id.
- Anonymous session.
- Expired session by explicit status.
- Expired session by `expiresAt <= now`.
- Malformed or missing date fields.
- Revoked session before and after `signOut`.
- Idempotent `signOut` on the same session.
- Active session with no organization.
- Active session requiring an organization.
- Active session with active organization mismatch.
- User with membership in organization A requesting organization B.
- User with all memberships inactive, suspended, or removed.
- User with duplicate memberships for the same organization.
- Owner/admin role paired with non-veterinarian clinical profile.
- Student requesting medication dosing or professional-only reasoning.
- Attendant requesting diagnosis, differential diagnosis, or medication guidance.
- Pending, rejected, expired, and not-submitted clinical profiles.
- Client-provided profile validation status or organization id conflicting with server state.
- Error output and audit candidate excluding tokens, cookies, passwords, emails, phone numbers, CRMV/RA proofs, clinical text, uploaded files, audio, image, PDF, and payment data.

## Clerk Readiness Review

Do not connect Clerk until the following are true:

1. There is a single adapter selection boundary that can choose `local_dev` only in development/test.
2. Production mode fails closed when no real provider adapter is configured.
3. Clerk SDK imports are limited to the future Clerk adapter and framework auth bootstrap.
4. Local `User`, `Organization`, `Membership`, `ClinicalProfile`, trial, billing, audit, and clinical access policy remain the Quick Vet source of truth.
5. Executable tests cover local adapter success, local adapter denial, tenant isolation, profile limitations, and sensitive-log minimization.
6. There is an ADR recording Clerk as the chosen provider or recording why the provider is still provisional.

## Recommended Next Threads

1. F1.3-D Tester: implement executable unit tests for auth policy, local adapter, organization policy, profile validation, and fixture integrity.
2. F1.3-E Security Reviewer: define the production fail-closed adapter selection policy and sensitive auth log schema.
3. F1.3-F Builder: add the smallest provider-selection boundary after tests exist, still without Clerk SDK.
4. F1.3-G Architect: produce the final auth provider ADR before installing a real SDK.
