# Feature Spec - Domain Scenario Runner

## Summary

Create a no-dependency domain scenario runner that executes JSON scenario fixtures for pure QuickVet Pro domain policies and compares expected normalized outcomes.

This feature is a safety bridge for the current foundation stage. It is not a replacement for TypeScript tests, type checking, Next.js build, Prisma validation, browser QA, clinical quality evaluation or integration tests.

## Users

- Codex builder agents that need quick feedback before package tooling is available.
- Reviewer and tester agents that need consistent scenario IDs and outcome mismatch reports.
- Security and clinical safety reviewers that need low-friction checks for high-risk boundaries.

## Problem

The project has important pure-policy scenarios, but current no-dependency scripts mostly check file markers, JSON shape and forbidden provider coupling. They do not provide a unified way to run scenario suites and compare expected domain outcomes.

Until dependencies and real test tooling are available, the project needs a lightweight runner that can catch obvious drift in scenario contracts while clearly stating its limitations.

## Goals

- Validate scenario manifest and scenario JSON files.
- Detect duplicate scenario IDs.
- Ensure required expected fields exist.
- Execute deterministic suite-specific evaluators.
- Compare actual normalized outcomes to expected outcomes.
- Produce safe, concise pass/fail output.
- Return non-zero status on failure.
- Integrate with the existing static check suite.
- Preserve clear handoff to real TypeScript tests.

## Non-Goals

- No product feature behavior.
- No provider integration.
- No database, Prisma, WhatsApp, Mercado Pago, auth SDK, storage, LLM, RAG or embeddings.
- No TypeScript compilation.
- No browser rendering.
- No clinical answer generation.
- No validation of real medical correctness.
- No replacement for future unit/integration/e2e tests.

## Functional Requirements

### Runner

1. The runner must be executable with plain Node and built-in modules only.
2. The runner must load a manifest file listing scenario suites.
3. The runner must validate required manifest fields.
4. The runner must load each scenario file referenced by the manifest.
5. The runner must fail on invalid JSON.
6. The runner must fail on missing or empty `scenarios`.
7. The runner must fail on duplicate scenario IDs within a suite.
8. The runner must fail on missing expected fields configured by the suite.
9. The runner must load a deterministic evaluator for each suite.
10. The runner must compare expected and actual values for configured fields.
11. The runner must return exit code `1` if any comparison fails.
12. The runner must print a limitation notice on success and failure.

### Scenario Data

1. Scenario IDs must be stable.
2. Scenario fixtures must use synthetic normalized data.
3. Scenario fixtures must include `riskTags`.
4. Scenario fixtures must avoid raw clinical text and personal data.
5. Scenario expected values must use the vocabulary defined by the domain policy docs.

### Evaluators

1. Evaluators must be pure and deterministic.
2. Evaluators must not call external providers.
3. Evaluators must not read `.env` or secrets.
4. Evaluators must not read uploads, clinical files or user documents.
5. Evaluators must not mutate source, fixtures or generated files.
6. Evaluators must describe their coverage as contract-reference coverage.

### Reporting

1. Success output must include suites run, scenario count and comparison count.
2. Failure output must include suite ID, scenario ID, field path, expected value and actual value.
3. Output must not include raw clinical content, uploaded document names, phone numbers, credentials or provider payloads.
4. Output must say this is not a substitute for TypeScript tests, typecheck or build.

## Initial Suites

| Suite | Scenario File | Required Comparisons |
| --- | --- | --- |
| Local auth guard | `tests/static/auth-guard-scenarios.json` | `expectedAllowed`, `expectedCode` |
| Clinical access | `tests/static/clinical-access-scenarios.json` | `expected.outcome`, `expected.reasonCodes`, `expected.safeMode`, `expected.noExternalProviders` |

## Acceptance Criteria

1. A manifest can list multiple domain scenario suites.
2. Invalid manifest data fails with a clear error.
3. Invalid scenario JSON fails with a clear error.
4. Duplicate scenario IDs fail with a clear error.
5. Missing expected fields fail with a clear error.
6. A mismatched expected outcome fails with suite ID and scenario ID.
7. Local auth guard scenarios validate expected allowed/denied behavior.
8. Clinical access scenarios validate the main role/profile/capability outcomes.
9. The runner uses no external packages.
10. The runner does not call providers or read secrets.
11. The runner is wired into the static suite after existing marker checks.
12. Documentation says the runner is a no-dependency contract check, not a real test replacement.

## Handoff To Real Tests

After dependencies are installed and the project can run TypeScript tests:

1. Reuse scenario JSON as fixtures for real unit tests.
2. Import actual source functions in those tests.
3. Keep the no-dependency runner for early static feedback.
4. Make release readiness depend on real tests and build checks.
5. Keep clinical safety tests in `tests/clinical-safety/` as the higher-level safety catalog.

## Open Questions

- Should exact reason-code ordering ever be required, or should matching use contains-all semantics?
- Should the runner support per-suite `skip` with a required reason?
- Should future scenario fixtures live only in `tests/static/`, or should executable fixtures move beside their domain test plans?
- Should clinical access scenarios use the current `expected.outcome` vocabulary or be aligned to the TypeScript `ClinicalAccessOutcome` names before real tests?
