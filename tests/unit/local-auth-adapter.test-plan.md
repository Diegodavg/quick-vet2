# Local Auth Adapter Unit Test Plan

## Scope

Thread F1.2-D defines the unit-level verification plan for the future local auth adapter. The adapter must run without Clerk, Supabase Auth, Auth.js, Prisma, WhatsApp, Mercado Pago, OpenAI, or any network call.

The expected implementation boundary is `AuthProviderAdapter` plus a `local_dev` adapter that returns deterministic fixtures for development and tests.

## Required source markers

The source contract check should look for these markers once F1.2-B is complete:

- `AuthProviderAdapter`
- `getSession`
- `requireUser`
- `signOut`
- `local_dev`
- dev fixtures for `veterinarian`, `student`, `attendant`, and cross-tenant denial
- minimized or sanitized error handling for sensitive logs

## Unit cases

| ID | Scenario | Expected result |
| --- | --- | --- |
| LAD-001 | Missing local session fixture | Deny with `missing_session` or normalized anonymous-session error before tenant, trial, billing, or clinical checks |
| LAD-002 | Anonymous session fixture | Deny with `anonymous_session` and do not build `SessionPrincipal` |
| LAD-003 | Expired session fixture | Deny with `expired_session` using server time, not client-provided time |
| LAD-004 | Revoked session fixture | Deny with `revoked_session` and require sign-in again |
| LAD-005 | Active veterinarian session with active membership | Allow auth and build a principal with `userId`, `activeOrganizationId`, memberships, and clinical profile |
| LAD-006 | Active session without required organization | Deny with `missing_active_organization` for protected tenant actions |
| LAD-007 | Active organization mismatch | Deny with `active_organization_mismatch` when `requiredOrganizationId` differs from session scope |
| LAD-008 | Missing membership in target organization | Deny with `membership_missing` and do not reveal target tenant existence |
| LAD-009 | Suspended or removed membership | Deny with `membership_not_active` |
| LAD-010 | Adapter error and audit event | Error path excludes token, cookie, password, raw clinical text, files, images, audio, PDFs, and payment data from sensitive logs |
| LAD-011 | Student fixture | Session resolves but access limitations include educational mode and no professional-only clinical support |
| LAD-012 | Attendant fixture | Session resolves but access limitations keep the user to operational triage and referral |
| LAD-013 | Owner role with attendant profile | Organization management can be available, but advanced clinical access remains blocked by profile policy |
| LAD-014 | Sign out | Local adapter invalidates or marks only the selected local session and returns a normalized result |
| LAD-015 | Unknown fixture id | Deny with normalized missing/invalid session and no stack trace in user-facing error |

## Mandatory assertions

- The adapter never approves CRMV, RA, or institutional link by itself.
- The adapter never derives clinical access from provider claims alone.
- `MembershipRole` and `ClinicalProfileType` remain separate concepts.
- A valid auth session does not bypass trial, billing, profile validation, or clinical safety.
- Cross-tenant failures use a generic error shape and minimized audit metadata.
- All fixtures use fake ids and fake contact fields only.

## Fixture coverage

The local fixture set should include:

- approved veterinarian in active organization;
- veterinarian with pending profile validation;
- student with pending or approved educational access;
- attendant linked to an organization;
- owner/admin whose clinical profile is not veterinarian;
- active user with no organization;
- active user requesting another organization;
- expired, revoked, and anonymous sessions.

## Out of scope

- Real Clerk, Supabase Auth, or Auth.js integration.
- Browser login flow.
- Database-backed sessions.
- MFA.
- WhatsApp identity matching.
- Mercado Pago customer binding.

## Done criteria

- All LAD cases have matching executable unit tests when a test runner is introduced.
- `node scripts/check-source-contracts.mjs` passes in normal mode.
- `node scripts/check-source-contracts.mjs --strict` passes after F1.2-B and F1.2-C source artifacts exist.
- Test failures identify the violated boundary without printing sensitive values.
