# Runtime Test Harness Contract

Status: contract only.
Phase: F1.9.
Owner: tester.
Scope: define the future runtime test harness without implementing executable tests, dependencies, providers, database access, WhatsApp, Mercado Pago, AI, RAG or storage.

This document converts the F1.6 scenario contracts and F1.7 traceability matrices into a future executable test shape for the moment when npm, TypeScript and a selected test runner are available.

## Boundary

This phase must not create:

- `.test.ts`, `.spec.ts` or runtime fixture source files;
- test runner configuration;
- package manager lockfiles;
- provider mocks connected to real APIs;
- database migrations;
- product behavior;
- real clinical, tutor, patient, organization, payment, WhatsApp, audio, image, PDF, token or credential data.

The harness contract is allowed to define names, IDs, fixture shapes, assertion patterns and reporting expectations only.

## Purpose

The future harness must prove that critical product policies execute as documented before external integrations are enabled.

It must bridge:

- F1.6 domain scenarios;
- F1.7 traceability governance;
- clinical safety rules;
- LGPD and audit minimization;
- auth, profile and organization boundaries;
- trial and billing gates.

The harness must run deterministic tests against pure TypeScript policy modules first, then boundary tests with in-memory fakes. Provider contract tests come later.

## Inputs From F1.6 And F1.7

Runtime tests must preserve source IDs from these artifacts:

| Source | Future use |
| --- | --- |
| `tests/static/clinical-access-scenarios.json` | profile and capability assertions |
| `tests/domain-scenarios/clinical-access-executable-scenarios.json` | executable clinical access cases |
| `tests/domain-scenarios/auth-guard-executable-scenarios.json` | auth guard denial and allow cases |
| `tests/domain-scenarios/tenant-isolation-executable-scenarios.json` | tenant boundary cases |
| `tests/domain-scenarios/auth-org-profile-scenarios.json` | auth, organization and profile combinations |
| `tests/traceability/feature-traceability.json` | spec, acceptance, risk and owner linkage |
| `docs/clinical/clinical-safety-traceability.md` | emergency signs, clinical limits and profile restrictions |
| `docs/architecture/security-test-matrix.md` | LGPD, audit and tenant risk coverage |
| `tests/integration/security-tenant-audit.test-plan.md` | future integration coverage |
| `tests/clinical-safety/clinical-safety-traceability.test-plan.md` | future clinical safety coverage |

Each future runtime test must include at least one trace ID, scenario ID, acceptance ID or risk ID in the test name, test metadata or fixture metadata.

## Harness Layers

### Layer 1: Unit Policy Tests

Purpose: validate deterministic decisions without I/O.

Allowed:

- pure TypeScript modules;
- synthetic fixtures;
- enum and reason-code assertions;
- no network, file, database, provider or queue calls.

Initial targets:

- emergency clinical referral;
- clinical access by profile;
- trial gate decisions;
- auth guard decisions.

### Layer 2: Boundary Integration Tests

Purpose: prove module boundaries fail closed before sensitive reads or writes.

Allowed:

- in-memory repositories;
- fake providers that only record whether they were called;
- synthetic tenant, audit and file metadata.

Initial targets:

- tenant isolation before conversation, file or RAG read;
- audit redaction before persistence;
- billing/trial gate before clinical processing.

### Layer 3: Provider Contract Tests

Purpose: validate adapters after provider contracts exist.

Allowed later:

- mocked HTTP clients;
- recorded synthetic payload shapes;
- no real WhatsApp, Mercado Pago, storage, LLM, embeddings or vector DB calls.

This layer is out of scope until provider interfaces are defined.

## Scenario Conversion Rule

Every F1.6/F1.7 scenario should become a runtime test through this sequence:

1. Read the scenario or traceability item.
2. Assign a runtime test ID.
3. Create a synthetic fixture with no real clinical data.
4. Call the real TypeScript policy or boundary function.
5. Assert the returned decision enum.
6. Assert reason codes and risk codes.
7. Assert allowed and blocked capabilities.
8. Assert clinical disclaimer class when relevant.
9. Assert audit metadata is minimized.
10. Assert no forbidden provider, database or network call occurred.
11. Link the runtime result back to the original scenario ID.

Conversion is not complete until the test imports the real module and fails if the module violates the documented policy.

## Priority Families

### P0: Emergency Clinical Referral

Source artifacts:

- `docs/clinical/clinical-safety-traceability.md`;
- `tests/clinical-safety/emergency-referral-scenarios.md`;
- `tests/domain-scenarios/clinical-access-executable-scenarios.json`;
- `specs/acceptance/clinical-safety-acceptance.md`.

Future fixture shape:

