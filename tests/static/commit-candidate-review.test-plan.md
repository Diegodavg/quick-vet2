# Commit Candidate Review Test Plan

Status: manual and future automation plan.
Phase: F1.10.
Owner: tester / release acceptance.
Scope: commit candidate pack review before the first commit.

This plan defines how to review the first commit candidate pack. It mixes commands that can run now with manual review steps that must happen before any real `git add` or `git commit`.

## Pre-Conditions

- Work from `C:\Users\jihan\OneDrive\Documents\QUICKVET PRO`.
- Do not implement product behavior.
- Do not connect WhatsApp, Mercado Pago, AI, RAG, storage, database, auth provider or external APIs.
- Do not install dependencies as part of this test unless the user explicitly authorizes environment setup.
- Do not stage files or commit during this test.
- Use the bundled Node runtime if `node` is not available in PATH.
- Treat all real credentials, provider sessions, clinical files and WhatsApp payloads as commit blockers.

## Planned Commands

Preferred commands when local Node/npm are available:

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
git status --short --untracked-files=all
git branch --show-current
git diff --check
node scripts/check-static-suite.mjs
node scripts/check-domain-scenarios.mjs
node scripts/check-traceability.mjs
node scripts/check-tooling-readiness.mjs
node scripts/check-tooling-readiness.mjs --strict
node scripts/check-first-commit-readiness.mjs
node scripts/check-first-commit-readiness.mjs --strict
```

Fallback when only the Codex bundled Node runtime works:

```powershell
& "C:\Users\jihan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" scripts/check-static-suite.mjs
& "C:\Users\jihan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" scripts/check-tooling-readiness.mjs --strict
& "C:\Users\jihan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" scripts/check-first-commit-readiness.mjs --strict
```

Commands reserved for a future authorized commit step:

```powershell
git add --dry-run .
git diff --cached --stat
git diff --cached --check
git commit -m "chore: bootstrap quick vet foundation"
```

Do not run the real commit command during F1.10.

## Verdict Rules

PASS:

- required no-dependency checks exit successfully;
- no high-confidence secret or real clinical data is found;
- intended files match the foundation scope;
- all WARN findings are documented;
- human release approval is still pending as a separate action.

WARN:

- environment blocks npm, TypeScript, lint or build checks, but static foundation checks pass;
- placeholder variables or provider names require manual review;
- lockfile is absent because dependencies were not installed;
- commit is ready as a candidate pack but not ready for execution because human identity/sign-off is pending.

BLOCK:

- static checks fail;
- real secret, real provider session or private key is found;
- real clinical data, WhatsApp payload, audio, image, PDF, exam or laudo is found;
- `.env`, `node_modules/`, dump, backup, database file or binary clinical artifact would be staged;
- Git identity is missing and the user asks to commit now;
- files outside the approved foundation scope are mixed into the candidate.

## Manual And Automated Cases

### CCR-TC-001 - Confirm repository root

Steps:

- confirm current path is the project root;
- confirm `AGENTS.md`, `package.json`, `docs/`, `specs/`, `scripts/`, `src/` and `tests/` exist.

Expected result:

- PASS when root files are present;
- BLOCK when the command is running outside the project.

Automation target:

- future first-commit checker should verify root markers.

### CCR-TC-002 - Inspect Git status

Steps:

- run `git status --short --untracked-files=all`;
- review all intended files.

Expected result:

- PASS when all paths are foundation artifacts;
- WARN when file volume is high but expected;
- BLOCK when unrelated, private, generated or dangerous paths appear.

Human action:

- decide whether every untracked path belongs in the first commit candidate.

### CCR-TC-003 - Validate Git identity readiness

Steps:

- run `git config --get user.name`;
- run `git config --get user.email`.

Expected result:

- PASS when identity is configured and acceptable to the user;
- WARN when reviewing only, with no commit planned;
- BLOCK when a commit is requested but identity is missing.

Human action:

- user must choose the Git name and email. The assistant must not invent them.

### CCR-TC-004 - Run static suite

Steps:

- run `node scripts/check-static-suite.mjs`.

Expected result:

- PASS when all static checks pass;
- BLOCK when any static check fails.

Automation target:

- keep this as the minimum release gate while npm/tsc are unavailable.

### CCR-TC-005 - Run tooling readiness in strict mode

Steps:

- run `node scripts/check-tooling-readiness.mjs --strict`.

Expected result:

- PASS when tooling is ready;
- WARN when blockers are limited to known local setup and no executable tests/build are required;
- BLOCK when a requested commit depends on unavailable tooling that has no documented exception.

Human action:

- decide whether to repair Node/npm before first commit or accept a docs-first commit with documented limitation.

### CCR-TC-006 - Run first commit readiness in strict mode

Steps:

- run `node scripts/check-first-commit-readiness.mjs --strict`.

Expected result:

- PASS when no release blockers remain;
- WARN only for review-only findings that are explicitly documented;
- BLOCK for missing Git identity when committing, dangerous paths, real secrets or high-risk sensitive findings.

Human action:

- review every WARN finding before staging.

### CCR-TC-007 - Secret scan review

Steps:

- inspect output from first-commit readiness;
- manually review provider-related strings;
- confirm `.env.example` has placeholders only.

Expected result:

- PASS when all sensitive-looking values are examples/placeholders;
- WARN for documented variable names and policy examples;
- BLOCK for real tokens, access keys, app secrets, session files, QR/pairing data or webhook signatures.

Human action:

- rotate any credential that was ever written to a file.

### CCR-TC-008 - LGPD and clinical data review

Steps:

- review files for real tutor, animal, clinic, phone, email, CRMV, RA, exam, laudo, image, audio, PDF or WhatsApp transcript data;
- confirm fixtures are synthetic when present.

Expected result:

- PASS when only synthetic or documentation examples exist;
- WARN for clinical examples that need explicit synthetic labeling;
- BLOCK for any real or reidentifiable data.

Human action:

- a human reviewer must confirm no real clinical data was copied into the repository.

### CCR-TC-009 - Clinical safety review

Steps:

- confirm emergency referral rules remain documented;
- confirm no autonomous prescribing behavior is implemented;
- confirm no definitive diagnosis behavior is implemented;
- confirm profile-based access limits remain documented.

Expected result:

- PASS when boundaries are preserved;
- BLOCK when user-reachable clinical behavior appears without approved safety implementation.

Automation target:

- future runtime tests should cover these boundaries after npm/tsc are ready.

### CCR-TC-010 - Commit scope review

Steps:

- classify intended files into docs, specs, prompts, static checks, scaffolding or configuration placeholders;
- identify any product runtime behavior.

Expected result:

- PASS when all files fit the foundation scope;
- WARN when scaffolding exists but is inert and documented;
- BLOCK when real integration or production behavior is introduced.

Human action:

- release reviewer confirms the candidate pack scope before staging.

### CCR-TC-011 - Whitespace and formatting sanity

Steps:

- run `git diff --check`;
- optionally review Markdown readability for the candidate report files.

Expected result:

- PASS when no whitespace errors are found;
- WARN for minor wording polish that does not affect release safety;
- BLOCK for diff errors that must be fixed before commit.

Automation target:

- keep `git diff --check` in the first commit checklist.

### CCR-TC-012 - Dry-run staging review

Steps:

- run `git add --dry-run .`;
- review the file list without staging.

Expected result:

- PASS when dry-run list matches approved candidate scope;
- BLOCK when dangerous or unrelated paths would be staged.

Human action:

- approve the staged file set in a later commit-specific request.

### CCR-TC-013 - Commit message approval

Steps:

- propose the first commit message;
- confirm that it describes foundation/governance only.

Expected result:

- PASS when user approves the message explicitly;
- WARN when the message needs wording changes;
- BLOCK when the message implies product behavior that is not implemented.

Suggested message for later:

```text
chore: bootstrap quick vet foundation
```

Human action:

- user must approve the final commit message before the real commit.

## What Still Requires Human Action

- Choose Git `user.name`.
- Choose Git `user.email`.
- Decide whether to install/repair Node/npm before first commit.
- Review all WARN secret-scan findings.
- Confirm no real clinical data exists in the candidate.
- Confirm the intended staged file set.
- Approve the exact commit message.
- Explicitly request the real commit in a separate step.

## Release Acceptance Summary Template

Use this template when reporting the candidate pack:

```text
Commit candidate verdict: PASS | WARN | BLOCK
Files reviewed:
Commands executed:
Checks passed:
Warnings:
Blockers:
Secret/LGPD result:
Clinical safety result:
Human actions remaining:
Proposed commit message:
```
