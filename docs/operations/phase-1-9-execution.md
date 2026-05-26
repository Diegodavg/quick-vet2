# Fase 1.9 - Pre-Commit Readiness And First Checkpoint

Date: 2026-05-19
Status: planned as architect/planner coordination
Thread: F1.9-A - Architect/Planner
Ownership: `docs/operations/phase-1-9-execution.md`, `specs/features/precommit-readiness.md`

## Objective

Fase 1.9 coordinates a Pre-Commit Readiness and First Checkpoint round for QuickVet Pro.

The goal is to prepare the repository for a clean first checkpoint without implementing product behavior, connecting APIs, adding providers, installing dependencies, changing runtime code or creating a commit.

This phase exists because the project already has a broad governance foundation, static checks, scenario contracts, traceability checks and tooling readiness diagnostics. The next safe step is to define what must be verified before the first formal commit, and what must remain blocked until the user supplies local identity and runtime decisions.

## Current Context

The project already contains:

- product, architecture, clinical, prompt and spec documentation;
- AGENTS governance for root and critical modules;
- static checks for foundation, source contracts, Prisma schema, UI contracts, auth guard, clinical access, domain scenarios, traceability and tooling readiness;
- scenario fixtures for clinical access, auth guard and tenant isolation;
- traceability artifacts linking specs, acceptance criteria, risks, scenarios and owner modules;
- runbooks for local tooling and first commit preparation.

The project is not yet ready for a formal first commit from this machine because Git identity and package tooling are incomplete.

## Known Blockers

| Blocker | Impact | Required Resolution |
| --- | --- | --- |
| Git `user.name` is absent | A commit would not have a trustworthy author identity. | The user must choose and configure the correct name. Do not invent it. |
| Git `user.email` is absent | A commit would not have a trustworthy author email. | The user must choose and configure the correct email. Do not invent it. |
| `npm` is absent from the available PATH | Standard package scripts, dependency install and package-based checks are blocked. | Configure Node/npm or approve a package manager setup task. |
| `tsc` is absent from the available PATH | Standard TypeScript typechecking is blocked. | Install dependencies and expose TypeScript through an approved package script. |
| `pnpm` and `yarn` are not available | Alternative package manager workflows are unavailable. | Decide whether they are needed. They should not block if npm is selected. |
| Repository has many untracked files | First commit scope must be reviewed carefully. | Use an explicit checkpoint checklist before `git add`. |
| No executable runtime test harness yet | Current evidence is mostly static and scenario-contract based. | Keep this checkpoint honest about evidence level. |

## Scope

In scope:

- define the first checkpoint objective;
- define pre-commit readiness criteria;
- define threads and agent ownership for the round;
- document known local blockers;
- document how to prepare the first commit without inventing user identity;
- define what evidence is acceptable before the first checkpoint;
- define what must remain out of scope until the user approves environment setup.

Out of scope:

- product implementation;
- backend, frontend, IA, RAG, WhatsApp, Mercado Pago, auth, storage, database or provider integrations;
- dependency installation;
- package manager migration;
- TypeScript test runner setup;
- editing scripts or package commands in this architect/planner thread;
- configuring Git identity on behalf of the user;
- creating a commit;
- staging files;
- rewriting previous phases.

## Planned Threads

| Thread | Agent | Ownership | Output |
| --- | --- | --- | --- |
| F1.9-A | Architect/Planner | This execution plan and feature spec | Pre-commit readiness model, limits, blockers and first checkpoint criteria. |
| F1.9-B | Explorer | Read-only repository map | Confirm untracked files, check status, summarize current evidence and blockers without edits. |
| F1.9-C | Security Reviewer | Secret and sensitive-data readiness | Define manual and automated checks for secrets, real clinical data, logs and fixtures. |
| F1.9-D | Clinical Safety Reviewer | Clinical safety checkpoint | Confirm emergency, diagnosis, prescription and profile-limit governance is represented before commit. |
| F1.9-E | Tester | Evidence review | Confirm static/scenario/traceability/tooling checks and identify what is not runtime-tested yet. |
| F1.9-F | Reviewer | Pre-commit review | Review first checkpoint scope, file categories and release notes before any commit is requested. |
| F1.9-G | Docs Writer | Checkpoint report | Produce a concise first checkpoint report with files, checks, risks and next steps. |

