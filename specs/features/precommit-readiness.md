# Feature Spec - Pre-Commit Readiness

## Summary

Define how QuickVet Pro prepares for its first formal repository checkpoint without implementing product behavior or connecting external services.

This is a governance and release-readiness feature. It does not stage files, create commits, configure Git identity, install dependencies, add runtime tests or change product code.

## Users

- Architect agents planning checkpoint readiness.
- Explorer agents mapping repository state.
- Reviewer agents checking scope before commit.
- Tester agents summarizing available evidence.
- Security reviewers checking secrets, LGPD and sensitive-data risk.
- Clinical safety reviewers confirming veterinary safety governance.
- Docs writers preparing checkpoint reports.

## Problem

The project has accumulated a strong foundation, but the first commit must be deliberate.

Two risks need to be controlled:

1. committing without a real user-approved Git identity;
2. treating static governance checks as proof of runtime product behavior.

The project also has missing package tooling, so the first checkpoint must be honest about what has and has not been verified.

## Goals

- Define readiness criteria for the first commit checkpoint.
- Keep Git identity under user control.
- Make known local blockers explicit.
- Separate foundation/governance evidence from runtime evidence.
- Prevent accidental staging of secrets, real clinical data or generated artifacts.
- Preserve the no-product-implementation boundary.
- Prepare a clean handoff to future tooling and test tasks.

## Non-Goals

- No product implementation.
- No WhatsApp, Mercado Pago, auth, storage, database, LLM, RAG or vector DB integration.
- No landing page, app UI, backend service or provider setup.
- No dependency installation.
- No TypeScript compiler or test runner setup.
- No staging or commit creation.
- No invented Git identity.
- No use of real tutor, animal, phone, CRMV, RA, clinical document, image, audio, PDF, exam or patient data.

## Known Blockers

| Blocker | Current Effect |
| --- | --- |
| Git `user.name` missing | Commit author identity is not ready. |
| Git `user.email` missing | Commit author email is not ready. |
| `npm` missing | Dependency install and package scripts are blocked. |
| `tsc` missing | TypeScript compile/typecheck is blocked. |
| Runtime tests not configured | Evidence remains static/scenario-contract based. |
| Many untracked files | File scope needs explicit review before staging. |

## Git Identity Policy

The assistant and subagents must not invent or guess the commit author.

Allowed actions:

- detect whether Git identity exists;
- report the missing identity as a blocker;
- provide commands the user can run or run them only after the user gives exact values;
- re-check identity after configuration.

Disallowed actions:

- using placeholder names;
- using assistant identity;
- using machine or folder names;
- guessing email addresses;
- committing before the user explicitly approves.

## Readiness Checks

Before first commit, confirm:

1. Git identity is configured by the user.
2. Available static checks pass.
3. Tooling readiness blockers are reported.
4. Untracked file categories are understood.
5. Secrets and sensitive-data review has no blocking findings.
6. Clinical safety governance is present.
7. LGPD, audit and tenant isolation governance is present.
8. Documentation states what is not implemented yet.
9. The user approves staging and commit.

## Sensitive Data Rules

The first checkpoint must not include:

- real tutor names, phone numbers, emails or addresses;
- real animal records, exams, laudos, images, audios or PDFs;
- real CRMV, RA or institutional proofs;
- API keys, tokens, private keys, webhook secrets or database URLs;
- raw clinical conversation logs;
- production dumps or provider exports.

Synthetic examples are allowed only when clearly fictional and not reusable as real credentials or patient data.

## Evidence Boundaries

| Evidence Type | Status For First Checkpoint |
| --- | --- |
| Docs and specs | Allowed and expected. |
| AGENTS governance | Allowed and expected. |
| Static checks | Allowed as governance validation. |
| Scenario contracts | Allowed as planned behavior evidence. |
| Traceability matrices | Allowed as risk-to-evidence mapping. |
| Tooling readiness diagnostics | Allowed even when status is `BLOCKED`. |
| TypeScript compile | Blocked until tooling exists. |
| Runtime tests | Blocked until package/test setup exists. |
| Provider integration tests | Blocked until provider contracts and harnesses are approved. |

## Acceptance Criteria

1. The phase documents first-checkpoint objective and scope.
2. Known blockers include Git identity, `npm` and `tsc`.
3. The Git identity policy forbids invented identities.
4. The feature separates static evidence from runtime evidence.
5. Sensitive-data and secret risks are called out.
6. Product implementation and external integrations remain out of scope.
7. The first commit requires explicit user approval.
8. Future agents have a clear handoff for inventory, review and checkpoint reporting.

## Future Handoff

After this feature is accepted, future threads should execute in this order:

1. Explorer: inventory repository status and untracked file categories.
2. Security Reviewer: check secrets and sensitive-data exposure.
3. Tester: run available checks and document blocked runtime evidence.
4. Reviewer: summarize whether the checkpoint is ready.
5. Builder/Release: only after explicit user approval, stage and commit the selected files.

This spec does not approve the commit. It defines the gate before the commit can be safely requested.
