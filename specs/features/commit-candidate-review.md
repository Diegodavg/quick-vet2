# Feature Spec - Commit Candidate Review

## Summary

Define how QuickVet Pro prepares a Commit Candidate Review Pack before the first repository commit.

This feature is governance-only. It does not create a commit, stage files, configure Git identity, install dependencies, add product behavior or connect external APIs.

## Users

- Architect agents coordinating release readiness.
- Explorer agents mapping repository state.
- Security reviewers checking secrets and sensitive data.
- Clinical safety reviewers checking veterinary safety boundaries.
- Tester agents summarizing available evidence.
- Reviewer agents producing go/no-go recommendations.
- Docs writers preparing the final review pack.
- The project owner deciding whether to configure Git identity and approve the first commit.

## Problem

The project has a large foundation ready for review, but a first commit should not be created blindly.

The current repository has known environment blockers and many untracked files. Without a structured review pack, the team risks:

- committing with missing or incorrect Git identity;
- staging files that were not intentionally reviewed;
- treating static checks as runtime proof;
- missing secret, LGPD or real clinical-data exposure;
- blurring the line between foundation artifacts and product implementation.

## Goals

- Create a structured review gate before the first commit.
- Make current blockers explicit.
- Keep Git identity and commit approval under user control.
- Inventory commit candidate files by category.
- Separate static evidence, scenario evidence and runtime evidence.
- Require a secret and sensitive-data review before staging.
- Require clinical safety governance review before staging.
- Prepare a clean handoff to a future commit task after user action.

## Non-Goals

- No commit creation.
- No file staging.
- No Git identity configuration.
- No dependency installation.
- No package manager or lockfile changes.
- No TypeScript runtime test setup.
- No product implementation.
- No WhatsApp, Mercado Pago, auth, storage, database, LLM, RAG, embeddings or vector DB integration.
- No use of real tutor, animal, patient, phone, CRMV, RA, institutional proof, clinical file, image, audio, PDF, exam, laudo or WhatsApp conversation data.

## Known Blockers

| Blocker | Effect On Commit Candidate |
| --- | --- |
| Git `user.name` missing | Commit must remain blocked until user configures or supplies author name. |
| Git `user.email` missing | Commit must remain blocked until user configures or supplies author email. |
| `npm` missing | Package scripts, dependency install and normal Node workflow cannot be trusted yet. |
| `tsc` missing | TypeScript typecheck cannot be used as evidence yet. |
| Runtime test harness missing | Tests are planned, not executable runtime proof. |
| Many untracked files | Candidate scope must be inventoried before staging. |

## Review Pack Contents

The Commit Candidate Review Pack should include:

1. candidate file inventory grouped by folder and purpose;
2. files intentionally excluded from commit, if any;
3. available check results;
4. blocked checks and why they are blocked;
5. secret and sensitive-data findings;
6. clinical safety readiness findings;
7. LGPD, audit and tenant isolation readiness findings;
8. evidence-level summary;
9. residual risks;
10. exact user actions needed before staging and commit.

## Required Threads

| Thread | Responsibility |
| --- | --- |
| Architect/Planner | Define review model, scope, blockers and handoff. |
| Explorer | Produce read-only inventory and evidence map. |
| Security Reviewer | Review secrets, forbidden files, real clinical data and LGPD risks. |
| Clinical Safety Reviewer | Review escalation, diagnostic limits, prescription limits and profile boundaries. |
| Tester | Run available checks and summarize blocked runtime evidence. |
| Reviewer | Produce go/no-go recommendation before user approval. |
| Docs Writer | Produce the final pack report. |

## Acceptance Criteria

1. The review pack is created before any commit action.
2. The pack lists current blockers, including Git identity and missing tooling.
3. The pack lists candidate files by category.
4. The pack reports available static, scenario, traceability and readiness checks.
5. The pack clearly states that compile, lint, build and runtime tests are blocked until tooling exists.
6. The pack includes secret and sensitive-data review findings.
7. The pack includes clinical safety governance review findings.
8. The pack confirms that no real clinical data, secrets or provider credentials are approved for commit.
9. The pack keeps user approval as a hard gate before staging and commit.
10. The pack does not implement product behavior or connect external services.

## Commit Approval Gate

A future commit task may proceed only when:

1. Git `user.name` is configured by the user or explicitly supplied by the user;
2. Git `user.email` is configured by the user or explicitly supplied by the user;
3. the candidate file inventory has been reviewed;
4. secret and sensitive-data findings have no blockers;
5. clinical safety and LGPD risks are documented;
6. available checks are rerun and results are attached;
7. blocked runtime evidence is disclosed;
8. the user explicitly approves staging and commit.

## Evidence Boundaries

| Evidence Type | Allowed In Review Pack | Interpretation |
| --- | --- | --- |
| Docs and specs | Yes | Shows foundation and policy readiness. |
| AGENTS files | Yes | Shows agent governance and module ownership. |
| Static checks | Yes | Shows repository contract readiness. |
| Scenario contracts | Yes | Shows expected behavior model. |
| Traceability matrices | Yes | Shows feature-risk-evidence mapping. |
| Tooling diagnostics | Yes | Shows environment readiness or blockers. |
| TypeScript compile | Not yet | Blocked until package tooling exists. |
| Runtime tests | Not yet | Blocked until harness and dependencies exist. |
| Integration tests | Not yet | Blocked until providers and local services exist. |

## Security And Clinical Constraints

The review pack must reject:

- API keys, tokens, webhook secrets, private keys and database URLs;
- `.env` files with real values;
- production dumps, provider exports and generated credentials;
- real tutor, animal, phone, CRMV, RA or institutional data;
- real PDFs, exams, laudos, images, audios or WhatsApp transcripts;
- logs containing raw clinical text or sensitive identifiers.

Clinical safety review must confirm that the foundation still preserves:

- immediate escalation for emergency signs;
- no definitive diagnosis by the assistant;
- no autonomous prescription;
- profile-specific limits for veterinarians, students and attendants;
- disclaimers and compliance review for clinical responses;
- RAG evidence/source labeling expectations.

## Future Handoff

After this feature is accepted, the next execution should produce the actual review pack report. That report should not commit. It should prepare the user to decide whether to:

1. configure Git identity;
2. repair Node/npm/TypeScript tooling;
3. approve the candidate file set;
4. request the first commit as a separate explicit action.
