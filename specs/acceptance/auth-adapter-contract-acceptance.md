# Auth Adapter Contract Acceptance

Status: proposed for F1.3.
Owner: F1.3-C Backend Domain Reviewer.
Scope: acceptance criteria for the auth provider adapter contract and local auth adapter before connecting Clerk.

## Purpose

The auth adapter contract must let QuickVet Pro develop auth, organization, profile validation, and access policy behavior without coupling clinical or billing modules to Clerk, Supabase Auth, Auth.js, or any provider SDK.

The adapter may authenticate an identity boundary, but it must not become the source of truth for clinical access, tenant data, trial, billing, audit, file access, WhatsApp access, RAG, or AI tools.

## Contract Acceptance

- The adapter exposes a provider-neutral interface for session lookup, required-user resolution, and sign-out.
- All adapter results are normalized result objects, not thrown provider-specific errors for expected auth denial.
- Success returns a normalized `AuthSession`, `AuthenticatedIdentity`, and `SessionPrincipal`.
- Failure returns a normalized error code, safe message, optional reason code, recoverable flag, and required actions.
- Provider-specific ids remain mapped to internal user and organization records before domain access is granted.
- Domain modules do not import real provider SDKs directly.
- `AuthSession`, `Membership`, `ClinicalProfile`, and `SessionPrincipal` remain internal Quick Vet contracts.

## Local Adapter Acceptance

- `local_dev` is available only for development and test.
- `local_dev` is blocked in production and hosted production-like environments.
- A missing real provider in production fails closed.
- A request-supplied fixture id cannot select mock auth in production.
- The local adapter performs no network calls and does not require secrets.
- The local adapter never validates CRMV, RA, institutional link, payment status, WhatsApp ownership, or clinical authority as real.
- Protected actions use `requireUser` or a higher-level access helper; raw `getSession` is not enough for domain access.
- Sign-out is deterministic and idempotent for local fixtures.

## Session Acceptance

- Missing, anonymous, expired, revoked, malformed, and unknown sessions deny access safely.
- Expiration uses server-controlled time.
- Malformed session timestamps fail closed.
- Revoked sessions cannot regain access through stale membership data.
- Default local sessions are allowed only for visible development scaffolds or explicit test setup.
- Session failure messages do not reveal sensitive payloads or provider internals.

## Tenant Acceptance

- Every tenant-scoped action requires a resolved internal organization id.
- Organization scope is resolved server-side and cannot rely only on client input.
- Active organization mismatch denies access.
- Missing, inactive, suspended, removed, or cross-tenant membership denies access.
- A user with multiple memberships can switch organization context only through approved server-side flow.
- Tenant-scoped services use only the requested organization membership, not the full membership list as a blanket grant.
- Denials do not confirm whether another tenant or resource exists.

## Role and Clinical Profile Acceptance

- Operational role and clinical profile are separate.
- Owner or admin role does not imply veterinarian authority.
- Veterinarian access to advanced clinical support requires approved professional validation.
- Student access remains educational and supervised.
- Attendant access remains limited to operational triage, information collection, and referral.
- Medication dosing, definitive diagnosis, and advanced clinical recommendations are blocked for unauthorized profiles.
- Valid auth never bypasses trial, billing, compliance, RAG source policy, or clinical safety rules.
- Emergency flags always require immediate in-person veterinary referral regardless of auth status.

## Fixture Acceptance

- Fixtures are deterministic, synthetic, and free of real personal, clinical, payment, or credential data.
- Fixture ids are unique.
- Every fixture membership references a known user and known organization.
- Every session membership belongs to the session identity user.
- Fixture coverage includes veterinarian, student, attendant, no-organization, expired, revoked, anonymous, pending validation, rejected or expired validation, viewer, owner/admin, and cross-tenant cases.
- Fixture data is visibly fake in UI, docs, and test names.

## Error, Audit, and Logging Acceptance

- Auth errors are safe to show and safe to log.
- Logs and audit candidates exclude tokens, cookies, passwords, raw provider payloads, full email bodies, phone numbers, CRMV/RA document content, clinical text, audio, images, PDFs, payment data, and uploaded file content.
- Denied access may record actor id, organization id when known, reason code, correlation id, event type, severity, and timestamp.
- Cross-tenant denials use generic user-facing text.
- Error snapshots assert stable reason codes rather than sensitive human-readable payloads.

## Clerk Readiness Acceptance

Clerk integration may begin only when:

1. The auth provider decision is recorded in `docs/architecture/decisions.md` or an equivalent ADR.
2. The adapter selection boundary exists and rejects `local_dev` outside development/test.
3. Executable unit tests cover local adapter success and failure paths.
4. Executable tests cover tenant isolation, role/profile separation, and profile validation limits.
5. Executable tests cover production fail-closed behavior.
6. The local database remains the source of truth for organization, membership, clinical profile, trial, billing, and audit.
7. Clerk imports are planned to stay inside auth adapter or framework bootstrap files only.
8. No clinical, WhatsApp, billing, RAG, file, or AI module depends on Clerk-specific claims.

## Rejection Criteria

The auth adapter contract is not accepted if any of these are true:

- `local_dev` can run in production.
- A protected action can proceed from `getSession` alone.
- A provider claim grants clinical access without local profile validation.
- An organization role grants veterinarian-only clinical authority.
- A client-provided organization id is trusted as final tenant scope.
- Cross-tenant denial reveals resource existence.
- Auth errors, logs, tests, or fixtures contain sensitive real-world data.
- Clerk SDK code is introduced outside the auth boundary before ADR approval.
