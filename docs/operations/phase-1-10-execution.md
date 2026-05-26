# Fase 1.10 - Commit Candidate Review Pack

Date: 2026-05-19
Status: planned as architect/planner coordination
Thread: F1.10-A - Architect/Planner
Ownership: `docs/operations/phase-1-10-execution.md`, `specs/features/commit-candidate-review.md`

## Objective

Fase 1.10 coordinates a Commit Candidate Review Pack for QuickVet Pro.

The goal is to prepare a clean, reviewable package for the first commit candidate without creating a commit, staging files, configuring Git identity, installing dependencies, connecting APIs or implementing product behavior.

This phase sits after the repository foundation, scenario contracts, traceability governance, tooling readiness and first-commit readiness diagnostics. It turns those artifacts into a structured pre-commit review flow so the user can decide, with full context, when to configure Git identity and approve the first commit.

## Current Context

The project already contains:

- root and module AGENTS governance;
- product, architecture, clinical, prompt and operational documentation;
- feature specs and acceptance criteria;
- static checks for foundation, contracts, Prisma schema, UI contracts, auth guard, clinical access, domain scenarios, traceability, tooling readiness and first-commit readiness;
- scenario fixtures and test plans for clinical safety, auth, tenant isolation, security, audit and future runtime tests;
- runbooks for local tooling and first commit preparation.

The repository is still a foundation/governance checkpoint. It does not yet contain complete product implementation, real provider integrations, real AI orchestration, production WhatsApp integration, Mercado Pago setup or executable TypeScript runtime tests.

## Known Blockers

| Blocker | Current Impact | Required User Action |
| --- | --- | --- |
| Git `user.name` is not configured | A commit would not have a trustworthy author name. | User must provide or configure the exact Git name. |
| Git `user.email` is not configured | A commit would not have a trustworthy author email. | User must provide or configure the exact Git email. |
| `npm` is not available in PATH | Dependency install and package scripts are blocked. | User must repair/install Node/npm or approve an environment setup task. |
| `tsc` is not available in PATH | TypeScript compile/typecheck is blocked. | User must install dependencies and expose TypeScript tooling. |
| Runtime tests are not configured | Evidence is static, contractual and scenario-based, not executable runtime behavior. | Approve a future runtime test setup phase. |
| Many files are untracked | First commit scope must be reviewed before staging. | Approve the final commit candidate file set after review. |
| Product integrations are not implemented | WhatsApp, Mercado Pago, RAG, LLM, storage and auth providers remain conceptual. | Approve later implementation phases separately. |

## Scope

In scope:

- define the Commit Candidate Review Pack objective;
- define review threads and agent ownership;
- define what evidence must be gathered before asking for commit approval;
- define how blockers are reported without changing the environment;
- define how the pack prepares the first commit after user action;
- preserve a clear separation between foundation readiness and product readiness.

Out of scope:

- creating a commit;
- staging files with `git add`;
- configuring Git identity;
- installing dependencies;
- adding lockfiles;
- editing package scripts;
- connecting WhatsApp, Mercado Pago, auth, database, storage, LLM, embeddings or vector DB providers;
- implementing frontend, backend, AI, billing or provider behavior;
- changing existing checks in this architect/planner thread;
- using real tutor, animal, CRMV, RA, phone, exam, laudo, image, audio, PDF, WhatsApp or clinical data.

## Planned Threads

| Thread | Agent | Ownership | Expected Output |
| --- | --- | --- | --- |
| F1.10-A | Architect/Planner | This execution plan and feature spec | Review-pack model, limits, blockers, handoff and commit gate. |
| F1.10-B | Explorer | Read-only repository inventory | File categories, untracked scope, existing checks, open blockers and evidence map. |
| F1.10-C | Security Reviewer | Secret and sensitive-data review | Findings for secrets, real clinical data, forbidden files and LGPD risks. |
| F1.10-D | Clinical Safety Reviewer | Clinical safety readiness | Evidence that emergency escalation, diagnosis limits, prescription limits and profile rules are represented. |
| F1.10-E | Tester | Check evidence review | Available check results, blocked runtime evidence and commands to rerun after tooling setup. |
| F1.10-F | Reviewer | Commit candidate review | Go/no-go recommendation for asking user approval, without staging or committing. |
| F1.10-G | Docs Writer | Commit candidate report | Concise review pack with files, checks, risks, blockers and next action for the user. |

Threads should run with disjoint write ownership. Read-only threads may run in parallel. No thread may stage files, create commits, change Git identity, install dependencies or connect external services.

## Commit Candidate Review Pack

The review pack should answer:

1. What files are candidates for the first commit?
2. Which files are foundation/governance artifacts versus product implementation?
3. Which checks passed with the current environment?
4. Which checks are blocked by missing Git identity or missing Node/npm/TypeScript tooling?
5. Did any review find secrets, tokens, private keys, real clinical data or forbidden artifacts?
6. Are clinical safety, LGPD, audit and tenant isolation boundaries represented?
7. Are unimplemented areas clearly marked as not implemented?
8. What exact user action is needed before the first commit can be created?

## Criteria Of Done

Fase 1.10 is complete when:

1. this execution document exists;
2. the Commit Candidate Review feature spec exists;
3. current blockers are documented without changing the environment;
4. planned threads and ownership are explicit;
5. the first commit remains gated by user-provided Git identity and explicit approval;
6. the review pack separates static evidence from runtime evidence;
7. no product code, provider integration, dependency install, Git config or commit action was performed;
8. the final thread report lists files altered and next recommended action.

## Evidence Levels

| Evidence | Current Meaning |
| --- | --- |
| Documentation and specs | Foundation intent, policy and governance are represented. |
| Static checks | Repository contracts and governance markers can be validated without package tooling. |
| Scenario contracts | Expected behavior is modeled but not yet executed against TypeScript runtime code. |
| Traceability | Features, risks and evidence paths are linked. |
| Tooling readiness | Environment blockers are visible and acceptable only as known blockers. |
| First-commit readiness | Commit blockers and suspicious file categories are visible before staging. |
| TypeScript compile | Not available until tooling is repaired. |
| Runtime tests | Not available until test harness and dependencies exist. |

## User Action Gate

The first commit can be prepared only after the user does at least one of these:

1. configures Git `user.name` and `user.email` locally;
2. provides the exact Git name and email and explicitly asks Codex to configure them;
3. approves the final file set for staging;
4. explicitly asks Codex to create the first commit after readiness checks are rerun.

Until then, agents must report blockers and prepare review artifacts only.

## Handoff

After this architect/planner thread, the next safe execution order is:

1. Explorer produces the commit candidate inventory.
2. Security Reviewer checks secrets and sensitive data.
3. Clinical Safety Reviewer checks clinical governance coverage.
4. Tester reruns available checks and records evidence gaps.
5. Reviewer produces the go/no-go recommendation.
6. Docs Writer creates the final Commit Candidate Review Pack report.

Only after the user resolves Git identity and explicitly approves the file set should a separate commit task stage and commit the repository.
