# Fase 1.8 - Tooling Readiness And Runtime Tests Bridge

Date: 2026-05-19
Status: planned as architect/planner coordination
Thread: F1.8-A - Architect/Planner
Ownership: `docs/operations/phase-1-8-execution.md`, `specs/features/tooling-and-runtime-tests.md`

## Objective

Fase 1.8 coordinates a tooling readiness round for QuickVet Pro.

The goal is to prepare the bridge between the current governance/static foundation and future executable TypeScript tests, without implementing product behavior, connecting APIs, adding providers or changing runtime code.

This phase exists because Fases 1.6 and 1.7 created scenario contracts and traceability governance. The next safe move is to define what the project needs before those artifacts become real unit, integration and e2e tests.

## Current Context

The project already has:

- foundation documentation and AGENTS governance;
- module boundaries for auth, organizations, users, whatsapp, ai-coordinator, agents, billing, files, audit and admin;
- static checks for foundation, source contracts, Prisma schema, UI contracts, auth guard, clinical access, domain scenarios and traceability;
- domain scenario fixtures for clinical access, auth guard and tenant isolation;
- traceability artifacts linking specs, risks, scenarios and planned evidence.

The project does not yet have a reliable local package tooling path for executable tests.

## Known Blockers

| Blocker | Impact | Required Resolution |
| --- | --- | --- |
| `npm` is absent from the available PATH | Cannot install dependencies, run package scripts through npm or add test frameworks safely. | Configure Node/npm or document the bundled runtime path as a temporary bridge. |
| `pnpm` is absent from the available PATH | Cannot use pnpm workspace/package workflows. | Decide whether pnpm is the package manager and install/configure it. |
| `yarn` is absent from the available PATH | Cannot use yarn workflows. | Not required if npm or pnpm is selected. |
| `tsc` is absent from the available PATH | Cannot typecheck TypeScript with the standard compiler command. | Install project dependencies and expose TypeScript through package scripts. |
| Git identity is absent | Cannot create clean commits from this machine. | Configure `user.name` and `user.email` before committing. |
| No real backend runtime yet | Scenario contracts cannot import real services. | Keep first executable tests focused on pure domain functions. |
| No database/provider harness yet | Integration tests for Prisma, WhatsApp, Mercado Pago, storage, auth and AI cannot run honestly. | Add these only after provider contracts and local test containers/mocks are approved. |

## Scope

In scope:

- define readiness criteria for executable tests;
- define thread ownership for tooling and test bridge work;
- define how existing scenario contracts should become runtime tests;
- define what remains static, what becomes unit test and what waits for integration/e2e;
- define the order of test enablement;
- define how Fase 1.8 prepares Fase 2 without implementing Fase 2 features.

Out of scope:

- implementing product functionality;
- adding dependencies;
- editing runtime source files;
- connecting WhatsApp, Mercado Pago, auth, storage, database, LLM, RAG or vector DB;
- creating real clinical answers;
- writing tests that depend on unavailable package tooling;
- changing static suite scripts in this architect/planner thread;
- committing changes.

## Planned Threads

| Thread | Agent | Ownership | Output |
| --- | --- | --- | --- |
| F1.8-A | Architect/Planner | This execution plan and feature spec | Tooling readiness model, limits, blockers and bridge to executable tests. |
| F1.8-B | Explorer | Read-only environment mapping | Confirm available Node runtimes, package managers, Git identity state and current scripts. |
| F1.8-C | Tester | Future runtime test design | Propose first unit tests for pure domain policies without providers. |
| F1.8-D | Builder | Future tooling setup | Add package manager/test runner only after approval and environment decision. |
| F1.8-E | Reviewer | Technical review | Check that test setup does not introduce provider coupling or product implementation. |
| F1.8-F | Security Reviewer | Security test readiness | Ensure logs, tenant isolation and sensitive data rules are testable without real data. |
| F1.8-G | Clinical Safety Reviewer | Clinical safety test readiness | Ensure emergency escalation, diagnosis limits and prescription limits map to executable cases. |
| F1.8-H | Docs Writer | Final report | Summarize readiness, blockers, commands and next approved implementation tasks. |

Threads should run in parallel only when file ownership is disjoint. Explorer threads are read-only. Builder work must wait for explicit approval to change package tooling.

## Readiness Model

Use this path for converting governance into executable validation:

1. Scenario contract exists as JSON or Markdown.
2. Traceability row links scenario to spec, risk and owner module.
3. Pure domain boundary exists or is planned.
4. Test runner/tooling is available and documented.
5. Unit test imports only pure functions and synthetic fixtures.
6. Integration test waits for database/provider harness.
7. E2E test waits for app runtime and approved provider mocks.

## First Runtime Test Candidates

Prioritize tests that are pure, high-risk and provider-free:

1. clinical emergency escalation classification;
2. role-based clinical access decisions;
3. no autonomous prescribing for non-veterinarian profiles;
4. no definitive diagnosis language policy;
5. trial expiration by 7 days or 30 messages;
6. billing lock decision when subscription is inactive;
7. tenant scope authorization decisions;
8. audit log minimization policy;
9. file access ownership decision;
10. RAG evidence provenance label validation.

These candidates prepare implementation safely because they test business and safety rules before any real WhatsApp, Mercado Pago, LLM, RAG, storage or database integration.

## Criteria For Ready

Fase 1.8 is ready when:

1. the tooling readiness objective is documented;
2. blockers are explicit;
3. thread ownership is explicit;
4. no product code is changed;
5. no provider or API is connected;
6. executable test candidates are prioritized;
7. static, unit, integration and e2e boundaries are separated;
8. the bridge to Fase 2 is clear;
9. final reporting lists only files changed in this phase.

## How This Prepares Fase 2

Fase 2 is expected to cover landing page, onboarding, CRMV/RA/vinculo validation and trial.

Fase 1.8 prepares Fase 2 by defining the test runway before implementation starts:

- onboarding can be built against explicit acceptance and traceability rows;
- validation flows can start with pure status/permission tests before external verification is added;
- trial logic can be tested as a pure policy before billing is connected;
- UI work can reference stable contracts instead of inventing business rules;
- future builders can add runtime tests without mixing package setup with product feature work.

This does not violate scope because Fase 1.8 only defines readiness and sequencing. It does not implement onboarding, CRMV validation, trial enforcement, billing, UI flows or provider integrations.

## Risks

| Risk | Mitigation |
| --- | --- |
| Tooling setup becomes mixed with product implementation | Keep Fase 1.8 as planning only; create a separate approved builder task for tooling. |
| Static checks are mistaken for runtime proof | Label evidence levels clearly and prioritize real unit tests next. |
| Tests require providers too early | Start with pure policy functions and synthetic fixtures. |
| Clinical safety tests drift from docs | Link each future test to traceability and clinical safety rules. |
| Sensitive data enters fixtures | Use synthetic examples only and forbid real tutor, animal, phone, file or clinical data. |
| Git remains uncommittable | Resolve Git identity before formal commit workflow. |

## Handoff

The next approved implementation-neutral step is an Explorer thread that maps the current local runtime and package tooling options without editing files.

After that, a Builder thread can be approved to configure one package manager and one test runner, then a Tester thread can convert the first pure policy scenarios into executable TypeScript tests.
