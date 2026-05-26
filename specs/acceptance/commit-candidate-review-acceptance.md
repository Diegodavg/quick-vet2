# Commit Candidate Review Acceptance Criteria

Status: acceptance contract only.
Phase: F1.10.
Owner: tester / release acceptance.
Scope: release gate for the first commit candidate pack.

This document defines the acceptance criteria for releasing the first QuickVet Pro commit candidate. It does not authorize a commit by itself. The real commit remains a separate action that requires an explicit user request.

## Out Of Scope For F1.10

F1.10 must not:

- implement product behavior;
- connect WhatsApp, Mercado Pago, AI, RAG, storage, database, auth provider or other external APIs;
- install dependencies;
- create or rotate credentials;
- configure Git identity on behalf of the user;
- stage files;
- create a commit;
- change runtime source contracts.

## Pre-Conditions

The commit candidate can be reviewed only when:

- the reviewer is in the project root;
- the repository is a Git repository;
- all intended files are visible in `git status --short --untracked-files=all`;
- static no-dependency checks can run with the available Node runtime;
- real secrets and real clinical data are not intentionally present;
- product integrations are still provider-neutral or documented as future work;
- the scope is limited to foundation, governance, specs, docs, prompts, scaffolding and checks.

## Verdict Levels

### PASS

The candidate can be released for first commit when all blocking gates pass and every warning is either resolved or documented with a clear follow-up.

PASS requires:

- static checks pass;
- first commit readiness has no `BLOCK` result;
- tooling readiness has no blocker that prevents the chosen commit standard;
- secret scan has no high-confidence real secret;
- LGPD and clinical-safety review finds no real sensitive data;
- staged or intended files match the foundation scope;
- release reviewer can state the exact commit message and remaining risks.

### WARN

The candidate may continue through review, but the warning must be documented before commit.

WARN examples:

- `npm` or `tsc` unavailable, while dependency-free checks pass and the commit is explicitly docs/foundation-only;
- `package-lock.json` missing because dependencies were not installed yet;
- documented placeholder tokens or provider names trigger review-only secret findings;
- runtime tests are not executable yet, but their plans and acceptance criteria exist;
- generated docs need later refinement but do not alter safety or contracts.

### BLOCK

The candidate must not be committed until the issue is fixed.

BLOCK examples:

- Git `user.name` or `user.email` missing when a real commit is requested;
- static suite fails;
- `check:first-commit:strict` fails for a reason other than a documented environment-only limitation;
- `.env`, `node_modules/`, dumps, backups, private keys or real provider sessions would be staged;
- real clinical data, WhatsApp payloads, audio, image, PDF, exam or tutor/animal data are present;
- real OpenAI, Mercado Pago, Meta, WhatsApp, Evolution, Clerk, Supabase, Auth.js, S3 or database credentials are present;
- files outside the approved foundation scope are mixed into the candidate;
- product code implies active clinical, payment, WhatsApp or AI behavior without approved implementation task.

## Acceptance Criteria

### CCR-AC-001: Scope Is Foundation Only

The commit candidate must include only foundation artifacts.

Accepted evidence:

- docs, specs, prompts, AGENTS files, static checks, plans, scaffolding and placeholder configuration;
- no real provider configuration beyond examples;
- no production workflow wired to external users.

BLOCK if:

- product functionality is introduced without approved feature scope;
- real provider calls are added;
- clinical decision automation becomes reachable by users.

### CCR-AC-002: Git State Is Reviewable

The reviewer must be able to inspect the entire candidate before staging.

Accepted evidence:

- `git status --short --untracked-files=all` is reviewed;
- `git diff --check` returns no whitespace errors;
- large or unexpected files are explained;
- no ignored dangerous path is being forced into the candidate.

WARN if:

- many files are untracked but all are expected foundation files.

BLOCK if:

- unrelated local files are mixed in;
- blocked file extensions or directories appear in the intended commit set.

### CCR-AC-003: Static Checks Pass

The no-dependency static suite must pass before the first commit.

Required commands:

```powershell
node scripts/check-static-suite.mjs
node scripts/check-domain-scenarios.mjs
node scripts/check-traceability.mjs
node scripts/check-first-commit-readiness.mjs
```

PASS if:

- the suite exits successfully;
- tooling or first-commit diagnostics report expected warnings only.

WARN if:

- dependency-based checks are unavailable because local Node/npm tooling is not ready.

BLOCK if:

- the static suite fails;
- domain scenarios, traceability, clinical access or first-commit readiness reveal a blocking finding.

### CCR-AC-004: Strict Checks Are Accounted For

Strict checks must either pass or have documented environment blockers.

Required commands:

```powershell
node scripts/check-tooling-readiness.mjs --strict
node scripts/check-first-commit-readiness.mjs --strict
```

PASS if:

- both strict checks pass.

WARN if:

- strict tooling is blocked only by known local environment limitations and the commit is docs/foundation-only.

BLOCK if:

- strict first-commit readiness reports a real secret, dangerous file, missing Git identity for a requested commit, or other release blocker.

### CCR-AC-005: Secret And Sensitive Data Gate Passes

No real secret or real sensitive data may enter the first commit.

Accepted evidence:

- no high-confidence secret findings;
- `.env.example` contains placeholders only;
- no clinical media, real PDF, audio, image, exam, laudo, tutor data, animal data or WhatsApp transcript is present;
- any sensitive-looking references are clearly documentation, examples or placeholders.

WARN if:

- provider names, placeholder variables or policy examples require human review.

BLOCK if:

- any real secret, token, private key, webhook signature, session state or real clinical data is found.

### CCR-AC-006: Clinical Safety Boundaries Remain Intact

The first commit must preserve the clinical boundaries defined in AGENTS and clinical docs.

Accepted evidence:

- emergency referral rules are documented;
- no definitive diagnosis behavior is implemented;
- no autonomous prescription behavior is implemented;
- role-based limits remain documented for veterinarian, student and attendant;
- clinical safety scenarios remain traceable.

BLOCK if:

- the candidate introduces user-reachable medical advice behavior without compliance review;
- any response pattern suggests definitive diagnosis or autonomous prescribing.

### CCR-AC-007: LGPD And Audit Boundaries Remain Intact

The candidate must not introduce logging or storage of sensitive clinical data.

Accepted evidence:

- audit and security plans require minimized logs;
- no raw clinical text, media, provider payload body or token is stored in examples;
- tenant isolation remains documented and traced.

BLOCK if:

- logs expose raw clinical content, credentials, provider payloads or personal data;
- cross-tenant access is implied as allowed.

### CCR-AC-008: Human Sign-Off Is Explicit

The first commit candidate is not accepted until a human reviewer confirms release intent.

Human actions required:

- choose or confirm Git identity;
- review secret-scan WARN findings;
- confirm no real clinical data exists;
- confirm exact commit message;
- approve staging and commit in a separate request.

BLOCK if:

- the assistant attempts to invent identity, stage files or commit without explicit authorization.

## Commit Candidate Ready Definition

The candidate is ready only when:

1. all BLOCK findings are resolved;
2. all WARN findings are documented;
3. no product integration was implemented;
4. no secret or real sensitive data is present;
5. static checks pass;
6. strict checks either pass or have documented environment-only blockers;
7. the reviewer can list intended files, commands run, risks and exact next action;
8. the user explicitly authorizes the commit in a later step.
