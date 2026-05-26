# Fase 1.6 - No-Dependency Scenario Runner Execution

Date: 2026-05-19
Status: documentation only
Thread: F1.6-A - Scenario Runner Planner
Ownership: `docs/operations/phase-1-6-execution.md`, `docs/architecture/no-dependency-scenario-runner.md`, `specs/features/domain-scenario-runner.md`

## Objective

Fase 1.6 plans a no-dependency scenario runner for QuickVet Pro domain policies. The runner will execute JSON scenario files and compare their expected outcomes against small deterministic adapters while the full Node package toolchain is still not available.

The goal is to turn the existing scenario files into a clearer executable safety net without pretending this replaces TypeScript unit tests, type checking, Next.js build, Prisma validation, browser QA, or future integration tests.

## Why This Phase Exists

Previous phases created pure domain boundaries and static checks:

- F1.4 created the local auth production guard.
- F1.5 created the clinical access policy and scenario fixtures.
- Current static checks validate markers, fixture shape and forbidden provider coupling.

F1.6 adds a bridge between documentation/static checks and real test execution. It should validate that scenario files are internally consistent, complete, safe to log, and aligned with expected policy outcomes. It should not claim runtime coverage of the TypeScript implementation unless a later test thread imports or compiles that implementation with real tooling.

## Scope

In scope:

- plan a plain Node scenario runner with no external packages;
- define a normalized scenario JSON contract;
- define a manifest for scenario suites;
- define how expected outcomes, reason codes and safety flags are compared;
- define runner limitations and reporting language;
- define thread ownership for future implementation;
- define handoff from no-dependency runner to real TypeScript tests.

Out of scope for this planner thread:

- implementing the runner;
- changing existing scenario JSON files;
- changing source policies;
- changing `check-static-suite`;
- adding package dependencies;
- compiling TypeScript;
- connecting auth, billing, WhatsApp, IA, RAG, Prisma or Mercado Pago;
- generating clinical responses.

## Planned Thread Breakdown

