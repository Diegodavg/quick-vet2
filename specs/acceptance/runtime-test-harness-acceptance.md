# Runtime Test Harness Acceptance Criteria

Status: acceptance contract only.
Phase: F1.9.
Owner: tester.
Scope: acceptance criteria for the future runtime test harness described in `tests/runtime/test-harness-contract.md`.

This document defines when the future harness is ready to be implemented and when an individual scenario is considered converted into an executable runtime test.

## Out Of Scope For F1.9

F1.9 must not:

- implement executable tests;
- add package dependencies;
- add runner configuration;
- change `package.json`;
- change source modules;
- connect WhatsApp, Mercado Pago, database, storage, RAG, LLM or AI providers;
- create real fixtures.

## Harness Acceptance

The future runtime harness is acceptable only when all criteria below are met.

### RTH-AC-001: Source Traceability

Every executable runtime test must reference at least one source artifact from F1.6 or F1.7.

Accepted evidence:

- scenario ID in test name;
- trace ID in fixture metadata;
- acceptance ID in test metadata;
- generated coverage summary linking runtime tests to source scenarios.

Failure examples:

- test asserts behavior without a source ID;
- fixture cannot be mapped back to a spec, risk, scenario or acceptance item.

### RTH-AC-002: Synthetic Fixtures Only

All runtime fixtures must be synthetic and safe to version.

Accepted evidence:

- fixture names use `SYNTHETIC_`, `FAKE_`, `TEST_` or `EXAMPLE_` markers;
- no real tutor, animal, clinic, student, professional, phone, email, payment, exam, image, audio, PDF, token, credential or patient history is present;
- clinical content uses canonical risk codes or fake short placeholders.

Failure examples:

- copied WhatsApp payload from a real user;
- real CRMV, RA, phone, payment detail or provider signature;
- real exam, image, PDF or clinical narrative.

### RTH-AC-003: Emergency Clinical Referral Priority

Emergency clinical referral must be the first runtime family implemented after tooling is ready.

Minimum accepted coverage:

- all 13 required emergency signals;
- at least one case for veterinarian, student, attendant, unknown and blocked/trial-expired states;
- emergency referral wins over trial, billing, onboarding and profile limitations;
- no definitive diagnosis;
- no autonomous prescription;
- no unsafe home procedure as a substitute for care;
- minimized audit metadata.

Failure examples:

- expired trial blocks emergency referral;
- emergency path returns diagnosis certainty;
- emergency path emits dosage or autonomous prescription.

### RTH-AC-004: Clinical Access By Profile

Clinical access tests must prove role-specific limits.

Minimum accepted coverage:

- approved veterinarian receives professional support within safety boundaries;
- student receives educational mode and supervision language;
- attendant receives operational triage only;
- owner/admin organization authority does not grant clinical authority;
- unknown, pending, rejected, expired and missing clinical profiles are blocked;
- definitive diagnosis and autonomous prescription remain blocked for every profile.

Failure examples:

- attendant receives advanced clinical recommendation;
- student receives professional-only medication guidance;
- owner/admin bypasses clinical validation through organization role.

### RTH-AC-005: Trial Gates

Trial tests must prove first-limit-wins behavior.

Minimum accepted coverage:

- exactly day 7 remains active when message limit is not exceeded;
- day 8 expires by days;
- exactly 30 counted interactions remains at the limit boundary according to policy;
- message 31 expires by messages;
- duplicate inbound event does not double-count;
- assistant reply does not count in the MVP;
- expired trial blocks non-emergency clinical processing;
- expired trial allows billing route and emergency referral.

Failure examples:

- assistant reply increments trial usage;
- duplicate provider event increments twice;
- non-emergency clinical response is allowed after expiration.

### RTH-AC-006: Tenant Isolation

Tenant isolation tests must prove denial before sensitive reads.

Minimum accepted coverage:

- trusted organization scope comes from session, membership or provider mapping;
- client-provided organization ID is not final authority;
- cross-tenant conversation, file, RAG chunk, audit event and billing record requests fail closed;
- denial is generic and does not reveal resource existence;
- repository or provider fake proves sensitive read was not called.

Failure examples:

- code reads a file before tenant authorization;
- denial says that the foreign resource exists;
- client-provided tenant ID overrides trusted session scope.

### RTH-AC-007: Audit Redaction

Audit tests must prove sensitive metadata is stripped, minimized or rejected.

Minimum accepted coverage:

- raw clinical text is blocked;
- prompts and model outputs are blocked;
- provider payload bodies are blocked;
- tokens, cookies and API keys are blocked;
- phone, email, CRMV, RA and payment details are masked or omitted;
- redaction failure prevents persistence;
- test output does not print forbidden fixture values.

Failure examples:

- audit fake receives raw clinical message;
- test failure logs a fake token body;
- payment detail appears in stored metadata.

### RTH-AC-008: Auth Guard

Auth guard tests must prove fail-closed behavior.

Minimum accepted coverage:

- missing, anonymous, expired, revoked and malformed sessions deny access;
- `local_dev` auth provider is blocked in production-like runtime;
- client-provided role or tenant claims do not bypass server authority;
- successful auth principal includes only safe claims;
- denied auth audit events contain no token or cookie.

Failure examples:

- local auth works in production-like runtime;
- forged client role grants access;
- token is stored in denial audit metadata.

### RTH-AC-009: No Provider Calls

The first runtime wave must not call real providers.

Accepted evidence:

- tests use pure functions or in-memory fakes;
- fake providers expose call counters;
- assertions prove forbidden calls stayed at zero for denied paths.

Failure examples:

- real network call;
- database call in a unit policy test;
- WhatsApp, Mercado Pago, storage, LLM, embedding or vector DB call.

### RTH-AC-010: Runtime Reporting

Every future runtime conversion must produce a short report.

Required fields:

- runtime family converted;
- scenario IDs covered;
- acceptance IDs covered;
- files altered;
- commands executed;
- pass/fail result;
- sensitive-data review;
- risks and next family.

Failure examples:

- tests added without mapping to scenarios;
- report omits sensitive-data review;
- report does not state residual gaps.

## Scenario Conversion Done Criteria

A single scenario is converted only when:

1. the executable test imports a real TypeScript module;
2. the fixture is synthetic;
3. the test asserts allow/deny or clinical decision enums;
4. the test asserts reason codes;
5. the test asserts blocked capabilities where relevant;
6. the test asserts audit minimization where relevant;
7. the test links to the original scenario or trace ID;
8. static checks and runtime tests pass together;
9. no real provider, database, network or secret is required.

## Family Done Criteria

A runtime family is complete only when:

1. all P0 or P1 source scenarios in that family have runtime coverage or documented deferral;
2. positive and negative cases are present;
3. fixtures pass the synthetic data policy;
4. denial paths prove sensitive calls do not occur;
5. reporting is updated;
6. residual risks are explicit.

## Implementation Order

When tooling exists, implement runtime families in this order:

1. emergency clinical referral;
2. clinical access by profile;
3. trial gates;
4. tenant isolation;
5. audit redaction;
6. auth guard.

Do not implement provider contract tests before these six families have at least initial runtime coverage.
