# F1.10 Commit Candidate Report Review

## Scope

Role: reviewer/integrator.

This review decides whether a commit-candidate report should be wired into the
static suite or remain a manual pre-commit artifact.

Allowed writes for this task:

- `docs/reviews/f1-10-commit-candidate-review.md`;
- `tests/static/checks-manifest.json`, only if needed.

Out of scope:

- changing scripts;
- changing `package.json`;
- installing dependencies;
- configuring Git identity;
- staging files;
- creating a commit;
- connecting WhatsApp, Mercado Pago, OpenAI, auth, storage, database, Redis,
  Prisma, RAG or AI providers;
- implementing product behavior.

## Current State Observed

The aggregate static suite already includes these no-dependency readiness
checks:

- `STATIC-TOOLING-READINESS` in default non-strict mode;
- `STATIC-FIRST-COMMIT-READINESS` in default non-strict mode.

This is the right level of automation for the current repository. These checks
surface blockers while allowing documentation and governance work to continue.

Current first-commit readiness output shows:

- Git repository root is valid;
- branch is readable;
- Git `user.name` is not configured;
- Git `user.email` is not configured;
- 264 Git paths are pending review before first commit;
- no forbidden local paths were found;
- no high-confidence secret was found;
- 7 sensitive marker references require human review;
- package dependencies exist, but no lockfile exists yet.

## Decision

The commit-candidate report should remain a manual pre-commit artifact for now.

It should not be wired into `scripts/check-static-suite.mjs` during F1.10.

The static suite should continue to run deterministic, read-only checks. A
commit-candidate report is different: it is a release handoff document that
depends on human judgment, explicit commit intent, review of pending files,
interpretation of acceptable warnings and user approval to proceed.

## Recommended Manual Position

The report belongs after these checks:

1. `scripts/check-static-suite.mjs`;
2. `scripts/check-tooling-readiness.mjs --strict`;
3. `scripts/check-first-commit-readiness.mjs --strict`;
4. manual review of pending files;
5. manual review of secret and sensitive-data findings.

It belongs before:

- `git add`;
- `git commit`;
- any push or publication step.

## Why It Should Not Enter the Suite Yet

| Reason | Impact |
| --- | --- |
| It is approval-oriented, not just validation-oriented | The suite should not imply a commit is approved |
| It depends on current Git identity and untracked file intent | The result can change based on user choices outside code |
| It may need to mention accepted warnings | Accepted risk should be explicit, not hidden in an automated pass |
| It must never mutate files while the suite runs | Generated reports inside the suite would create noisy diffs |
| It should not replace strict readiness checks | Strict checks remain the proper pre-commit gate |

## When It Can Become Automated

A future task may create a read-only report generator if all of these are true:

1. Git identity is configured;
2. Node/npm/TypeScript tooling is installed and working;
3. `package-lock.json` exists and is reviewed;
4. strict tooling readiness passes;
5. strict first-commit readiness passes;
6. the generator writes only when explicitly requested;
7. generated output is reviewed before staging;
8. no product API, provider, migration or dependency installation is triggered.

Even then, the generator should be a manual command, not an aggregate-suite
side effect.

## Recommended Manifest Treatment

Register `MANUAL-COMMIT-CANDIDATE-REPORT` in
`tests/static/checks-manifest.json` as a manual governance artifact, not as a
wired static check.

This gives future agents a visible rule:

- use the existing static suite for automated checks;
- use strict readiness commands as pre-commit gates;
- use the commit-candidate report as the final human-readable handoff;
- keep actual commit creation as a separate explicit user-approved action.

## Required Report Contents

A future commit-candidate report should include:

- commit intent and proposed commit message;
- exact branch and Git identity state;
- static-suite result;
- strict tooling result;
- strict first-commit readiness result;
- summary of pending files;
- forbidden path result;
- secret and sensitive-data review result;
- known accepted warnings, if any;
- explicit statement that no real clinical data, patient files, secrets or
  provider credentials are included;
- explicit statement that no product integration was activated by the report;
- remaining blockers;
- final recommendation: do not commit, commit as foundation checkpoint, or
  wait for fixes.

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Report is treated as approval to commit | User loses explicit control | Keep report manual and require separate commit instruction |
| Report generation mutates files during checks | Static suite creates new diffs | Do not wire generation into the aggregate suite |
| Missing Git identity is normalized away | Commit fails or uses wrong identity | Strict first-commit readiness must remain a gate |
| Secret references are waved through automatically | Credential or clinical-data leak | Require human review of warnings before staging |
| Runtime readiness is inferred from commit readiness | False confidence | Keep report scoped to repository checkpoint readiness only |

## Validation Recommendations

For this reviewer/integrator task:

1. parse `tests/static/checks-manifest.json` as JSON;
2. run the aggregate static suite with bundled Node;
3. confirm `scripts/` were not modified;
4. confirm `package.json` was not modified;
5. confirm no commit was created;
6. confirm the manifest marks the commit-candidate report as manual-only.

For a future commit-candidate task:

1. configure Git identity first;
2. install or repair Node/npm tooling;
3. create and review the lockfile;
4. run static and strict readiness checks;
5. inspect all pending files before staging;
6. create the report as a manual artifact;
7. ask for explicit approval before any commit.

## Outcome

No blocking issue was found in documenting a commit-candidate report policy.

The correct F1.10 integration is:

1. document the reviewer decision;
2. add a manual-only manifest entry;
3. do not change scripts;
4. do not change `package.json`;
5. keep the aggregate suite free of report-generation side effects.
