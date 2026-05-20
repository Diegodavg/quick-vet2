# Post-Phase 1 Unit Tests Review

## Scope

Role: P1-C Reviewer/Tester.

This review defines the provider-free readiness gate for the first executable
unit test harness after Phase 1. It does not connect real providers, APIs,
databases, AI, Mercado Pago, WhatsApp, storage or observability. The
coordinator later adopted the reviewed harness, wired `package.json` and added
the check to the static suite without installing dependencies or connecting
providers.

Owned files for this task:

- `docs/reviews/post-phase-1-unit-tests-review.md`
- `tests/static/post-phase-1-unit-test-readiness.json`
- `scripts/check-post-phase-1.mjs`

Nao alterado por esta tarefa (thread P1-C isolada):

- `package.json`
- `scripts/check-static-suite.mjs`
- `tsconfig.json`
- existing app, provider, module or test-plan files

Alterado depois pelo coordinator:

- `package.json`
- `scripts/check-static-suite.mjs`

## Current Finding

The repository has strong static and contract planning, and the post-Phase 1
executable unit-test harness has now been accepted by the coordinator.

Required harness artifacts currently expected by the checker:

| Artifact | Required role | Current expected status |
| --- | --- | --- |
| `tsconfig.unit.json` | Compile unit tests and pure source modules without app/build/provider scope | Present; static hygiene checked |
| `scripts/run-unit-tests.mjs` | Local runner for provider-free unit tests | Present; static hygiene checked |
| `tests/unit/quality-gate.test.ts` | First executable unit coverage for pure quality-gate behavior | Present; provider-free and deterministic markers covered |
| `package.json` script | Coordinator integration, expected as `test:unit` | Present |

## Provider-Free Contract

The harness should prove pure TypeScript behavior only. The first unit-test
target should be `src/modules/quality/quality-gate.ts` because it is a pure
quality/release gate and already contains safety-critical contracts for:

- provider-free and deterministic release decisions;
- emergency and clinical-safety gate requirements;
- autonomous prescription and definitive diagnosis blocking;
- raw clinical log rejection;
- tenant isolation and LGPD/log hygiene gates;
- provider-readiness blocking when live provider calls are allowed.

The harness must not import or instantiate provider SDKs such as OpenAI,
Prisma Client, Mercado Pago, WhatsApp/Baileys, Supabase, Clerk, Auth.js,
Redis/BullMQ, S3 or observability clients. It also must not call network APIs,
read real provider credentials, run migrations, start containers or require
real tenant/clinical data.

## Expected Harness Shape

`tsconfig.unit.json` should preferably extend the base TypeScript config. It
may keep `noEmit=true` or emit compiled unit-test JavaScript only into `tmp/`.
Its include list must stay limited to pure source modules and `tests/unit`
targets, and it must not pull integration/e2e areas into the unit harness. Node
test types are recommended if the runner uses Node's built-in test module.

`scripts/run-unit-tests.mjs` should be a small local runner. It may spawn local
Node/TypeScript commands, but it must not install packages, run builds, run
migrations, call provider CLIs, or touch external services.

`tests/unit/quality-gate.test.ts` should use deterministic fixtures and assert
the quality gate behavior directly. Minimum coverage should include a happy
provider-free decision, production blocking for unresolved clinical safety,
blocking of autonomous prescription and definitive diagnosis, log hygiene, and
provider runtime-call denial.

The package script has been added by the coordinator:

```json
{
  "scripts": {
    "test:unit": "node scripts/run-unit-tests.mjs"
  }
}
```

## Checker Added

`scripts/check-post-phase-1.mjs` is a read-only static checker. It reads
`tests/static/post-phase-1-unit-test-readiness.json`, verifies required
artifacts and hygiene markers, scans harness files for high-confidence provider
and secret markers, and reports package script readiness as a future
coordinator integration warning.

Default mode exits successfully even when blockers are reported so the current
no-dependency workflow can continue. `--strict` is available for future CI
hardening.

## Review Outcome

Current outcome: accepted for coordinator integration. This is runtime evidence
for the provider-free quality boundary only; it is not production approval and
does not justify connecting real providers yet.

Latest checker result after coordinator integration:

- status: `OK`;
- assertions: `212`;
- summary: `OK=33`, `WARN=0`, `BLOCKED=0`.

Recommended next step:

1. Expand provider-free unit tests to trial, billing access and clinical access.
2. Add audit redaction and tenant-isolation pure tests.
3. Keep real WhatsApp, Mercado Pago, database, LLM and storage integration out
   of scope until explicit provider decisions and secrets handling are approved.
