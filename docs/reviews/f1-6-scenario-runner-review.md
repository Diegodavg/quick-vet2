# F1.6 Scenario Runner Review

## Scope

This review covers the no-dependency domain scenario runner planned for F1.6.
It is a QA/docs review only. It does not implement the runner, wire package
scripts, import TypeScript modules, connect providers, or modify product code.

Owned files for this thread:

- `docs/reviews/f1-6-scenario-runner-review.md`
- `tests/static/checks-manifest.json`
- `docs/operations/test-readiness-scorecard.md`

## Current state observed

- `tests/static/checks-manifest.json` exists and now records F1.6 readiness.
- `tests/domain-scenarios/auth-org-profile-scenarios.json` exists and contains
  executable-design scenarios for auth, organizations, tenant isolation,
  profile validation, persistence readiness, clinical boundaries and LGPD.
- `docs/operations/execution-log.md` records F1.6-B as responsible for
  `scripts/run-domain-scenarios.mjs` and `scripts/check-domain-scenarios.mjs`.
- In this checkout, those two runner scripts are not present yet.
- `scripts/check-static-suite.mjs` runs the currently wired static checks, but
  it cannot include the domain scenario runner until the runner exists.

## What the no-dependency runner should prove

The runner should prove that scenario files are structurally valid and useful as
handoff artifacts for future real tests. At minimum it should verify:

- every scenario has stable `id`, `area`, `title`, `given`, `when`, `then`,
  `expectedDecision` or equivalent expected outcome, and `riskTags`;
- scenario ids are unique across every domain scenario file;
- required areas are represented: auth, organizations, tenant isolation,
  profile validation, trial/billing gates, clinical access and provider
  boundaries;
- required safety expectations are explicit: fail-closed auth, no cross-tenant
  access, no owner/admin clinical authority by role alone, no autonomous
  prescription, no definitive diagnosis, emergency referral and minimized logs;
- scenario files do not include obvious secrets, raw clinical documents,
  patient files, images, audio transcripts, payment data or provider tokens.

## What it must not claim

The runner must not claim that it has tested the real application behavior.
JSON scenario validation is not a substitute for:

- TypeScript compilation;
- unit tests against pure policies;
- integration tests against repositories, database constraints, queues,
  storage, webhooks or provider adapters;
- browser rendering and accessibility checks;
- clinical quality evaluation;
- security testing with real auth, session, billing and storage boundaries.

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| False confidence from marker checks | The project may look tested while no real code path ran | Label the runner as static scenario validation only and keep real-test scorecard status separate |
| Scenario drift from implementation | Future code can diverge from JSON cases | Convert high-risk cases into unit tests as soon as TypeScript tooling is available |
| Missing negative cases | Important failures may not be represented | Require deny, expired, revoked, cross-tenant, billing blocked, emergency and role/profile mismatch scenarios |
| Clinical safety gaps | Medication, diagnosis or emergency rules may be under-specified | Keep clinical safety acceptance files as mandatory inputs to future tests |
| Sensitive data in examples | Test fixtures could accidentally include real clinical or identity data | Runner should scan for token-like values and disallow raw clinical payloads |
| Provider coupling | Scenario runner could accidentally import app modules or SDKs | Keep the runner JSON-only and Node standard-library only |

## Recommended exit criteria for F1.6

- `scripts/check-domain-scenarios.mjs` exists.
- `scripts/run-domain-scenarios.mjs` exists.
- Domain scenario files cover auth/org/profile, clinical access, tenant
  isolation, emergency referral, trial/billing gates and provider boundaries.
- The runner fails on duplicate ids, missing required fields, empty expectations
  and obvious secret markers.
- The manifest records which checks are wired into the aggregate static suite
  and which remain manual or pending.
- The scorecard clearly separates static readiness from real executable test
  readiness.

## Follow-up for real tests

Once Node/npm/TypeScript tooling is available, promote the highest-risk
scenarios into real tests in this order:

1. `local-auth-guard` fail-closed behavior.
2. `local-auth-adapter` session resolution and no production fallback.
3. organization membership and tenant isolation policy.
4. profile validation and clinical authority boundaries.
5. clinical access policy for emergency, medication and diagnosis limits.
6. trial consumption and billing gate invariants.
