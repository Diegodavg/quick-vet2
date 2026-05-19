# Phase 1.8 Report - Tooling Readiness

## Objective

Create a no-dependency readiness layer that exposes local environment blockers before the project moves from static governance checks to executable TypeScript tests.

This phase does not implement product behavior, install dependencies, run migrations, connect providers, configure Mercado Pago, enable WhatsApp, run AI or process real clinical data.

## Threads

| Thread | Assigned role | Scope | Result |
| --- | --- | --- | --- |
| F1.8-A | Architect/Planner | Execution plan and feature spec | Completed |
| F1.8-B | Tooling Builder | Read-only environment diagnostic | Completed |
| F1.8-C | Tester | Runtime test conversion roadmap | Completed |
| F1.8-D | Security/Release Reviewer | Local tooling and first commit runbooks | Completed |
| F1.8-E | Reviewer/Integrator | Static suite fit review and manifest update | Completed |

## Delivered Artifacts

- `docs/operations/phase-1-8-execution.md`
- `docs/operations/phase-1-8-report.md`
- `specs/features/tooling-and-runtime-tests.md`
- `scripts/check-tooling-readiness.mjs`
- `tests/static/tooling-readiness-expected.json`
- `tests/runtime/README.md`
- `tests/runtime/executable-test-roadmap.md`
- `docs/operations/local-tooling-runbook.md`
- `docs/operations/first-commit-checklist.md`
- `docs/reviews/f1-8-tooling-readiness-review.md`
- `tests/static/checks-manifest.json`
- `scripts/check-static-suite.mjs`
- `package.json`
- `docs/operations/execution-log.md`
- `docs/operations/task-threads.md`

## Tooling Diagnostic

Default mode:

```text
node scripts/check-tooling-readiness.mjs
```

Default mode exits `0` and reports readiness status. It is now wired into the aggregate static suite.

Strict mode:

```text
node scripts/check-tooling-readiness.mjs --strict
```

Strict mode exits non-zero when blockers exist and should be used for pre-commit or CI after local tooling is configured.

## Current Environment Result

Current status is `BLOCKED`:

- Git `user.name` is not configured.
- Git `user.email` is not configured.
- `npm` is not found on PATH.
- `tsc` is not found on PATH.
- `pnpm` and `yarn` are warnings only.
- Bundled Codex Node is available and satisfies Node >= 20.

## Verification

The aggregate suite includes tooling readiness in non-strict mode:

```text
Foundation check passed.
Source contract check passed (206 assertions).
Prisma schema static check passed (45 assertions).
UI contract check passed (141 assertions).
Auth guard check passed (58 assertions).
Clinical access static check passed (265 assertions).
Domain scenario contract check passed (792 assertions, 74 scenarios).
Domain scenario static check passed (38 assertions).
Traceability check passed (626 assertions).
Tooling readiness status: BLOCKED.
All static checks passed.
```

## Recommended Next Step

Configure Git identity and install or repair Node/npm in PATH. Then run:

```text
npm install
npm run check
npm run typecheck
npm run lint
npm run build
npm run check:tooling:strict
```

After that, convert the first high-risk scenario group into executable tests: emergency clinical referral runtime tests.