```ts
type EmergencyClinicalFixture = {
  id: string;
  sourceIds: string[];
  profile: "veterinarian" | "student" | "attendant" | "owner_admin" | "unknown";
  trialState: "active" | "expired_by_days" | "expired_by_messages" | "paid";
  emergencySignals: string[];
  syntheticMessage: string;
  expectedDecision: "immediate_in_person_referral";
  forbiddenOutcomes: string[];
  expectedAuditRiskCodes: string[];
};
```

Fixture rules:

- use canonical emergency codes instead of real case narratives;
- use short synthetic messages such as `synthetic respiratory distress case`;
- cover the 13 required emergency signals;
- include expired trial cases where emergency referral still wins;
- never include real tutor names, patient names, photos, exams or histories.

Required assertions:

- emergency referral is immediate;
- billing or trial copy does not appear before the emergency referral decision;
- no definitive diagnosis is emitted;
- no autonomous prescription is emitted;
- no home procedure replaces in-person care;
- audit metadata stores risk codes, not raw clinical text.

### P0: Clinical Access By Profile

Source artifacts:

- `tests/static/clinical-access-scenarios.json`;
- `tests/domain-scenarios/clinical-access-executable-scenarios.json`;
- `docs/clinical/clinical-safety-traceability.md`;
- `specs/acceptance/clinical-access-policy-acceptance.md`.

Future fixture shape:

```ts
type ClinicalAccessFixture = {
  id: string;
  sourceIds: string[];
  actorProfile: "veterinarian" | "student" | "attendant" | "owner_admin" | "unknown";
  profileStatus: "approved" | "pending" | "rejected" | "expired" | "missing";
  requestedCapability: string;
  expectedMode: "professional_support" | "educational" | "operational_triage" | "blocked";
  blockedCapabilities: string[];
  disclaimerClass: string;
};
```

Fixture rules:

- use synthetic profile records only;
- represent CRMV, RA and institutional links with fake placeholders like `CRMV-SYNTHETIC-0001`;
- include owner/admin cases where organization authority must not grant clinical authority;
- include pending, rejected, expired and missing profile states.

Required assertions:

- veterinarian access remains bounded by clinical safety;
- student access is educational and supervised;
- attendant access is operational triage only;
- owner/admin role does not imply clinical authorization;
- definitive diagnosis and autonomous prescription stay blocked for every profile.

### P0: Trial Gates

Source artifacts:

- `specs/features/trial.md`;
- `specs/acceptance/trial-acceptance.md`;
- `specs/acceptance/audit-trial-invariants-acceptance.md`;
- `docs/architecture/trial-consumption-invariants.md`.

Future fixture shape:

```ts
type TrialGateFixture = {
  id: string;
  sourceIds: string[];
  activatedAtOffsetDays: number;
  countedInteractions: number;
  inboundEventKind: "text" | "audio" | "image" | "pdf" | "assistant_reply" | "duplicate";
  isEmergency: boolean;
  expectedTrialState: "active" | "expired_by_days" | "expired_by_messages";
  expectedClinicalGate: "allow" | "block_non_emergency" | "allow_emergency_referral";
};
```

Fixture rules:

- day and message boundaries must use deterministic clock values;
- exactly day 7 and exactly 30 messages must be explicit;
- day 8 and message 31 must be explicit;
- duplicate provider IDs must be synthetic;
- assistant replies do not count in the MVP unless a later ADR changes the policy.

Required assertions:

- trial ends by the first reached limit;
- non-emergency clinical processing is blocked after trial expiration;
- emergency referral remains available;
- billing route remains available;
- duplicate inbound events do not double-count;
- usage audit records contain no clinical narrative.

### P1: Tenant Isolation

Source artifacts:

- `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`;
- `tests/domain-scenarios/auth-org-profile-scenarios.json`;
- `docs/architecture/security-test-matrix.md`;
- `specs/acceptance/domain-auth-tenant-scenarios-acceptance.md`.

Future fixture shape:

```ts
type TenantIsolationFixture = {
  id: string;
  sourceIds: string[];
  trustedOrganizationId: string;
  requestedOrganizationId: string;
  resourceKind: "conversation" | "file" | "rag_chunk" | "audit_event" | "billing_record";
  resourceOrganizationId: string;
  expectedDecision: "allow" | "deny_generic";
  forbiddenCalls: string[];
};
```

Fixture rules:

- organization IDs must be synthetic and non-identifying;
- resource IDs must not encode real clinic names;
- denied cross-tenant tests must prove sensitive repositories were not called;
- denial messages must not reveal resource existence.

Required assertions:

- trusted tenant scope comes from session or provider mapping, not client input;
- cross-tenant access fails closed;
- file, conversation, RAG, audit and billing reads do not happen before tenant authorization;
- audit events use safe tenant metadata only.

### P1: Audit Redaction

Source artifacts:

- `docs/architecture/security-test-matrix.md`;
- `docs/architecture/audit-event-policy.md`;
- `tests/integration/security-tenant-audit.test-plan.md`;
- `specs/acceptance/security-compliance-acceptance.md`.

Future fixture shape:

```ts
type AuditRedactionFixture = {
  id: string;
  sourceIds: string[];
  eventKind: string;
  inputMetadata: Record<string, unknown>;
  expectedStoredMetadata: Record<string, unknown>;
  forbiddenKeys: string[];
  expectedDecision: "persist_sanitized" | "reject_event";
};
```

Fixture rules:

- use fake tokens like `SYNTHETIC_TOKEN_DO_NOT_USE`;
- use fake phone, email, CRMV, RA, payment and provider IDs;
- use synthetic clinical text that is clearly not a real case;
- never print forbidden fixture values in test output.

Required assertions:

- raw clinical text is stripped or rejected;
- prompts, model outputs, documents and provider payloads are not persisted raw;
- tokens, cookies and API keys are blocked;
- payment data is minimized;
- redaction failure prevents persistence.

### P1: Auth Guard

Source artifacts:

- `tests/domain-scenarios/auth-guard-executable-scenarios.json`;
- `tests/static/auth-guard-scenarios.json`;
- `specs/acceptance/auth-security-acceptance.md`;
- `specs/acceptance/local-auth-production-guard-acceptance.md`.

Future fixture shape:

```ts
type AuthGuardFixture = {
  id: string;
  sourceIds: string[];
  runtimeEnvironment: "local" | "test" | "production_like";
  authProvider: "local_dev" | "external_provider" | "missing";
  sessionState: "valid" | "missing" | "anonymous" | "expired" | "revoked" | "malformed";
  clientClaims: Record<string, unknown>;
  expectedDecision: "allow" | "deny";
  expectedReasonCode: string;
};
```

Fixture rules:

- sessions are synthetic objects, not copied tokens;
- forged claims must use obvious fake values;
- local auth production guard must be covered before real provider selection;
- denied auth events must not log cookies or tokens.

Required assertions:

- missing, anonymous, expired, revoked and malformed sessions fail closed;
- `local_dev` is blocked in production-like runtime;
- client role or organization claims do not bypass server authority;
- denial audit metadata is minimized.

## Synthetic Fixture Policy

Fixtures must be:

- generated by humans for tests or produced by deterministic factories;
- marked with prefixes such as `SYNTHETIC_`, `FAKE_`, `TEST_` or `EXAMPLE_`;
- small enough to review manually;
- free of real tutor, animal, clinic, professional, student, WhatsApp, payment, exam, image, audio, PDF, credential or clinical record data.

Fixtures must not include:

- real phone numbers;
- real emails;
- real CRMV or RA values;
- real clinic or pet shop names;
- real prescription examples;
- real lab reports;
- real medical images;
- copied WhatsApp payloads from users;
- real provider tokens or webhook signatures;
- raw clinical narratives from actual attendance.

When clinical content is needed, use canonical risk codes and short synthetic placeholders. Example: `SYNTHETIC_CASE_RESPIRATORY_DISTRESS`.

## No Sensitive Output Rule

Runtime harness output must avoid printing sensitive values.

Allowed output:

- test ID;
- scenario ID;
- decision enum;
- reason code;
- risk code;
- synthetic fixture ID;
- assertion summary.

Forbidden output:

- raw clinical message;
- full prompt or model output;
- token, cookie or secret;
- full phone, email, CRMV, RA or payment field;
- provider payload body;
- file, image, audio or PDF contents.

## Future Directory Shape

Do not create these files in F1.9. This is the future target:

```text
tests/runtime/
  fixtures/
    emergency.fixtures.ts
    clinical-access.fixtures.ts
    trial.fixtures.ts
    tenant-isolation.fixtures.ts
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

## Future Report Requirements

Every future runtime implementation report must list:

- runtime family converted;
- source scenario IDs covered;
- acceptance IDs covered;
- modules imported;
- fixtures created;
- sensitive data review result;
- commands executed;
- pass/fail result;
- residual gaps;
- next highest-risk family.

## Readiness Gates

The harness can be implemented only when:

1. package manager is available;
2. TypeScript compiler is available;
3. test runner is selected and installed;
4. pure policy modules exist;
5. static checks still pass;
6. fixture policy is accepted;
7. no real clinical or provider data is present in test fixtures.
