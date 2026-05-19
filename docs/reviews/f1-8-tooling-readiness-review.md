# F1.8 Tooling Readiness Review

## Scope

Role: reviewer/integrator.

This review checks how a tooling readiness gate should fit into the current
static suite without breaking the no-dependency flow. It does not implement
product features, change application code, alter scripts, change `package.json`,
install dependencies, connect providers, run migrations, or claim runtime test
coverage.

Owned files for this task:

- `docs/reviews/f1-8-tooling-readiness-review.md`
- `tests/static/checks-manifest.json`

## Current suite observed

The aggregate static suite currently runs these checks in order:

1. foundation structure and obvious secret markers;
2. source/domain contract markers with strict mode;
3. preliminary Prisma schema shape;
4. static UI shell markers;
5. local auth guard markers;
6. clinical access policy markers;
7. no-dependency domain scenario contracts;
8. traceability matrix validation.

This is a good order for the current repository state because every wired check
is plain Node.js, provider-neutral, local, deterministic and available before
package tooling is fixed.

## Tooling status

The current environment exposes only the Codex app `node.exe` through the
default shell lookup. The normal package tooling remains blocked:

- `npm` is not visible through `Get-Command`;
- `pnpm` is not visible through `Get-Command`;
- `yarn` is not visible through `Get-Command`;
- `tsc` is not visible through `Get-Command`;
- the project still has no installed dependency tree or lockfile;
- TypeScript, Next build, lint, Prisma CLI validation, unit tests, integration
  tests and browser QA cannot be treated as available gates yet.

The bundled Codex Node runtime can still execute the existing no-dependency
checks. That should remain the fallback path until local tooling is repaired.

## Initial recommended fit

Tooling readiness should be introduced as a manifest-level proposed gate before
any script is wired into `scripts/check-static-suite.mjs`.

Recommended order after implementation:

1. `STATIC-FOUNDATION`
2. `STATIC-CONTRACTS`
3. `STATIC-PRISMA`
4. `STATIC-UI`
5. `STATIC-AUTH-GUARD`
6. `STATIC-CLINICAL-ACCESS`
7. `STATIC-DOMAIN-SCENARIOS`
8. `STATIC-TRACEABILITY`
9. `STATIC-TOOLING-READINESS`
10. `STATIC-SUITE`

For the review task itself, `STATIC-TOOLING-READINESS` stayed proposed and not
wired. After the builder thread created the script, the coordinator integrated
it in non-strict mode.

## Why not wire it as a hard gate

Wiring tooling readiness as a hard gate would create confusing behavior while
`npm` and `tsc` are missing, because the current static suite is intentionally
designed to work without those tools.

The safer integration path is now:

1. keep the check read-only;
2. run it in default non-strict mode inside `scripts/check-static-suite.mjs`;
3. expose `--strict` for pre-commit or CI after tooling is repaired;
4. make the check informational at first, then decide whether missing
   package tooling should block the aggregate suite;
5. use a hard failure only after the project agrees whether tooling absence is
   a release blocker or a CI-only failure.

## Implemented check contract

A future `STATIC-TOOLING-READINESS` check should inspect the local development
environment and report:

| Area | Expected evidence |
| --- | --- |
| Node runtime | Node.js >= 20 is available and the command can execute project scripts |
| Package manager | chosen package manager is available and matches the repository decision |
| Lockfile | one lockfile exists after dependency install and matches the chosen package manager |
| Dependencies | install state is explicit; missing `node_modules` is reported without pretending success |
| TypeScript | `npm run typecheck` or equivalent is available after install |
| Lint | lint command is available after install |
| Build | Next build command is available after install |
| Prisma | Prisma CLI validation path is known before migrations |
| Test runner | unit test runner decision is recorded before executable tests are added |
| Git readiness | `user.name` and `user.email` configured before first commit |

The check should avoid network calls by default. It should not install packages,
modify files, create credentials, run providers, run migrations, or require a
database. Its job is to classify readiness and blockers.

## Recommended severity model

Use explicit severities so the check can be useful before it becomes a release
gate:

| Severity | Meaning |
| --- | --- |
| `info` | Helpful detail, not a blocker |
| `warn` | Local development friction; static suite can continue |
| `block-executable-tests` | Real unit/type/build tests cannot start |
| `block-release` | Production or first-commit gate is unsafe |

For the current repository, missing `npm`, `tsc`, dependency install and
lockfile should be `block-executable-tests`, not a failure of the existing
no-dependency static suite.

## Manifest decision

The manifest was updated to `phase: F1.8` and now contains
`STATIC-TOOLING-READINESS` as a wired non-strict check.

`STATIC-SUITE` remains wired only to the existing checks:

- `STATIC-FOUNDATION`
- `STATIC-CONTRACTS`
- `STATIC-PRISMA`
- `STATIC-UI`
- `STATIC-AUTH-GUARD`
- `STATIC-CLINICAL-ACCESS`
- `STATIC-DOMAIN-SCENARIOS`
- `STATIC-TRACEABILITY`
- `STATIC-TOOLING-READINESS` in non-strict mode

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Tooling gate blocks all static work too early | The team loses the no-dependency safety net | Keep aggregate wiring non-strict until policy is agreed |
| Tooling readiness is mistaken for product readiness | False confidence before tests and builds exist | Keep limitations explicit in manifest and reviews |
| A future script mutates the environment | Dependencies or lockfiles change outside approval | Make the check read-only |
| Missing `npm` is silently ignored | Executable tests remain delayed | Report it as `block-executable-tests` |
| Git identity remains unset | First commit cannot be created cleanly | Include Git readiness in the future check |

## Recommended validations

After this review, run:

1. parse `tests/static/checks-manifest.json` as JSON;
2. run the aggregate static suite with the bundled Codex Node runtime;
3. confirm `scripts/` and `package.json` were not changed by this task;
4. confirm `STATIC-TOOLING-READINESS` is wired in non-strict mode in
   `scripts/check-static-suite.mjs`;
5. confirm missing `npm`, `pnpm`, `yarn` and `tsc` are recorded as blockers for
   executable tests, not blockers for the current no-dependency suite.

## Outcome

No blocking issue was found in the existing suite topology. The recommended
next step is a separate builder/tester thread that creates a read-only tooling
readiness checker and decides its failure policy before wiring it into the
aggregate suite.

## Coordinator integration note

After this review, the builder thread created `scripts/check-tooling-readiness.mjs`.
The coordinator wired it into `scripts/check-static-suite.mjs` in default
non-strict mode only. This preserves the current no-dependency static suite
while making environment blockers visible on every aggregate check.

Strict mode remains available as `node scripts/check-tooling-readiness.mjs --strict`
and should be used for pre-commit or CI only after local Git identity and
package tooling are configured.
