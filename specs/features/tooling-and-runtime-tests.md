# Feature Spec - Tooling And Runtime Tests

## Summary

Define the readiness path for converting QuickVet Pro static checks, scenario contracts and traceability artifacts into executable runtime tests.

This is a planning and governance feature. It does not add dependencies, configure package tooling, implement product behavior or connect external services.

## Users

- Architect agents planning safe implementation phases.
- Explorer agents mapping local environment readiness.
- Builder agents preparing future package tooling tasks.
- Tester agents converting scenarios into unit, integration and e2e tests.
- Reviewer agents checking test boundaries.
- Security reviewers validating LGPD, tenant isolation and audit controls.
- Clinical safety reviewers validating triage, diagnosis and medication limits.

## Problem

QuickVet Pro has a strong documentation and static validation foundation, but executable TypeScript tests are not yet ready because local tooling is incomplete.

The project needs a bridge that prevents two common mistakes:

1. treating static checks as proof of product behavior;
2. adding test tooling and product implementation in the same unbounded task.

## Goals

- Document known runtime/tooling blockers.
- Define what can become unit tests first.
- Define what must wait for integration or e2e harnesses.
- Keep provider integrations out of test-readiness planning.
- Preserve clinical safety and LGPD boundaries.
- Prepare Fase 2 implementation with testable contracts.
- Keep package/tooling decisions visible before code changes.

## Non-Goals

- No product implementation.
- No landing page implementation.
- No onboarding implementation.
- No CRMV, RA or vinculo validation implementation.
- No trial enforcement implementation.
- No WhatsApp, Mercado Pago, auth, storage, database, LLM, RAG or vector DB integration.
- No dependency installation.
- No package manager migration.
- No real clinical data, tutor data, animal data, phone numbers, files, audios or images.

## Known Blockers

| Blocker | Current Effect |
| --- | --- |
| `npm` unavailable | Package scripts and dependency installation are blocked. |
| `pnpm` unavailable | pnpm workspace workflow is blocked. |
| `yarn` unavailable | yarn workflow is blocked. |
| `tsc` unavailable | Standard TypeScript typechecking is blocked. |
| Git identity unavailable | Commit workflow is blocked. |
| No provider harness | Integration/e2e tests against real services are not allowed yet. |

## Evidence Levels

Use these labels during the bridge from static governance to runtime tests:

| Level | Meaning |
| --- | --- |
| `static` | File markers, contracts or scenario shape are checked without importing implementation. |
| `scenario-contract` | Synthetic scenarios are validated for structure and expected decisions. |
| `unit-ready` | A pure domain boundary exists or is approved for implementation. |
| `unit` | Test imports real implementation without external providers. |
| `integration-ready` | Provider/database boundary and harness are approved. |
| `integration` | Test covers module boundary with controlled provider/database setup. |
| `e2e-ready` | App runtime and mock/provider strategy are approved. |
| `e2e` | Test covers user-facing flow end to end. |
| `blocked` | Cannot advance because tooling, contract or ownership is missing. |

## Runtime Test Strategy

Start with pure business and safety rules.

Unit tests should be provider-free and deterministic. They should import small policy modules and use synthetic fixtures from existing scenario contracts.

Initial unit candidates:

- clinical emergency escalation;
- clinical access by profile;
- diagnosis and prescription boundary decisions;
- trial expiration decision;
- billing lock/unlock decision;
- tenant scope authorization;
- audit log minimization;
- file access authorization;
- evidence provenance label policy.

Integration tests should wait until backend module boundaries, database strategy and provider mocks are approved.

E2E tests should wait until app runtime, auth flow, onboarding route and controlled provider doubles exist.

## Required Boundaries

Runtime tests must not:

- call real WhatsApp endpoints;
- call Mercado Pago;
- call auth providers;
- call storage providers;
- call LLM or embedding providers;
- read real PDFs, images, audios, exams or patient files;
- use real tutor, animal, phone, CRMV, RA, email or organization data;
- log raw clinical content during test execution;
- bypass role-based access expectations.

Runtime tests should:

- use synthetic fixtures;
- assert explicit outcomes;
- map to traceability rows;
- name the owner module;
- include clinical and LGPD risk tags where relevant;
- keep provider failures as planned scenarios until harnesses exist.

## Tooling Decision Points

Before enabling executable tests, the project should decide:

1. primary package manager: npm or pnpm;
2. test runner for TypeScript unit tests;
3. typecheck command;
4. lint command;
5. script naming convention;
6. CI entrypoint;
7. whether Prisma/client generation is allowed in local tests;
8. how provider mocks are represented;
9. how test fixtures avoid sensitive data.

## Acceptance Criteria

1. The feature documents current tooling blockers.
2. The feature separates static checks, unit tests, integration tests and e2e tests.
3. The feature defines first runtime test candidates.
4. The feature forbids real provider calls in readiness work.
5. The feature forbids real clinical and personal data in fixtures.
6. The feature explains how test readiness prepares Fase 2.
7. The feature keeps product implementation out of scope.
8. The feature gives future Builder and Tester threads a bounded handoff.

## Fase 2 Bridge

Fase 2 can begin more safely when this readiness path is respected.

The first Fase 2 features should reference executable or planned tests for:

- onboarding status transitions;
- profile validation status for veterinarian, student and attendant;
- organization membership and role assignment;
- trial start, message consumption and expiration;
- billing lock visibility;
- audit events without sensitive payloads.

This spec does not implement those features. It only defines the validation runway they should use.

## Open Questions

- Should the project standardize on npm for simplicity or pnpm for workspace readiness?
- Which test runner should be used for TypeScript unit tests?
- Should scenario JSON fixtures be imported directly by tests or transformed into typed fixtures?
- Should clinical safety tests run in a separate package script and release gate?
- Should Git identity be configured globally or only for this repository?
- Should runtime test setup happen before or after the first Fase 2 onboarding UI slice?

## Handoff

Next work should be split into two separate tasks:

1. Explorer: map the actual local runtime, package manager availability and Git configuration without edits.
2. Builder: after approval, configure one package manager and one test runner, then add the first provider-free unit tests.
