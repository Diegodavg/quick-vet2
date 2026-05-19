# F1.7 Traceability Review

## Scope

Role: reviewer/tester integrator.

This review covers the current static check structure and proposes how a future
traceability layer should fit into the suite. It does not implement product
features, change application code, alter check scripts, connect providers, or
claim runtime test coverage.

Owned files for this task:

- `docs/reviews/f1-7-traceability-review.md`
- `tests/static/checks-manifest.json`

## Current check structure observed

The aggregate static suite currently runs these checks in order:

1. foundation structure and obvious secret markers;
2. source/domain contract markers;
3. preliminary Prisma schema shape;
4. static UI shell markers;
5. local auth guard markers;
6. clinical access policy markers and static scenarios;
7. no-dependency domain scenario contracts.

The suite is intentionally conservative. It validates structure, contract
markers, scenario shape, and provider boundaries before the project has package
tooling, TypeScript test execution, real providers, database runtime, browser
QA, or clinical evaluation harnesses.

## Manifest findings

No blocking issue was found in the current check topology.

The manifest needed a state correction because the domain scenario runner is now
present and already wired into `scripts/check-static-suite.mjs`. The previous
manifest still described `STATIC-DOMAIN-SCENARIOS` as pending and described
`STATIC-SUITE` as not including it.

The manifest was also a good place to reserve the next quality gate:
`STATIC-TRACEABILITY`. This entry is intentionally marked as proposed only, not
implemented, because this task explicitly does not change scripts.

## Proposed traceability fit

Traceability should be added as a static check after domain scenarios and before
the final aggregate suite status is reported.

Recommended future order:

1. `STATIC-FOUNDATION`
2. `STATIC-CONTRACTS`
3. `STATIC-PRISMA`
4. `STATIC-UI`
5. `STATIC-AUTH-GUARD`
6. `STATIC-CLINICAL-ACCESS`
7. `STATIC-DOMAIN-SCENARIOS`
8. `STATIC-TRACEABILITY`
9. `STATIC-SUITE`

The future traceability check should not execute product behavior. It should
only verify that governance artifacts are connected enough for a builder,
reviewer, tester, security reviewer, and clinical safety reviewer to understand
coverage and risk ownership.

## Recommended traceability contract

A future `STATIC-TRACEABILITY` check should validate these relationships:

| Source artifact | Required linkage |
| --- | --- |
| `specs/features/*.md` | at least one acceptance spec, or an explicit reason why acceptance is deferred |
| `specs/acceptance/*.md` | related feature/module name, acceptance scope, and out-of-scope statement |
| `tests/domain-scenarios/*.json` | stable ids, risk tags, expected outcome, and referenced domain/spec area |
| `tests/clinical-safety/*` | emergency, medication, diagnosis, profile-limit, and disclaimer coverage when relevant |
| `docs/reviews/*.md` | scope, observed evidence, risks, limits, and follow-up validations |
| `docs/architecture/decisions.md` | relevant ADR entry for provider or architecture decisions that affect implementation |
| `docs/operations/task-threads.md` | phase/thread owner for created or changed artifacts |
| `tests/static/checks-manifest.json` | every static check listed with status, script path, purpose, and limitations |

High-risk areas should require stronger linkage:

- clinical safety;
- prescription and medication limits;
- emergency referral;
- auth/session fail-closed behavior;
- organization and tenant isolation;
- trial/billing gate;
- audit log redaction;
- file/document handling;
- external provider boundaries.

## What traceability must not claim

The traceability layer must not claim that the product is tested end to end. It
must not replace:

- TypeScript compilation;
- unit tests for pure policies;
- integration tests for database, queues, storage, webhooks, billing, and auth;
- browser rendering and accessibility checks;
- security testing;
- clinical safety evaluation.

It should also reject or flag examples that embed real clinical data, tokens,
payment identifiers, WhatsApp credentials, patient documents, images, audio
transcripts, or raw tutor/animal identifiers.

## Recommended future validation rules

When implementation is approved, the future traceability checker should:

- parse the checks manifest and fail on missing script/status/purpose fields;
- verify that every wired static check exists in `scripts/`;
- verify that every phase review has a bounded scope and limitations section;
- verify that every high-risk feature has acceptance coverage;
- verify that every domain scenario has risk tags and expected outcomes;
- verify that scenario ids are stable and unique across suites;
- verify that clinical safety scenarios cover emergency referral and no
  autonomous prescription;
- verify that security/LGPD artifacts cover tenant isolation, data minimization,
  audit redaction, retention, and deletion;
- emit a clear list of missing links without running providers or importing app
  modules.

## F1.7 outcome

This task updated the manifest to reflect the current F1.6 runner state and to
reserve a proposed F1.7 traceability gate.

No scripts were changed. No product functionality was implemented.

## Coordinator integration note

After this review, the coordinator integrated the implemented
`scripts/check-traceability.mjs` checker into `scripts/check-static-suite.mjs`.
The manifest now records `STATIC-TRACEABILITY` as wired. This remains a
governance/static validation step, not runtime product test coverage.

## Recommended validations

Run these validations after this review:

1. parse `tests/static/checks-manifest.json` as JSON;
2. run the aggregate static suite with the bundled Node runtime;
3. confirm no files under `scripts/` changed in this task;
4. confirm `STATIC-TRACEABILITY` remains marked as proposed until a dedicated
   implementation task is approved.
