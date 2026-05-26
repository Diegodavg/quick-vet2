# No-Dependency Scenario Runner

## Purpose

The no-dependency scenario runner is a temporary execution layer for QuickVet Pro domain policy scenarios. It exists because the workspace currently relies on plain Node static checks before the package toolchain is fully available.

The runner should validate JSON scenarios and compare expected policy outcomes for pure domain boundaries such as local auth guard and clinical access. It must report its result as a scenario contract check, not as a substitute for TypeScript unit tests.

## Design Principles

- Plain Node only: use built-in modules such as `fs`, `path`, `url` and `process`.
- Deterministic: no clock reads unless the scenario supplies time explicitly.
- Provider-free: no auth SDK, database, Prisma, WhatsApp, Mercado Pago, storage, LLM, RAG, embeddings or HTTP calls.
- Read-only: no mutation of source, fixtures, uploads, environment variables or generated files.
- Minimal logging: print scenario IDs and normalized mismatch fields, never raw clinical content.
- Fail closed: invalid manifests, unsupported domains, invalid JSON, duplicate IDs or missing expected fields fail the run.
- Honest reporting: command output must not claim compile, typecheck, build, browser or real unit-test coverage.

## Non-Goals

The runner does not:

- compile TypeScript;
- import TypeScript source directly;
- run Next.js, Prisma, Vitest, Playwright, Jest or ESLint;
- prove runtime behavior in production;
- validate medical correctness;
- validate RAG citations;
- validate provider configuration;
- replace future unit, integration, e2e or clinical safety tests.

## Proposed File Layout

```text
scripts/
  run-domain-scenarios.mjs

tests/static/
  domain-scenario-runner-manifest.json
  auth-guard-scenarios.json
  clinical-access-scenarios.json
  evaluators/
    local-auth-guard.evaluator.mjs
    clinical-access.evaluator.mjs
```

The evaluator files are plain JavaScript contract adapters. They should be small and explicit. They should not import provider code or TypeScript source. Once TypeScript tooling is available, the scenario JSON should be reused by real unit tests that import the real source modules.

## Manifest Contract

Recommended manifest shape:

```json
{
  "version": "2026-05-19",
  "runner": "domain-scenario-runner",
  "suites": [
    {
      "id": "LOCAL-AUTH-GUARD",
      "domain": "local-auth-guard",
      "scenarioFile": "tests/static/auth-guard-scenarios.json",
      "evaluator": "tests/static/evaluators/local-auth-guard.evaluator.mjs",
      "requiredExpectedFields": ["expectedAllowed", "expectedCode"]
    }
  ],
  "limitations": [
    "Scenario contract check only.",
    "Does not replace TypeScript tests."
  ]
}
```

The runner should refuse to run suites with missing IDs, duplicate IDs, missing scenario files, missing evaluators or unknown domains.

## Scenario Contract

Every scenario file should include:

- `version`;
- `phase`;
- `domain` or `module`;
- `scenarios`, as a non-empty array.

Every scenario should include:

- stable `id`;
- `category`;
- short `title`;
- normalized input object;
- expected output object;
- `riskTags`, as a non-empty array.

Scenario files should avoid raw user prompts, raw clinical descriptions, file names from real users, phone numbers, tokens, emails, addresses and provider payloads.

## Evaluation Flow

1. Load and validate the manifest.
2. For each suite, load the scenario JSON.
3. Validate scenario shape and duplicate IDs.
4. Load the suite evaluator.
5. For each scenario, call the evaluator with normalized input only.
6. Compare configured expected fields.
7. Report mismatches with suite ID, scenario ID, field path, expected value and actual value.
8. Exit with code `1` when any suite fails.
9. Print a limitation footer on success and failure.

## Expected Field Comparison

The first runner should support simple field comparison:

- booleans;
- strings;
- arrays of strings, with optional `containsAll` behavior for reason codes;
- nested paths such as `expected.outcome` or `expected.reasonCodes`;
- explicit allowlists per suite.

Reason code comparison should usually require that actual reason codes contain all expected reason codes. It should not require exact ordering unless a domain spec says ordering is part of the contract.

## Initial Domain Adapters

### Local Auth Guard

Input:

- `runtimeEnvironment`;
- `allowLocalAuth`.

Expected:

- `expectedAllowed`;
- `expectedCode`.

The evaluator should mirror the production guard contract:

- missing runtime fails closed;
- development/test require explicit enablement;
- production, staging and preview fail closed;
- unknown environments fail closed.

### Clinical Access

Input:

- actor profile and role snapshot;
- requested capability;
- emergency signals;
- billing/trial state when present.

Expected:

- normalized outcome;
- reason codes;
- safe mode;
- `noExternalProviders=true`.

The evaluator should focus on high-risk invariants:

- owner/admin does not imply clinical authority;
- student remains educational;
- attendant remains operational triage;
- autonomous prescription is blocked;
- medication dosing is restricted;
- emergency referral overrides commercial denial;
- trial/billing block prevents non-emergency clinical processing;
- client-forged authority is ignored.

## Reporting Language

Successful output should use language like:

```text
Domain scenario runner passed: 21 scenarios, 84 comparisons.
Coverage: scenario contract check only. This does not replace TypeScript unit tests, typecheck, build or clinical QA.
```

Failure output should include only safe normalized data:

```text
CLINICAL-ACCESS CAP-003 expected expected.outcome="downgrade" but got "deny".
```

The runner must not print raw clinical text, uploaded document names, patient data, phone numbers, provider payloads or secrets.

## Relationship To Existing Static Checks

Existing scripts such as `check-auth-guard.mjs` and `check-clinical-access.mjs` validate source markers, fixture shape and forbidden provider coupling. The domain scenario runner should complement them by checking expected outcomes against deterministic contract adapters.

Recommended sequence inside the aggregate static suite:

1. foundation checks;
2. source contract checks;
3. Prisma shape checks;
4. UI marker checks;
5. auth guard marker checks;
6. clinical access marker checks;
7. domain scenario runner.

## Migration To Real Tests

When dependencies are available, the scenario JSON should be consumed by real test files:

- auth guard scenarios import the actual guard function;
- clinical access scenarios import the actual clinical policy function;
- fixture validation can remain in the no-dependency runner;
- static runner stays useful for environments where package tooling is unavailable;
- release readiness must depend on real tests, not only this runner.

## Security And LGPD Rules

- Scenario fixtures must stay synthetic and abstract.
- Logs must contain only scenario IDs, normalized field paths and mismatch values.
- No real tutor, animal, professional, organization, phone or clinical document data belongs in these fixtures.
- No evaluator may read `.env`, storage folders, upload folders, provider credentials or local secrets.
- Any scenario involving clinical text should use flags such as `emergencySignals`, not raw case narratives.

## Acceptance

The architecture is ready for implementation when:

1. manifest shape is documented;
2. scenario shape is documented;
3. evaluation flow is deterministic;
4. supported initial domains are clear;
5. comparison semantics are clear;
6. limitations are explicit;
7. logging rules protect sensitive data;
8. handoff to real TypeScript tests is explicit.
