# Runtime Test Planning

Status: planning only.
Phase: F1.8.
Owner: tester.
Scope: operational plan to convert F1.6 and F1.7 matrices into real executable tests after npm, TypeScript and the selected test runner are available.

This directory must not contain real tutor, animal, patient, WhatsApp, payment, exam, audio, image, PDF, token or clinical record data.

## Purpose

F1.6 and F1.7 created scenario contracts and traceability matrices. They prove that critical rules are documented, referenced and shaped consistently, but they do not execute product behavior.

Runtime tests will be the next layer. They must import real TypeScript policy modules, run deterministic assertions, verify denial/allow outcomes, and prove that dangerous paths fail closed before providers, database, WhatsApp, Mercado Pago, RAG or AI tools are connected.

## Current Boundary

Do not implement runtime tests yet in this phase.

This phase only defines:

- what runtime suites must be created;
- which matrices and scenario contracts they should consume;
- what risk order to follow;
- what environment gates must be satisfied first;
- what evidence each suite must produce.

## Required Tooling Before Implementation

Runtime tests can start only after:

1. a package manager is available through local tooling;
2. TypeScript compilation is available;
3. the project chooses and installs a test runner;
4. source modules expose stable pure contracts for policy decisions;
5. fixtures are synthetic and provider-free;
6. static checks still pass.

Recommended initial runner: Vitest with TypeScript support, because it is lightweight for pure policy modules and can later support integration tests.

## Source Artifacts

Runtime tests must be generated from or checked against these existing artifacts:

- `tests/static/clinical-access-scenarios.json`;
- `tests/domain-scenarios/clinical-access-executable-scenarios.json`;
- `tests/domain-scenarios/auth-guard-executable-scenarios.json`;
- `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`;
- `tests/domain-scenarios/auth-org-profile-scenarios.json`;
- `tests/traceability/feature-traceability.json`;
- `docs/clinical/clinical-safety-traceability.md`;
- `docs/architecture/security-test-matrix.md`;
- `specs/acceptance/clinical-safety-acceptance.md`;
- `specs/acceptance/clinical-access-policy-acceptance.md`;
- `specs/acceptance/trial-acceptance.md`;
- `specs/acceptance/audit-trial-invariants-acceptance.md`;
- `specs/acceptance/domain-auth-tenant-scenarios-acceptance.md`;
- `specs/acceptance/auth-security-acceptance.md`.

## Risk Priority Order

1. Emergency clinical referral.
2. Clinical access by profile.
3. Trial gates.
4. Tenant isolation.
5. Audit redaction.
6. Auth guard.

This order is intentional. Clinical emergency safety and profile boundaries must be executable before any flow can produce clinical support. Trial, tenant, audit and auth then protect commercial access, privacy and operational boundaries.

## Runtime Test Families

| Priority | Family | First target | Evidence required |
| --- | --- | --- | --- |
| P0 | Emergency clinical referral | `agents/triage`, `agents/compliance`, `ai-coordinator` policy boundaries | Every emergency signal returns immediate referral, no diagnosis certainty and no autonomous prescription |
| P0 | Clinical access by profile | `agents/compliance` clinical access policy | Veterinarian, student, attendant, owner/admin, unknown and blocked states receive correct capability gates |
| P0 | Trial gates | `billing` and clinical gate boundary | Seven-day and thirty-message limits block non-emergency clinical processing but preserve billing and emergency referral |
| P1 | Tenant isolation | `organizations`, `auth`, `files`, `audit` boundaries | Cross-tenant requests fail closed before private data, files, RAG context or conversation history are read |
| P1 | Audit redaction | `audit` event sanitizer | Forbidden fields are stripped or rejected; stored logs contain only allowlisted metadata |
| P1 | Auth guard | `auth` session guard | Missing, expired, revoked, forged and production-local sessions fail closed |

## Execution Principle

Every runtime test should follow this shape:

1. load a synthetic fixture or scenario;
2. call a pure policy or boundary function;
3. assert the decision enum;
4. assert reason codes;
5. assert allowed capabilities;
6. assert blocked capabilities;
7. assert disclaimer or safety class when relevant;
8. assert audit metadata is minimized;
9. assert no provider, database or network call is required for the test.

## Done Criteria For Runtime Conversion

A matrix item is considered converted only when:

1. at least one executable test imports the real TypeScript module;
2. the test covers positive and negative cases;
3. the test is linked back to a trace ID, scenario ID or acceptance item;
4. sensitive fixtures are synthetic;
5. static checks and runtime tests pass together;
6. the final report names residual gaps.
