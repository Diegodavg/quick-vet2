# Test Readiness Scorecard

## Purpose

This scorecard tracks how close Quick Vet 2 is to real executable tests. It
separates static/no-dependency checks from provider-free unit tests, future
integration tests, future e2e tests and future clinical/security validation.

## Snapshot

Date: 2026-05-20

Overall readiness: Foundation strong. The executable provider-free unit test
harness now covers `quality`, `trial/billing`, `clinical-access`, `audit`, AI
Coordinator, triage/compliance agent skeletons and WhatsApp provider-free
contracts.

Current blockers:

- No real database, Prisma runtime, auth provider, WhatsApp, Mercado Pago,
  storage, queue, LLM, embeddings, vector DB or observability provider is
  connected.
- Integration, e2e, browser, clinical-eval and provider tests remain future
  gates.
- Legal/clinical approval and production credential decisions are still
  required before any live clinical AI, WhatsApp or billing integration.

Current executable evidence:

- `npm run test:unit` passed with 45 tests and 45 passes;
- `npm run check:post-phase-1` passed with 213 assertions and no warnings or
  blockers;
- `npm run typecheck`, `npm run lint`, `npm run check` and `npm run build`
  passed.

## Scorecard

| Area | Current evidence | Readiness | Next step |
| --- | --- | --- | --- |
| Static foundation checks | Static scripts and manifest coverage exist | High | Keep as governance suite |
| Source contract checks | Source markers and module contracts exist | Medium-high | Keep separate from runtime evidence |
| Quality provider-free unit target | `src/modules/quality/**` has pure deterministic tests | High for first unit slice | Expand coverage inside quality |
| Unit-test harness | `tsconfig.unit.json`, `scripts/run-unit-tests.mjs` and `test:unit` auto-discover unit tests | High for provider-free units | Reuse for next pure modules |
| Trial/billing unit readiness | Core trial and billing policies have provider-free unit tests | Medium-high | Add more payment state-transition cases |
| AI coordinator unit readiness | Coordinator policy covers emergency routing, context gaps, prescription blocking, disclaimers and safe audit metadata | Medium-high | Add RAG/FarmacoVet routing once provider-free contracts are broader |
| Triage/compliance unit readiness | Agent skeletons cover emergency referral, urgent context collection, profile limits, raw-log blocking and no provider calls | Medium-high | Add more critical signal fixtures |
| WhatsApp contract unit readiness | Normalizer/security/provider profiles cover official text, PDF, status, missing IDs, challenge and signature header presence | Medium-high | Add Evolution Cloud middleware fixtures without Baileys production use |
| Clinical safety unit readiness | Quality, clinical-access, coordinator, triage and compliance policies cover emergency, profile, diagnosis, prescription and role boundaries | Medium-high | Add clinical-safety fixture suite |
| LGPD/log hygiene unit readiness | Quality, billing and audit metadata redaction helpers are covered | Medium-high | Add file/admin audit cases |
| Tenant isolation unit readiness | Quality and audit tests cover cross-tenant blockers | Medium-high | Add tenant policy unit tests |
| Provider readiness unit readiness | Quality gate blocks unapproved providers and live calls in quality module | High | Keep providers behind contracts |
| Prisma/integration readiness | Schema and plans exist, no runtime database harness | Low | Defer until provider-free unit suite is broader |
| UI/e2e readiness | Static UI and e2e plans exist | Low for executable browser flows | Defer until routing workflows are implementation scope |
| Clinical safety eval readiness | Phase 8 eval plans exist | Medium for design | Convert emergency rules into deterministic tests |
| Security/LGPD integration readiness | Checklists and plans exist | Medium for design, low for executable integration | Add fake-boundary tests before real providers |

## Readiness Gates

### Gate 1 - Static Confidence

Status: ready as governance, not enough alone as runtime evidence.

Required to preserve:

- static suite remains green when executable tests are added;
- static checks continue to identify missing artifacts and provider-free
  boundary drift;
- no static check claims to replace unit, integration, e2e or clinical eval
  evidence.

### Gate 2 - Provider-Free Unit Harness

Status: implemented and expanded.