| Thread | Agent | Ownership | Output |
| --- | --- | --- | --- |
| F1.6-A | Scenario Runner Planner | This execution plan, architecture doc and feature spec | Scope, limitations, task IDs, acceptance and handoff. |
| F1.6-B | Builder | `scripts/run-domain-scenarios.mjs`, `tests/static/domain-scenario-runner-manifest.json` | First plain Node runner and manifest parser. |
| F1.6-C | Auth Guard Adapter Builder | `tests/static/evaluators/local-auth-guard.evaluator.mjs`, auth guard scenario updates only if assigned | Outcome comparison for local auth guard scenarios. |
| F1.6-D | Clinical Access Adapter Builder | `tests/static/evaluators/clinical-access.evaluator.mjs`, clinical access scenario updates only if assigned | Outcome comparison for clinical access scenarios. |
| F1.6-E | Static Suite Integrator | `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `tests/static/README.md` | Wire runner into the existing no-dependency suite and document command usage. |
| F1.6-F | Tester/Reviewer | `tests/unit/*scenario-runner*`, `tests/static/*runner*` docs as assigned | Negative cases for malformed JSON, duplicate IDs and mismatched outcomes. |
| F1.6-G | Security/Clinical Reviewer | `docs/reviews/`, `specs/acceptance/` as assigned | Review logging, LGPD minimization, clinical boundary wording and false-confidence risk. |
| F1.6-H | Reporter | `docs/operations/phase-1-6-report.md` | Final report with checks run, files changed, limitations and next steps. |

Threads may run in parallel only when ownership is disjoint. Builders must not overwrite scenario files owned by another thread.

## Task IDs

| ID | Task | Agent | Exit Criteria |
| --- | --- | --- | --- |
| F1.6-T01 | Define runner contract and limitations | Planner | This plan and architecture/spec are present. |
| F1.6-T02 | Create runner manifest format | Builder | Manifest lists domain, scenario file, evaluator and required fields. |
| F1.6-T03 | Implement JSON loader and schema-lite validation | Builder | Invalid JSON, missing scenarios, duplicate IDs and missing expected blocks fail. |
| F1.6-T04 | Implement expected outcome comparison | Builder | Outcome, reason codes, safe mode and no-provider flags can be compared. |
| F1.6-T05 | Add local auth guard evaluator | Auth Guard Adapter Builder | Existing `LAG-*` scenarios can pass/fail by expected code. |
| F1.6-T06 | Add clinical access evaluator | Clinical Access Adapter Builder | Existing `CAP-*` scenarios can pass/fail by expected outcome and core reason codes. |
| F1.6-T07 | Add negative runner fixtures | Tester | Runner fails predictably for malformed or incomplete scenarios. |
| F1.6-T08 | Wire into static suite | Static Suite Integrator | Existing aggregate check can run the scenario runner. |
| F1.6-T09 | Review safety and false-confidence messaging | Security/Clinical Reviewer | Reports clearly say this is not a substitute for TypeScript tests. |
| F1.6-T10 | Write final report | Reporter | Report lists files changed, checks run, limitations and handoff. |

## Runner Boundaries

The runner should:

- run with plain `node` and built-in modules only;
- read only files listed in its manifest;
- fail closed on invalid JSON, duplicate scenario IDs, missing expected outcomes or unsupported domains;
- compare expected values without logging raw clinical content;
- use deterministic evaluator adapters with no provider calls;
- return non-zero exit code on failure;
- print a concise summary of passed scenarios and failed assertions.

The runner must not:

- claim TypeScript compile coverage;
- claim policy implementation coverage unless a later real test imports the policy implementation;
- call network, database, storage, WhatsApp, auth, LLM, RAG, billing or Prisma providers;
- read `.env`, secrets, clinical files, uploads or user documents;
- log raw prompts, raw clinical message text, images, PDFs, audio transcripts or provider payloads;
- mutate source files or scenario files while running.

## Expected Initial Domains

| Domain | Scenario File | Expected Outcome Fields |
| --- | --- | --- |
| `local-auth-guard` | `tests/static/auth-guard-scenarios.json` | `expectedAllowed`, `expectedCode` |
| `clinical-access` | `tests/static/clinical-access-scenarios.json` | `expected.outcome`, `expected.reasonCodes`, `expected.safeMode`, `expected.noExternalProviders` |

Future domains can include `trial-consumption`, `audit-event-policy`, `tenant-isolation` and `file-access`, but only after the domain policy contract exists.

## Acceptance For F1.6

F1.6 is complete when:

1. the runner contract is documented;
2. the runner limitation language is visible in docs and command output;
3. JSON scenario files can be validated through one plain Node entrypoint;
4. expected policy outcomes can be compared for at least local auth guard and clinical access scenarios;
5. failures include file, scenario ID and mismatched field;
6. no raw clinical content or secrets are printed;
7. the static suite can call the runner;
8. docs explicitly state that this does not replace TypeScript unit tests, type checking or build;
9. a final report lists files changed, checks run, risks and next steps.

## Handoff To Real Tests

When package tooling is available, the no-dependency runner should become a companion check, not the main proof of correctness.

Real test handoff:

- convert `local-auth-guard` scenarios into TypeScript unit tests that import `evaluateLocalAuthRuntimeGuard`;
- convert `clinical-access` scenarios into TypeScript unit tests that import `decideClinicalAccess`;
- keep scenario JSON as shared fixtures if useful;
- add type-level assertions for outcome and reason-code vocabulary;
- add mutation/negative tests for client-forged authority, trial/billing blocks and emergency override;
- keep the no-dependency runner in `npm run check:static` only as an early, low-friction guard.

## Risks

| Risk | Mitigation |
| --- | --- |
| False confidence from duplicated evaluator logic | Runner output must say `scenario contract check`, not `unit test`; real tests remain required. |
| Evaluator drifts from TypeScript policy | Keep evaluators tiny, document them as temporary adapters and convert scenarios into real tests as soon as tooling is available. |
| Raw clinical content appears in fixtures or logs | Scenario schema should use abstract risk tags and normalized flags instead of raw messages. |
| Runner becomes another broad static marker check | Require field-level expected outcome comparison, scenario IDs and mismatch reporting. |
| Scenario file is edited by multiple threads | Use explicit ownership and do not overwrite unrelated scenario changes. |

## Handoff To F1.6-B

Implement only the generic runner and manifest parser. Do not edit policy source, do not add dependencies and do not connect providers.
