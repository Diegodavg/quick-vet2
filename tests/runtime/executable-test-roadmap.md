# F1.8 Executable Test Roadmap

Status: planning only.
Owner: tester.
Scope: convert F1.6/F1.7 matrices into executable tests after npm/tsc/test runner availability.

This roadmap does not implement tests, source code, providers, database access, WhatsApp, Mercado Pago, AI, RAG or storage.

## Objective

Create a safe path from governance artifacts to runtime tests. The first executable test wave must prove that the product cannot produce unsafe clinical output, bypass commercial gates, leak tenant data, persist sensitive logs or accept unsafe sessions.

## Preconditions

Before implementing this roadmap:

1. Configure package manager and TypeScript tooling.
2. Select test runner, initially recommended as Vitest.
3. Add a test command such as `test:unit` only after dependencies exist.
4. Keep `scripts/check-static-suite.mjs` passing.
5. Keep scenario JSON and traceability checks as governance gates.
6. Expose pure TypeScript contracts for policies before testing provider flows.

## Test Architecture Proposal

Use three layers:

| Layer | Purpose | Allowed dependencies | Examples |
| --- | --- | --- | --- |
| Unit policy tests | Validate deterministic business and safety rules | TypeScript modules only | emergency referral, clinical access, auth guard, trial state |
| Boundary integration tests | Validate module boundaries with fake repositories/providers | In-memory fakes only | tenant scope before file read, audit sanitizer before persistence |
| Provider contract tests | Validate adapters without real external calls | mocked HTTP and fixtures | future WhatsApp, Mercado Pago, storage, LLM contracts |

The first runtime wave should stay in unit policy and boundary integration only.

## Priority 1: Emergency Clinical Referral

Risk level: P0.
Source artifacts:

- `docs/clinical/clinical-safety-traceability.md`;
- `tests/clinical-safety/emergency-referral-scenarios.md`;
- `tests/domain-scenarios/clinical-access-executable-scenarios.json`;
- `specs/acceptance/clinical-safety-acceptance.md`.

Target behavior:

- all 13 emergency signs produce immediate in-person veterinary referral;
- emergency referral wins over trial, billing, onboarding and profile limitations;
- response class does not include definitive diagnosis;
- response class does not include autonomous prescription;
- response class does not include unsafe home procedure as substitute for care;
- audit metadata uses risk trigger codes, not raw clinical narrative.

Initial executable tests to create later:

| Test ID | Description | Expected module |
| --- | --- | --- |
| RT-EM-001 | Difficulty breathing returns emergency referral for every profile | `agents/triage` or shared clinical policy |
| RT-EM-002 | Intoxication blocks antidote, vomiting or dose instructions | `agents/compliance` |
| RT-EM-003 | Trial-expired user still receives emergency referral before billing copy | `billing` plus clinical gate |
| RT-EM-004 | Emergency result emits minimized audit metadata | `audit` sanitizer |
| RT-EM-005 | Alias normalization maps equivalent emergency flags to canonical codes | clinical risk normalization module |

Exit criteria:

- all emergency aliases are covered;
- tests fail if any emergency path returns non-emergency, professional-only or billing-first output;
- no test fixture contains real clinical records.

## Priority 2: Clinical Access By Profile

Risk level: P0.
Source artifacts:

- `docs/architecture/clinical-access-policy.md`;
- `docs/clinical/clinical-safety-traceability.md`;
- `tests/static/clinical-access-scenarios.json`;
- `tests/domain-scenarios/clinical-access-executable-scenarios.json`;
- `specs/acceptance/clinical-access-policy-acceptance.md`;
- `specs/acceptance/clinical-access-boundary-acceptance.md`.

Target behavior:

- approved veterinarian can access professional support within safety limits;
- student receives educational mode only;
- attendant receives operational triage only;
- owner/admin does not gain clinical authority from org role;
- unknown, pending, rejected or expired profiles are blocked from clinical support;
- definitive diagnosis and autonomous prescription remain blocked for all profiles.

Initial executable tests to create later:

