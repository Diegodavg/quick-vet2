# Fase 1.7 - Traceability Governance Execution

Date: 2026-05-19
Status: completed as governance integration
Thread: F1.7-A - Architect/Planner plus coordinator integration
Ownership: `docs/operations/phase-1-7-execution.md`, `specs/features/traceability-governance.md`

## Objective

Fase 1.7 coordinates a traceability round between product specs, clinical/security risks, scenario fixtures and future tests.

The goal is to make every high-risk rule in QuickVet Pro traceable from requirement to validation evidence before product implementation advances. This phase does not implement product behavior, does not connect APIs and does not change providers, runtime code, database schema or UI.

## Why This Phase Exists

Previous phases created foundation docs, module contracts, auth/organization planning, clinical access policy, static checks and a no-dependency domain scenario runner.

The project now needs a governance layer that answers four questions for each critical behavior:

1. Which spec requires this behavior?
2. Which product, clinical, security or compliance risk does it reduce?
3. Which scenario proves the expected decision path?
4. Which current or future test validates that the behavior still holds?

This protects the project against scattered specs, duplicated safety rules and tests that pass without covering the business or clinical risk they were meant to cover.

## Scope

In scope:

- define a traceability model for specs, risks, scenarios and tests;
- define ID conventions for trace links;
- define thread ownership for a traceability round;
- define criteria for coverage, gaps and blocked items;
- define how traceability supports Codex agent handoffs;
- define how this work supports the three operational triads;
- define a future handoff to real test implementation when tooling is available.

Out of scope for product implementation:

- implementing product functionality;
- adding dependencies;
- compiling TypeScript;
- connecting WhatsApp, Mercado Pago, auth providers, storage, Prisma, LLM, RAG or vector database;
- making medical claims or generating clinical answers;
- validating real clinical correctness beyond documented safety boundaries.

Coordinator integration added a no-dependency governance checker to the static suite. This is still not product implementation.

## Planned Threads

| Thread | Agent | Ownership | Output |
| --- | --- | --- | --- |
| F1.7-A | Architect/Planner | This execution plan and feature spec | Traceability model, limits, acceptance and operational flow. |
| F1.7-B | Explorer | Read-only artifact mapping | Inventory of specs, risks, scenario files and test docs without edits. |
| F1.7-C | Risk Taxonomist | Future risk register proposal | Risk categories for clinical safety, LGPD, billing, auth, tenancy and providers. |
| F1.7-D | Scenario Mapper | Future trace matrix proposal | Links between specs, risks and scenario IDs. |
| F1.7-E | Tester | Future test mapping proposal | Map scenario IDs to current static checks and future unit/integration/e2e tests. |
| F1.7-F | Clinical Safety Reviewer | Future clinical coverage review | Confirm emergency escalation, no definitive diagnosis and no autonomous prescribing are traceable. |
| F1.7-G | Security Reviewer | Future security coverage review | Confirm tenant isolation, log minimization, consent and sensitive data controls are traceable. |
| F1.7-H | Docs Writer/Reporter | Future final report | Summarize gaps, blocked items, next implementation tasks and risk status. |

Threads may run in parallel only when ownership is disjoint. Explorer threads are read-only. Builder threads must not edit product code in this phase.

## Traceability Model

Each traceable item should use stable IDs:

| Artifact | ID Pattern | Example |
| --- | --- | --- |
| Feature spec | `SPEC-<DOMAIN>-<NNN>` | `SPEC-TRIAL-001` |
| Acceptance criterion | `AC-<DOMAIN>-<NNN>` | `AC-CLINICAL-SAFETY-001` |
| Risk | `RISK-<DOMAIN>-<NNN>` | `RISK-LGPD-001` |
| Scenario | Existing scenario ID | `CLIN-ACCESS-001` |
| Test evidence | `TEST-<LEVEL>-<DOMAIN>-<NNN>` | `TEST-UNIT-TRIAL-001` |
| Decision/ADR | `ADR-<NNN>` | `ADR-001` |

Minimum trace link:

`SPEC -> RISK -> SCENARIO -> TEST`

Preferred trace link:

`VISION/LEGAL/CLINICAL RULE -> SPEC -> ACCEPTANCE -> RISK -> SCENARIO -> TEST -> REVIEW`

## Priority Domains For Mapping

1. Clinical safety and emergency escalation.
2. Role-based clinical access for veterinarian, student and attendant.
3. Trial limit: 7 days or 30 messages, whichever comes first.
4. Billing lock and unlock after approved payment.
5. Tenant isolation by organization.
6. Sensitive data and audit log minimization.
7. WhatsApp media intake boundaries.
8. RAG evidence provenance and source labeling.
9. Medication safety and no autonomous prescribing.
10. File upload retention and access control.

## Criteria For Coverage

A requirement is considered traceable when:

1. it has a stable spec or acceptance ID;
2. it maps to at least one explicit risk;
3. it maps to at least one scenario or planned scenario;
4. it maps to at least one current check or future test;
5. the expected decision path is clear;
6. the responsible module or agent is named;
7. clinical and LGPD limits are visible where relevant;
8. gaps are marked as `missing`, `partial`, `blocked` or `deferred`.

## Criteria For Ready

Fase 1.7 is complete when:

1. the execution plan is documented;
2. the traceability governance feature spec is documented;
3. thread ownership is explicit;
4. no product code is changed;
5. no provider or API is connected;
6. the traceability model covers specs, risks, scenarios and tests;
7. the three operational triads have a clear handoff path;
8. open gaps and future work are named;
9. final reporting lists only the files changed in this phase.

## How This Supports The Operational Triads

### Triad 1: Product, Architecture And Execution

Traceability turns product intent into architecture constraints and then into executable work. Product defines the user promise and clinical limits. Architecture defines the boundaries, modules and risk controls. Execution converts those into scenarios, tests and review checkpoints.

### Triad 2: Builder, Reviewer And Tester

Traceability gives each feature a shared checklist. Builders implement only linked requirements. Reviewers check whether risks were actually addressed. Testers verify the mapped scenarios and record which coverage is real, partial or still planned.

### Triad 3: Explorer, Planner And Implementer

Traceability keeps complex work ordered. Explorer maps current artifacts and gaps. Planner converts gaps into scoped tasks. Implementer works from a bounded requirement set with known risks, scenarios and acceptance evidence.

## Handoff To Future Work

The next implementation-neutral step is to create a traceability matrix artifact that lists existing specs, risks, scenarios and checks without changing product code.

Recommended future output:

- `docs/operations/traceability-matrix.md`
- `docs/operations/traceability-gaps.md`
- `tests/traceability/README.md`

These files should remain governance artifacts until the project has package tooling available for real TypeScript tests.

## Risks

| Risk | Mitigation |
| --- | --- |
| Traceability becomes bureaucracy without test impact | Require every high-risk item to link to a scenario and a current or planned test. |
| Scenario IDs drift from specs | Use stable IDs and update trace links in the same feature task. |
| Clinical safety rules are duplicated inconsistently | Treat `docs/clinical/` and clinical acceptance docs as the source of safety vocabulary. |
| Static checks are mistaken for product readiness | Mark evidence as `static`, `scenario-contract`, `unit`, `integration`, `e2e` or `manual-review`. |
| Sensitive data appears in trace artifacts | Use synthetic scenario IDs and normalized risk tags, never raw clinical text or patient data. |

## Handoff Message

Do not implement product behavior in Fase 1.7. Use this phase to make the work auditable, reviewable and safer before the next build phase.
