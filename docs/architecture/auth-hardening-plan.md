# Auth Hardening Plan

Date: 2026-05-19

## Purpose

This plan defines how QuickVet Pro should harden its local auth foundation before connecting Clerk or any other real auth provider.

The guiding rule is simple: `local_dev` is a deterministic development/test helper. It is not an authentication system and must never become a production fallback.

## Target Boundary

Quick Vet should have one adapter selection boundary responsible for choosing the active auth adapter.

Domain modules should depend on internal contracts only:

- `AuthProviderAdapter`
- normalized identity/session results;
- local `User`;
- `Organization`;
- `Membership`;
- `ClinicalProfile`;
- access policy results.

Domain modules must not depend on:

- Clerk claims;
- Supabase Auth session shape;
- Auth.js callback payloads;
- provider-specific organization roles;
- client-provided tenant scope;
- provider SDK imports.

## Adapter Selection Rules

| Environment | Allowed Provider | Required Behavior |
| --- | --- | --- |
| Local development | `local_dev`, with explicit opt-in | Uses synthetic fixtures only. |
| Unit/integration test | `local_dev`, with explicit opt-in | Deterministic and isolated from network. |
| Preview/staging | Real provider only, unless explicitly documented as non-production sandbox | Fails closed if real provider is missing. |
| Production | Real provider only | Fails closed if `local_dev` is selected or if provider config is missing. |

## Production Guard Requirements

The future guard must reject local/mock auth when any of the following is true:

1. `NODE_ENV` is `production`.
2. A hosting environment marks the runtime as production or preview with real users.
3. A production app URL or deployment flag is present.
4. The configured provider is missing, unknown, or `local_dev`.
5. A request attempts to select or override the provider.
6. A real provider adapter fails and code attempts to fallback to `local_dev`.

The guard should return a clear configuration failure for internal handling, but user-facing messages must remain generic.

## Recommended Minimal Implementation Shape

Future builder threads should prefer a small boundary, for example:

```text
src/modules/auth/provider-selection.ts
```

Possible responsibilities:

1. Read trusted server-side runtime configuration.
2. Normalize environment to `development`, `test`, `preview`, or `production`.
3. Decide which adapter is allowed.
4. Return a typed configuration error when selection is unsafe.
5. Avoid reading request body, query, cookies, or headers as authority for provider choice.

The file should not import Clerk until the Clerk integration thread is approved. In Fase 1.4, it can select only between `local_dev` and a placeholder unavailable-real-provider result.

## Failure Modes To Block

| ID | Failure Mode | Required Defense |
| --- | --- | --- |
| AUTH-HARD-001 | Production runs `local_dev` | Runtime guard plus executable test. |
| AUTH-HARD-002 | Missing real provider falls back to mock | Fail closed with configuration error. |
| AUTH-HARD-003 | Client selects fixture id or provider | Provider selection ignores client-controlled values. |
| AUTH-HARD-004 | Clerk SDK leaks into domain modules | Static check rejects provider SDK imports outside auth boundary. |
| AUTH-HARD-005 | Organization owner gets advanced clinical access without veterinarian profile | Policy tests separate operational role from clinical profile. |
| AUTH-HARD-006 | Malformed session expiry is treated as valid | Policy fails closed on invalid dates. |
| AUTH-HARD-007 | Revoked session remains usable through `getSession` misuse | Protected actions require `requireUser` and policy checks. |
| AUTH-HARD-008 | Logs expose sensitive data | Structured audit events contain reason codes and ids only. |

## Sensitive Data Rules

Auth hardening must never log:

- tokens;
- cookies;
- passwords;
- emails;
- phone numbers;
- CRMV or RA evidence;
- institutional documents;
- clinical text;
- animal or tutor details;
- uploaded files;
- audio, images, PDFs, exams, or reports;
- payment data;
- provider secrets.

Allowed logs should use:

- stable event type;
- request correlation id;
- organization id when tenant-scoped and allowed;
- internal user id when necessary and allowed;
- provider name;
- normalized reason code;
- timestamp.

## Static Check Requirements

Fase 1.4 static checks should assert:

1. `local_dev` appears only in approved auth fixture/adapter/test/docs contexts.
2. A production guard exists before Clerk integration begins.
3. No `ClerkProvider`, `@clerk`, Supabase Auth SDK, or Auth.js SDK import appears outside approved future boundaries.
4. The frontend shell still does not call real providers.
5. Test scenario files do not contain real-looking secrets or clinical payloads.
6. The adapter review and acceptance files still contain Clerk readiness criteria.

## Executable Test Requirements

Before Clerk integration, executable tests should prove:

1. local adapter success in development/test;
2. local adapter blocked in production;
3. missing provider blocked in production;
4. no fallback to local adapter after real-provider failure;
5. tenant access requires target organization membership;
6. operational role does not equal clinical authorization;
7. veterinarian, student, and attendant limits are enforced;
8. expired, malformed, anonymous, and revoked sessions fail closed;
9. audit/log output is minimized.

## Clerk Integration Gate

Do not install or connect Clerk until:

1. this hardening plan has been implemented or consciously updated;
2. static checks pass;
3. executable auth tests pass or their blocker is documented;
4. Git identity and first commit are resolved;
5. an ADR or decision entry confirms Clerk as the provider or states it remains provisional;
6. security review signs off on production fail-closed behavior;
7. no Quick Vet module outside auth requires Clerk-specific claims.

## Handoff

F1.4-B should implement the smallest safe provider-selection boundary. It should favor typed configuration results over throwing unstructured errors.

F1.4-C should update no-dependency checks so unsafe provider usage is caught even before dependencies install.

F1.4-D should turn the unit roadmap into real tests once the runtime is available.

F1.4-E should review the final boundary for LGPD, tenant isolation, sensitive logging, and clinical access escalation.