Threads should keep file ownership disjoint. Explorer, Reviewer, Security Reviewer and Clinical Safety Reviewer threads can run in parallel when they are read-only or write separate reports. No thread should stage or commit files unless the user explicitly requests it after blockers are resolved.

## Pre-Commit Readiness Model

Use this sequence before the first checkpoint:

1. Confirm the user has configured Git `user.name` and `user.email`.
2. Confirm local package tooling status and whether missing tools are accepted as known blockers.
3. Confirm static checks pass with the currently available runtime.
4. Confirm no real secrets or sensitive clinical data are present in tracked candidates.
5. Confirm all clinical safety, LGPD, audit and tenant boundaries remain documented.
6. Confirm the file list is intentional and scoped to foundation/governance work.
7. Confirm unimplemented product areas are clearly marked as not implemented.
8. Produce a checkpoint report.
9. Only then ask the user for explicit approval to stage and commit.

## Git Identity Rule

Agents must not invent, guess or infer the user's Git identity.

Do not run `git config user.name` or `git config user.email` with placeholder values. Do not use the project name, machine name, email-like guesses or assistant identity as the commit author.

The correct flow is:

1. detect whether Git identity is configured;
2. if absent, report the blocker;
3. ask the user for the exact name and email or ask them to configure it locally;
4. re-run readiness checks after configuration;
5. proceed to staging/commit only after explicit user approval.

## First Checkpoint Criteria

The first checkpoint is ready only when:

1. Git identity is configured by or explicitly supplied by the user;
2. the current static suite passes or known blockers are documented;
3. tooling readiness is reported honestly;
4. no secrets, tokens, private keys, dumps, real clinical files or patient data are staged;
5. clinical safety boundaries are represented in docs, specs or scenario contracts;
6. LGPD, audit logging and tenant isolation boundaries are represented;
7. the repository scope remains foundation/governance, not product implementation;
8. the checkpoint report lists files, commands, evidence level, risks and next steps;
9. the user explicitly approves staging and commit.

## Evidence Levels For First Checkpoint

| Evidence | Acceptable For First Checkpoint | Notes |
| --- | --- | --- |
| Documentation coverage | Yes | Product, architecture, clinical, security and operational docs can be committed as foundation. |
| Static checks | Yes | Validates file contracts and governance markers. |
| Scenario contracts | Yes | Validates expected decisions, but not runtime behavior. |
| Traceability checks | Yes | Links features, risks and evidence paths. |
| Tooling readiness check | Yes, as diagnostic | `BLOCKED` is acceptable if blockers are explicit. |
| TypeScript compile | Not yet | Blocked until `npm`/`tsc` tooling is available. |
| Runtime unit tests | Not yet | Blocked until test tooling is approved. |
| Integration/e2e tests | Not yet | Blocked until backend, app runtime and provider harnesses exist. |

## Limits

This phase must not be used to smuggle implementation into the repository.

Any future task that installs dependencies, edits package scripts, configures test runners, implements product modules, connects external APIs or creates a commit must be a separate approved task.

## Handoff

After this architect/planner thread, the next safe threads are:

1. Explorer: produce a read-only checkpoint inventory.
2. Security Reviewer: perform a secrets and sensitive-data readiness review.
3. Tester: run available static checks and summarize evidence gaps.
4. Reviewer: decide whether the repo is ready to ask the user for Git identity and first commit approval.

The first commit should happen only after those threads confirm scope and the user provides or configures Git identity.
