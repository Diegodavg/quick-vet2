# F1.9 First Commit Readiness Review

## Scope

Role: reviewer/integrator.

This review defines how a first-commit readiness check should enter the static
quality system without creating a commit, requiring npm, installing
dependencies, changing scripts, changing `package.json`, connecting providers,
running migrations, or claiming runtime product coverage.

Owned files for this task:

- `docs/reviews/f1-9-first-commit-readiness-review.md`
- `tests/static/checks-manifest.json`

Out of scope:

- creating `scripts/check-first-commit-readiness.mjs`;
- wiring a new check into `scripts/check-static-suite.mjs`;
- changing `package.json`;
- staging files;
- creating a commit;
- running npm, TypeScript, Next.js, Prisma, WhatsApp, Mercado Pago, OpenAI,
  storage, auth, database, Redis or AI providers.

## Current suite observed

The aggregate static suite currently runs these no-dependency checks:

1. `STATIC-FOUNDATION`;
2. `STATIC-CONTRACTS`;
3. `STATIC-PRISMA`;
4. `STATIC-UI`;
5. `STATIC-AUTH-GUARD`;
6. `STATIC-CLINICAL-ACCESS`;
7. `STATIC-DOMAIN-SCENARIOS`;
8. `STATIC-TRACEABILITY`;
9. `STATIC-TOOLING-READINESS` in non-strict mode.

This topology is appropriate for the current repository because it keeps the
suite useful while Git identity, npm and TypeScript CLI remain blocked.

## First-commit readiness purpose

First-commit readiness is a release hygiene gate for the initial repository
snapshot. It should answer one question:

Can the current foundation be safely staged and committed after explicit user
approval?

It is not a product behavior test. It should not imply that auth, WhatsApp,
billing, RAG, AI agents, clinical flows or runtime security controls are ready.

## Recommended manifest position

Add `STATIC-FIRST-COMMIT-READINESS` as a proposed check after
`STATIC-TOOLING-READINESS` and before `STATIC-SUITE`.

Reasoning:

- foundation, contracts, clinical access, scenarios and traceability should be
  validated before release readiness;
- tooling readiness already reports Git identity, npm and TypeScript blockers;
- first-commit readiness can then combine repository hygiene, secret risk,
  LGPD risk, clinical-safety boundaries and staging risk;
- `STATIC-SUITE` should remain the aggregate summary, not a prerequisite of the
  future first-commit check, to avoid recursive execution.

## Recommended failure policy

The future check should support two modes:

| Mode | Exit behavior | Use |
| --- | --- | --- |
| default | exits 0 and reports `OK`, `WARN` or `BLOCKED` | normal static suite visibility while the repo is still being prepared |
| `--strict` | exits non-zero on `BLOCKED` | manual pre-commit or CI gate after environment setup |

For the current project state, missing Git identity is a first-commit blocker,
but it should not break the no-dependency static suite until the user asks for
an actual commit.

## Future check contract

A future no-dependency checker may inspect:

- Git repository exists;
- current branch can be read;
- Git `user.name` and `user.email` are configured;
- `git status --short --untracked-files=all` is readable;
- `.env` is not present or would not be staged;
- `node_modules/`, build outputs and lockfile state are explicit;
- `git diff --check` and future `git diff --cached --check` are clean;
- static suite evidence exists, but without recursively calling the aggregate
  suite from inside the aggregate suite;
- secret marker scan over text files avoids binary blobs and dependency
  folders;
- no real clinical data examples, patient files, audio, images, PDFs or private
  documents are present in the intended commit;
- no files imply real WhatsApp, Mercado Pago, OpenAI, storage, auth or database
  provider connections.

The check must be read-only. It must never run:

- `git add`;
- `git commit`;
- `git reset`;
- dependency installation;
- migrations;
- provider calls;
- destructive cleanup.

## Relationship with tooling readiness

`STATIC-TOOLING-READINESS` is an environment diagnostic. It answers whether the
local machine can run development tools such as npm, TypeScript and package
scripts.

`STATIC-FIRST-COMMIT-READINESS` should be a release snapshot diagnostic. It
answers whether the current repository contents are safe and coherent enough for
the first commit.

The two checks should stay separate because a repo can have:

- tooling blocked, but docs-first static governance still reviewable;
- tooling ready, but commit unsafe due to secrets, real clinical data or
  unrelated files;
- commit ready, but runtime tests still pending.

## Manifest decision

The manifest should be advanced to `phase: F1.9` and include
`STATIC-FIRST-COMMIT-READINESS` as proposed only.

It should not be described as wired into `scripts/check-static-suite.mjs` until a
separate builder task creates a script and a later integrator task approves
non-strict wiring.

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| First-commit readiness creates a commit implicitly | User loses explicit control over version control | Keep the check read-only and document commit as a separate user-approved step |
| Future check calls the aggregate suite recursively | Static suite loops or becomes slow/confusing | Do not call `scripts/check-static-suite.mjs` from a check that is itself wired into the suite |
| Secret scan over-matches placeholders | Noisy false blockers | Classify known placeholders separately from real credential patterns |
| Missing npm blocks docs governance | Current no-dependency safety net becomes unusable | Default mode reports blockers without failing the aggregate suite |
| Untracked repo state is treated as failure too early | First commit preparation cannot be reviewed incrementally | Report full untracked state and fail only in strict/pre-commit mode |
| Runtime readiness is implied by commit readiness | False confidence before product tests exist | Keep limitations explicit in manifest and review |

## Validation recommendations

For this reviewer/integrator task:

1. parse `tests/static/checks-manifest.json` as JSON;
2. run the aggregate static suite with the bundled Codex Node runtime;
3. confirm `scripts/` and `package.json` were not changed by this task;
4. confirm `STATIC-FIRST-COMMIT-READINESS` is proposed, not wired;
5. confirm no commit was created.

For the future builder task:

1. create a read-only `scripts/check-first-commit-readiness.mjs`;
2. run it in default and `--strict` modes;
3. keep it independent from npm and external providers;
4. add fixture expectations under `tests/static/` if needed;
5. return to reviewer/integrator before wiring it into the aggregate suite.

## Outcome

No blocking issue was found in adding first-commit readiness to the governance
map as a proposed check. The correct integration path is:

1. proposed manifest entry in F1.9;
2. separate builder task for the read-only checker;
3. separate reviewer task to approve non-strict aggregate wiring;
4. strict mode only for explicit pre-commit or CI use.

## Coordinator integration note

After the builder thread created `scripts/check-first-commit-readiness.mjs`, the
coordinator wired `STATIC-FIRST-COMMIT-READINESS` into
`scripts/check-static-suite.mjs` in default non-strict mode.

The check remains read-only. It does not run `git add`, `git commit`,
dependency install, provider calls or file mutations. Strict mode remains
manual/pre-commit only:

```text
node scripts/check-first-commit-readiness.mjs --strict
```

Current strict mode is expected to fail until Git `user.name` and `user.email`
are configured.
