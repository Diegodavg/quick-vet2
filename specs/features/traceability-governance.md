# Feature Spec - Traceability Governance

## Summary

Create a governance layer that links QuickVet Pro specs, acceptance criteria, risks, scenarios and tests.

This is an implementation-planning feature. It defines how future work proves coverage for clinical safety, LGPD, auth, trial, billing, tenancy, WhatsApp intake and AI agent boundaries. It does not implement product functionality or connect external services.

## Users

- Architect agents coordinating product scope and module boundaries.
- Explorer agents mapping existing files without editing them.
- Builder agents that need clear requirements before implementation.
- Reviewer agents checking risk coverage.
- Tester agents converting scenario contracts into real tests.
- Clinical safety and security reviewers checking high-risk behaviors.

## Problem

QuickVet Pro has many important requirements across product docs, architecture docs, clinical policies, prompts, specs, scenario fixtures and static checks.

Without a traceability model, a feature can look documented while missing the risk it was supposed to reduce, or a test can exist without proving a clinical or compliance boundary. The project needs a lightweight governance contract before implementation continues.

## Goals

- Define stable trace IDs for requirements, risks, scenarios and tests.
- Make high-risk requirements traceable from spec to validation evidence.
- Separate current evidence from planned evidence.
- Help Codex threads coordinate without overwriting each other.
- Make clinical safety and LGPD gaps visible early.
- Support future conversion from scenario contracts to real TypeScript tests.
- Keep the process lightweight enough for rapid SaaS iteration.

## Non-Goals

- No product implementation.
- No UI implementation.
- No database migration.
- No provider integration.
- No WhatsApp, Mercado Pago, auth SDK, storage, LLM, RAG or vector database calls.
- No clinical answer generation.
- No real patient, tutor, animal, document, audio, image or phone data.
- No claim that static checks equal production readiness.

## Trace Entities

| Entity | Description | Required Fields |
| --- | --- | --- |
| Spec | Product or technical requirement | ID, domain, statement, owner module, status |
| Acceptance | Observable success condition | ID, linked spec, expected behavior, evidence level |
| Risk | Product, clinical, security, LGPD or operational risk | ID, severity, likelihood, mitigation, owner |
| Scenario | Synthetic decision case | ID, domain, inputs summary, expected outcome, risk tags |
| Test | Current or planned validation | ID, level, linked scenario or acceptance, status |
| Review | Human or agent review checkpoint | ID, reviewer role, finding status, date |

## Evidence Levels

Use one of these labels for every mapped validation item:

| Level | Meaning |
| --- | --- |
| `doc-only` | Requirement is documented but not checked. |
| `static-marker` | A script checks file markers, IDs or forbidden coupling. |
| `scenario-contract` | A no-dependency runner validates scenario shape and expected outcomes. |
| `unit-planned` | A unit test is planned but not implemented. |
| `unit` | A real unit test imports implementation code. |
| `integration-planned` | An integration test is planned but not implemented. |
| `integration` | A real integration test covers module boundaries. |
| `e2e-planned` | An end-to-end test is planned but not implemented. |
| `e2e` | A real end-to-end test covers the user flow. |
| `manual-review` | A reviewer must inspect the behavior or artifact. |

## Required Trace Links

Every high-risk feature should eventually have:

1. one or more linked specs;
2. one or more acceptance criteria;
3. one or more linked risks;
4. one or more synthetic scenarios;
5. one or more validation items;
6. one responsible module;
7. one responsible reviewer role.

Minimum viable link for the current foundation:

`Spec -> Risk -> Scenario -> Evidence`

## Risk Categories

| Category | Examples |
| --- | --- |
| Clinical safety | Missed emergency, definitive diagnosis, autonomous prescription, unsafe medication guidance. |
| Access control | Attendant receives advanced clinical recommendation, student bypasses educational limits. |
| LGPD | Raw clinical content in logs, cross-organization data leak, missing consent, retention gap. |
| Trial and billing | Trial never expires, paid user remains blocked, unpaid user gets clinical access. |
| Tenancy | User reads another organization history, file, audit event or billing status. |
| Provider reliability | WhatsApp, storage, billing, auth or AI provider failure creates unsafe state. |
| Evidence quality | RAG answer lacks source, weak evidence is presented as strong evidence. |
| Operational | Agents edit outside scope, undocumented decision, missing acceptance coverage. |

## Status Vocabulary

Use these status values for trace items:

- `proposed`
- `approved`
- `implemented`
- `validated-static`
- `validated-runtime`
- `partial`
- `blocked`
- `deferred`
- `retired`

## Traceability Matrix Shape

Future matrix rows should follow this structure:

| Field | Required | Notes |
| --- | --- | --- |
| `traceId` | yes | Stable row ID, for example `TRACE-CLINICAL-001`. |
| `domain` | yes | `clinical-safety`, `auth`, `trial`, `billing`, `files`, `whatsapp`, `rag`, `audit`. |
| `specIds` | yes | One or more linked specs. |
| `acceptanceIds` | partial | Required once acceptance exists. |
| `riskIds` | yes | One or more linked risks. |
| `scenarioIds` | partial | Required for high-risk logic. |
| `testIds` | partial | Current or planned tests. |
| `evidenceLevel` | yes | From evidence level vocabulary. |
| `ownerModule` | yes | Module responsible for implementation. |
| `reviewerRole` | yes | Reviewer role required before ready. |
| `status` | yes | From status vocabulary. |
| `gap` | optional | Short description when coverage is missing or partial. |

## Priority Trace Rows

Initial mapping should cover:

1. emergency escalation for severe clinical signs;
2. no definitive diagnosis;
3. no autonomous prescribing;
4. role-based access for veterinarian, student and attendant;
5. trial expiration by 7 days or 30 messages;
6. paid subscription unlock;
7. tenant isolation for conversations, files and audit logs;
8. audit logs without raw clinical content;
9. WhatsApp media intake boundaries;
10. RAG source labeling and evidence provenance;
11. FarmacoVet medication safety;
12. file retention and deletion.

## Agent Workflow

1. Explorer maps existing artifacts and IDs without editing files.
2. Planner groups gaps by risk and module.
3. Builder only implements items with linked spec, risk and acceptance.
4. Reviewer checks whether the implementation reduces the linked risk.
5. Tester maps or writes the validation item.
6. Security reviewer confirms LGPD, auth, tenancy and logging controls.
7. Clinical safety reviewer confirms triage, diagnosis and medication limits.
8. Docs writer updates the matrix and final report.

## Acceptance Criteria

1. The traceability model includes specs, acceptance criteria, risks, scenarios, tests and reviews.
2. ID patterns are defined.
3. Evidence levels distinguish documentation, static checks, scenario contracts and real tests.
4. Risk categories include clinical safety, LGPD, auth, trial, billing, tenancy, provider reliability and evidence quality.
5. The model supports the three operational triads.
6. The model forbids raw clinical data in trace artifacts.
7. The model supports gaps marked as partial, blocked, deferred or missing.
8. Future implementation tasks can cite trace rows before changing code.
9. The spec states that this feature does not implement product behavior.

## Open Questions

- Should traceability matrix rows live in Markdown, JSON or both?
- Should each scenario fixture include explicit `specIds` and `riskIds`, or should links live only in the matrix?
- Should release readiness require zero `blocked` high-severity trace rows?
- Should clinical safety review sign-off be required before any WhatsApp clinical response flow is enabled?
- Should billing and trial traces become automated release gates before Mercado Pago integration?

## Handoff

The next non-product task is to create the first traceability matrix and gap report. After that, the project can prioritize the first real runtime tests once Node package tooling is available.
