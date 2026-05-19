# Fase 1.4 - Auth Hardening and Test Handoff

Date: 2026-05-19

## Objective

Fase 1.4 hardens the local auth foundation before any real auth provider is installed or connected. The goal is to prove that `local_dev` is a controlled development/test adapter, never a production fallback, and to prepare the first executable test layer once the local Node/npm environment is available.

This phase still does not connect Clerk, Supabase Auth, Auth.js, Prisma databases, WhatsApp, Mercado Pago, storage, LLM, embeddings, RAG, or clinical workflows.

## Current State From Fase 1.3

- Git repository exists locally.
- Git identity is still a blocker for commits unless configured by the user.
- `npm`, `pnpm`, `yarn`, and `tsc` were not available in the current environment.
- Static no-dependency checks passed in the coordinator run:
  - `scripts/check-foundation.mjs`
  - `scripts/check-source-contracts.mjs --strict`
  - `scripts/check-prisma-schema.mjs`
  - `scripts/check-ui-contracts.mjs`
- `LocalAuthAdapter` and `AuthProviderAdapter` exist as provider-neutral foundation code.
- Reviews identified the main hardening requirement: `local_dev` must fail closed outside development/test and must not be used as fallback when a real provider is missing or fails.

## Phase Boundary

### In Scope

1. Define the execution plan for auth hardening.
2. Define the handoff from static checks to future executable tests.
3. Define criteria for a production guard around local/mock auth.
4. Define environment-blocker handling.
5. Define acceptance criteria before Clerk integration.
6. Preserve clear ownership so parallel agents can work safely.

### Out of Scope

1. Installing Clerk, Supabase Auth, Auth.js, or any real auth SDK.
2. Creating production auth sessions, cookies, webhooks, or secrets.
3. Connecting real databases or running migrations.
4. Implementing WhatsApp, Mercado Pago, AI, RAG, files, or clinical product flows.
5. Adding real user, patient, tutor, CRMV, RA, payment, or clinical data.
6. Replacing the current adapter with a provider-specific implementation.

## Recommended Threads

| Thread | Agent | Ownership | Deliverable | Dependencies | Status |
| --- | --- | --- | --- | --- | --- |
| F1.4-A | Planner/Handoff | `docs/operations/phase-1-4-execution.md`, `docs/operations/test-execution-handoff.md`, `docs/architecture/auth-hardening-plan.md` | This execution plan, test handoff, and auth hardening plan | F1.3 report and reviews | In progress |
| F1.4-B | Backend Hardening Builder | `src/modules/auth/**`, related auth exports only | Adapter selection boundary and production fail-closed guard for `local_dev` | F1.4-A | Pending |
| F1.4-C | Static Check Builder | `scripts/check-source-contracts.mjs`, `tests/static/**` only | Static assertions that detect unsafe `local_dev` usage and provider SDK leakage | F1.4-A, F1.4-B draft | Pending |
| F1.4-D | Tester | `tests/unit/**`, package test config if approved | First executable unit tests for auth policy, local adapter, fixture integrity, organization policy, and profile validation | Node/npm available; F1.4-B | Pending |
| F1.4-E | Security Reviewer | `docs/architecture/**`, `specs/acceptance/**` security files only | Review auth guard, sensitive-log boundaries, tenant isolation, and production-fail-closed behavior | F1.4-B, F1.4-C | Pending |
| F1.4-F | Frontend Boundary Reviewer | `src/app/**` if needed, frontend acceptance docs | Ensure UI cannot imply real auth, payment, WhatsApp, or clinical access before provider integration | F1.4-B | Pending |
| F1.4-G | Coordinator | `docs/operations/phase-1-4-report.md` and allowed check updates | Run checks, summarize results, record blockers, and prepare next phase | F1.4-B through F1.4-F | Pending |

## Execution Order

1. Planner defines the production guard and test handoff.
2. Backend builder adds a single adapter-selection boundary.
3. Static check builder updates no-dependency checks so unsafe auth changes are caught early.
4. Tester creates executable tests only after dependencies and runtime are available.
5. Security reviewer checks fail-closed behavior, logs, tenant isolation, and provider leakage.
6. Coordinator runs all available checks and produces the phase report.

## Required Auth Hardening Outcomes

1. `local_dev` can be selected only in explicit development/test modes.
2. Production and production-like environments fail closed if `local_dev` is selected.
3. Production and production-like environments fail closed if no real provider is configured.
4. A user-controlled request value cannot select mock auth.
5. A real-provider failure cannot silently fall back to `local_dev`.
6. Provider SDK imports stay inside future auth adapter or framework bootstrap files.
7. Domain modules continue to depend on Quick Vet contracts, not Clerk claims or provider-specific session shape.
8. Sensitive values are not logged: tokens, cookies, emails, phone numbers, CRMV/RA evidence, clinical text, files, payment payloads, or provider secrets.

## Environment Blocker Handling

If Node/npm is not available:

1. Do not install real providers as a workaround.
2. Continue documentation and source review only.
3. If a safe local `node` is available, run no-dependency checks only.
4. Record the exact blocker in the phase report.
5. Do not claim TypeScript, lint, build, Prisma validation, or executable tests passed.

If Git identity is not configured:

1. Do not create commits.
2. Record the intended commit scope.
3. Keep generated files staged only if the coordinator explicitly owns that step.

## Checks for Fase 1.4

Run these when the environment allows:

```powershell
node scripts/check-foundation.mjs
node scripts/check-source-contracts.mjs --strict
node scripts/check-prisma-schema.mjs
node scripts/check-ui-contracts.mjs
```

After dependencies are installed:

```powershell
npm run check
npm run typecheck
npm run lint
npm run build
npm test
```

No check may require real Clerk, Supabase Auth, Auth.js, WhatsApp, Mercado Pago, OpenAI, storage, production database, real patient data, or real credentials.

## Criteria Before Clerk Integration

Clerk integration may begin only after all items below are true:

1. Adapter selection is explicit and tested.
2. `local_dev` is blocked in production and hosted production-like environments.
3. Missing real provider configuration fails closed.
4. No product module outside auth imports Clerk SDK.
5. Local `User`, `Organization`, `Membership`, `ClinicalProfile`, trial, billing, audit, and clinical policy remain the source of truth.
6. Executable tests cover production guard, tenant isolation, role/profile separation, session expiry, revoked sessions, malformed dates, and fixture integrity.
7. Static checks catch unsafe provider imports and unsafe mock-auth usage.
8. An ADR or decision entry records whether Clerk is approved for MVP B2B or still provisional.
9. Security review confirms logs do not expose sensitive identity, clinical, payment, provider, or file data.
10. Coordinator report lists commands run, results, risks, blockers, and next steps.

## Handoff to Next Threads

F1.4-B should start with `docs/architecture/auth-hardening-plan.md` and implement the smallest possible adapter selection boundary. It should not introduce Clerk code.

F1.4-C should then update static checks to enforce the boundary without relying on installed dependencies.

F1.4-D should only write executable tests after the runtime is available. If runtime remains blocked, it should write a precise blocker report instead of simulated test results.

F1.4-E should review for production fail-closed behavior, tenant isolation, no sensitive logs, and no clinical privilege escalation through organization role.
