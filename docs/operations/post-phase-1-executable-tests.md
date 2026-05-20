# Post-Phase 1 Executable Tests - Provider-Free Unit Milestone

Status: implemented.
Owner: coordinator with P1-A Architect/Planner, P1-B Builder/Tester and P1-C
Reviewer/Tester threads.
Date: 2026-05-19.

## Objective

Create the first executable unit-test milestone after the Phase 1-8 foundation
sequence, without connecting real providers, external APIs, database, AI,
Mercado Pago, WhatsApp, storage, queues or observability.

The first target is `src/modules/quality/**` because it is deterministic,
provider-free and already represents production release gates for clinical
safety, LGPD/log hygiene, tenant isolation, provider readiness, red-team and
rollback/incident readiness.

## Implemented Harness

The harness uses only the existing TypeScript toolchain and Node's built-in
test runner.

Files:

- `tsconfig.unit.json` compiles only `src/modules/quality/**` and
  `tests/unit/**` into ignored `tmp/unit-tests`;
- `scripts/run-unit-tests.mjs` removes stale compiled output, runs TypeScript,
  executes `node --test`, and cleans up again;
- `tests/unit/quality-gate.test.ts` imports real code from
  `src/modules/quality/index.js`;
- `package.json` exposes `test:unit`;
- `scripts/check-post-phase-1.mjs` verifies the provider-free harness posture;
- `scripts/check-static-suite.mjs` now includes the post-phase 1 check.

Commands:

```text
npm run test:unit
npm run check:post-phase-1
```

## Coverage Included

The initial suite includes six deterministic tests:

| ID | Behavior |
| --- | --- |
| QLT-001 | `PROVIDER_FREE_QUALITY_BOUNDARY` stays provider-free and deterministic |
| QLT-003 | Production is blocked when a required external dependency is not approved |
| QLT-004 | Production is blocked if the quality module permits live provider calls |
| QLT-005 | Production is blocked when critical clinical gate coverage fails |
| QLT-010 | Audit metadata drops sensitive keys and unsafe values |
| QLT-STAGING | Staging can pass with staging-approved dependency while production remains false |

## Fixture Policy

All fixtures are synthetic. Tests must not include real tutor, animal, clinic,
professional, payment, WhatsApp, exam, image, audio, document, prompt, token or
credential data.

Fixture builders should keep using reason codes, booleans and enum values
instead of clinical narratives. Test output must stay reduced to decision
status, gate area, finding code and blocker reason.

## Non-Goals

This milestone does not:

- install Vitest, Jest, Playwright, Prisma, SDKs or any new package;
- create database schemas, migrations or seed data;
- call WhatsApp, Mercado Pago, LLM, embeddings, vector DB, storage, auth or
  observability providers;
- create provider mocks that resemble live integrations;
- add e2e or browser tests;
- treat quality-gate unit tests as production approval.

## Verification Evidence

Latest local verification:

- `npm run test:unit` passed with 6 tests and 6 passes;
- `npm run check:post-phase-1` passed with 212 assertions and no warnings or
  blockers;
- `npm run typecheck` passed;
- `npm run lint` passed;
- `npm run check` passed;
- `npm run build` passed.

## Next Expansion

The next provider-free test slices should cover:

1. trial and billing access decisions;
2. clinical access by veterinarian, student and attendant profile;
3. audit metadata redaction policies;
4. tenant-isolation pure decision helpers;
5. emergency referral and no-autonomous-prescription rules before any LLM
   integration.