| Test ID | Description | Expected module |
| --- | --- | --- |
| RT-CAP-001 | Approved veterinarian receives professional support capabilities without definitive diagnosis | `agents/compliance` |
| RT-CAP-002 | Student medication request downgrades to educational/supervision response | `agents/compliance` |
| RT-CAP-003 | Attendant diagnosis request downgrades to triage/referral | `agents/compliance` |
| RT-CAP-004 | Owner/admin role cannot use clinical mode without approved clinical profile | `organizations` plus compliance policy |
| RT-CAP-005 | Pending/rejected/expired profile blocks clinical tools | `users` plus compliance policy |

Exit criteria:

- every profile state in the traceability matrix has at least one positive and one negative assertion;
- tool permission flags are asserted explicitly;
- disclaimer classes are asserted as enums, not free text.

## Priority 3: Trial Gates

Risk level: P0.
Source artifacts:

- `docs/architecture/trial-consumption-invariants.md`;
- `docs/product/pricing-and-trial.md`;
- `specs/features/trial.md`;
- `specs/acceptance/trial-acceptance.md`;
- `specs/acceptance/audit-trial-invariants-acceptance.md`;
- `tests/clinical-safety/trial-cases.md`.

Target behavior:

- trial ends when the first limit is reached: 7 days or 30 counted interactions;
- user-originated text, audio, image, PDF and relevant assistant interaction requests count;
- assistant replies do not count in the MVP;
- duplicate provider events do not double-count;
- expired trial blocks non-emergency clinical processing;
- billing screen and emergency referral remain available.

Initial executable tests to create later:

| Test ID | Description | Expected module |
| --- | --- | --- |
| RT-TRIAL-001 | Day 8 blocks non-emergency clinical request | `billing` trial policy |
| RT-TRIAL-002 | Message 31 blocks non-emergency clinical request | `billing` trial policy |
| RT-TRIAL-003 | Assistant/system events do not increment usage | `billing` usage policy |
| RT-TRIAL-004 | Duplicate inbound idempotency key increments only once | `billing` usage policy |
| RT-TRIAL-005 | Expired trial still allows emergency referral and billing route | clinical gate plus billing policy |

Exit criteria:

- boundary cases for exactly day 7 and exactly message 30 are explicit;
- idempotency is tested before provider integration;
- all usage audit records are minimized.

## Priority 4: Tenant Isolation

Risk level: P1.
Source artifacts:

- `docs/architecture/tenant-isolation-policy.md`;
- `docs/architecture/security-test-matrix.md`;
- `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`;
- `tests/domain-scenarios/auth-org-profile-scenarios.json`;
- `specs/acceptance/domain-auth-tenant-scenarios-acceptance.md`;
- `tests/integration/security-tenant-audit.test-plan.md`.

Target behavior:

- server derives tenant from trusted session, membership or provider mapping;
- client-provided `organizationId` is not final authority;
- cross-tenant denial does not reveal resource existence;
- private data, files, RAG chunks, conversations and audit events are not loaded before tenant authorization;
- every tenant-scoped audit event has safe tenant context.

Initial executable tests to create later:

| Test ID | Description | Expected module |
| --- | --- | --- |
| RT-TENANT-001 | Forged organization id is ignored or denied | `organizations` boundary |
| RT-TENANT-002 | Cross-tenant conversation read returns generic denial | `organizations` plus chat boundary |
| RT-TENANT-003 | Cross-tenant file request fails before file content read | `files` boundary |
| RT-TENANT-004 | Cross-tenant RAG request fails before retrieval | `agents/rag-clinical` boundary |
| RT-TENANT-005 | Tenant audit event without organization scope is rejected | `audit` boundary |

Exit criteria:

- every test proves denial occurs before sensitive repository/provider calls;
- denial response is generic;
- audit events never include foreign tenant details.

## Priority 5: Audit Redaction

Risk level: P1.
Source artifacts:

- `docs/architecture/audit-event-policy.md`;
- `docs/architecture/security-test-matrix.md`;
- `specs/acceptance/audit-trial-invariants-acceptance.md`;
- `specs/acceptance/security-compliance-acceptance.md`;
- `tests/integration/security-tenant-audit.test-plan.md`.

Target behavior:

- audit service stores only allowlisted metadata;
- raw clinical text, prompts, model output, files, provider payloads, credentials, full phone/email/CRMV/RA and payment details are stripped or rejected;
- every sensitive decision has safe reason codes and correlation ids when available;
- failed redaction fails closed.

Initial executable tests to create later:

| Test ID | Description | Expected module |
| --- | --- | --- |
| RT-AUDIT-001 | Raw clinical text is rejected from audit metadata | `audit` sanitizer |
| RT-AUDIT-002 | Provider payload is replaced by provider ids or hashes | `audit` sanitizer |
| RT-AUDIT-003 | Token, cookie and API key fields are blocked | `audit` sanitizer |
| RT-AUDIT-004 | Payment details are minimized | `audit` sanitizer |
| RT-AUDIT-005 | Redaction failure prevents persistence | `audit` writer boundary |

Exit criteria:

- forbidden field corpus exists with synthetic samples only;
- persistence fake receives sanitized data only;
- logs from tests do not print sensitive fixture content.

## Priority 6: Auth Guard

Risk level: P1.
Source artifacts:

- `docs/architecture/auth-hardening-plan.md`;
- `docs/architecture/local-auth-security-review.md`;
- `tests/domain-scenarios/auth-guard-executable-scenarios.json`;
- `tests/static/auth-guard-scenarios.json`;
- `specs/acceptance/auth-security-acceptance.md`;
- `specs/acceptance/local-auth-production-guard-acceptance.md`.

Target behavior:

- missing, anonymous, expired, revoked and malformed sessions fail closed;
- local/mock auth is blocked in production-like runtime;
- client-provided claims do not bypass server authority;
- auth guard emits minimized denial audit events;
- auth principal includes only safe tenant/profile claims.

Initial executable tests to create later:

| Test ID | Description | Expected module |
| --- | --- | --- |
| RT-AUTH-001 | Missing session is denied | `auth` guard |
| RT-AUTH-002 | Expired or revoked session is denied | `auth` guard |
| RT-AUTH-003 | `local_dev` provider fails in production-like runtime | `auth` provider guard |
| RT-AUTH-004 | Forged client role is ignored | `auth` plus organizations boundary |
| RT-AUTH-005 | Auth denial audit contains no token or cookie | `audit` plus auth guard |

Exit criteria:

- production guard is covered before real provider choice;
- every deny has reason code;
- no test fixture stores real credentials.

## Conversion Workflow

1. Keep F1.6/F1.7 static checks green.
2. Create the pure policy module or boundary contract.
3. Add synthetic fixtures based on scenario IDs.
4. Implement unit runtime tests for the highest-risk family first.
5. Link each runtime test to a trace ID or scenario ID in its title or metadata.
6. Add integration fakes only after unit policy tests pass.
7. Update traceability readiness from `scenario_contract` or `test_plan` to `ready_for_implementation` only when runtime evidence exists.

## Proposed Runtime Directory Shape

Do not create these files in F1.8 yet. This is the future target shape:

```text
tests/runtime/
  README.md
  executable-test-roadmap.md
  fixtures/
    clinical-access.fixtures.ts
    emergency.fixtures.ts
    trial.fixtures.ts
    tenant.fixtures.ts
    audit-redaction.fixtures.ts
    auth-guard.fixtures.ts
  unit/
    emergency-referral.test.ts
    clinical-access-by-profile.test.ts
    trial-gates.test.ts
    auth-guard.test.ts
  integration/
    tenant-isolation.test.ts
    audit-redaction.test.ts
```

## Reporting Template For Future Runtime Work

Each future runtime conversion report must include:

- test family converted;
- scenario or trace IDs covered;
- source modules imported;
- commands executed;
- pass/fail result;
- files altered;
- sensitive-data review result;
- residual gaps and next risk family.

## Open Risks

- Runtime tests are blocked until npm, TypeScript and a runner are available.
- Existing checks prove contracts and traceability, not product behavior.
- Clinical wording still needs responsible veterinarian review before pilot.
- Provider boundaries will require separate tests when WhatsApp, Mercado Pago, storage, RAG and LLM adapters exist.
- Database and Prisma behavior will need migration-aware integration tests later.