Evidence:

- dedicated unit compile config;
- Node built-in test runner;
- no new dependencies;
- generated output isolated under ignored `tmp/`;
- provider-free checker integrated into the static suite;
- automatic discovery of compiled `tests/unit/**/*.test.ts` files.

### Gate 3 - Quality Gate Unit Tests

Status: started and expanded.

Covered now:

- `PROVIDER_FREE_QUALITY_BOUNDARY`;
- `evaluateQualityReleaseReadiness`;
- production blockers for unapproved providers;
- production blockers for live provider runtime calls in quality;
- critical clinical safety blocker;
- audit-safe metadata filtering.

Required next:

- broader clinical safety cases;
- red-team fail-closed cases;
- LGPD/log hygiene cases;
- tenant isolation cases;
- rollback and incident readiness cases;
- helpers such as `mergeQualityAuditSafeMetadata`,
  `buildQualityGateId` and `isExternalDependencyApprovedForProduction`.

### Gate 3B - Trial, Billing, Clinical Access And Audit Unit Tests

Status: started and passing.

Covered now:

- trial expiration by days or messages;
- assistant responses do not count by default;
- expired trial blocks clinical processing while preserving history and billing
  access;
- active subscription overrides expired trial;
- duplicate billing provider events do not mutate state;
- clinical emergency referral overrides role and billing gates;
- autonomous prescription and definitive diagnosis remain blocked;
- student and attendant access is downgraded to safe capabilities;
- audit metadata redaction, correlation requirement, cross-tenant denial and
  append-only policy.

Required next:

- more billing state transitions;
- file/admin audit cases;
- tenant policy unit tests.

### Gate 3C - AI Coordinator, Triage, Compliance And WhatsApp Unit Tests

Status: started and passing.

Covered now:

- AI Coordinator emergency routing, needs-more-info state, autonomous
  prescription blocking, diagnosis-support planning, student disclaimer and
  audit-safe metadata;
- triage emergency referral without delay, urgent context collection,
  informational mode and provider-free safe logs;
- compliance blocks autonomous prescription, definitive diagnosis and raw
  content logging, and downgrades attendant advanced requests;
- WhatsApp official text/PDF/status normalization, missing ID failure, GET
  challenge shape, signature-header presence check and provider profile
  production boundaries.

Required next:

- RAG/FarmacoVet source and medication safety unit tests;
- Evolution Cloud API middleware fixtures without Baileys production use;
- deterministic clinical-safety fixture suite for all immediate-referral
  signals.

### Gate 4 - Broader Unit Tests

Status: started.

Required after quality gate:

- auth guard fail-closed behavior;
- clinical access by profile;
- trial/billing access decisions;
- audit redaction policies;
- tenant boundary pure decisions;
- RAG/FarmacoVet and source policy wrappers before any real LLM.

### Gate 5 - Integration Readiness

Status: not ready.

Required later:

- decide local database strategy;
- validate Prisma with a real local database or approved test database;
- use in-memory fakes before real providers;
- prove tenant denial before repository/provider calls;
- keep WhatsApp, Mercado Pago, storage, auth, AI, vector DB and observability
  behind adapters.

### Gate 6 - E2E Readiness

Status: not ready.

Required later:

- render main routes in a browser;
- verify dashboard, onboarding, billing, WhatsApp setup and admin screens;
- add blocked-trial and emergency-referral flows only after real routing exists.

### Gate 7 - Clinical Safety Readiness

Status: design ready, executable safety evals pending.

Required later:

- convert emergency triggers into deterministic tests;
- assert no definitive diagnosis;
- assert no autonomous prescription;
- assert different limits for veterinarian, student and attendant;
- assert expired trial still allows emergency referral messaging and billing
  access, but not routine clinical processing;
- route future clinical-answer tests through AI Coordinator and Compliance/Safety
  contracts before any model/provider call.

## Recommendation

Use the expanded provider-free unit harness as the next work lane. Continue
through RAG/FarmacoVet, source policy and deterministic clinical-safety fixtures
before opening any live provider, database, WhatsApp, Mercado Pago or LLM
integration.
