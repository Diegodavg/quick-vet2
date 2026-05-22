# Post Phase 8 - Audit Incident Evidence Packet Contract

Date: 2026-05-22
Owner: Codex Builder / Security Reviewer / Audit Reviewer
Status: implemented as provider-free contract

## Scope

This milestone adds a provider-free contract for audit incident evidence packet
planning. It prepares only a minimized, redacted internal handoff plan after an
incident timeline is ready. It does not create evidence files, PDFs, storage
objects, tickets, incident records, customer notifications, provider calls,
database reads/writes, audit store queries, WhatsApp messages, billing/trial
mutations, clinical processing, AI calls or RAG calls.

## Threads and agents

- Codex Builder: implemented the contract, tests and documentation updates.
- Explorer/Reviewer sidecar: reviewed the previous audit incident timeline
  pattern and recommended strict readiness gates, blocked side effects and test
  coverage for the new evidence packet contract.

## Files changed

- `src/modules/audit/audit-incident-evidence-packet-contract.ts`
- `src/modules/audit/index.ts`
- `tests/unit/audit-incident-evidence-packet-contract.test.ts`
- `docs/architecture/decisions.md`
- `specs/acceptance/audit-trial-invariants-acceptance.md`
- `tests/integration/provider-boundaries.test-plan.md`
- `tests/integration/security-tenant-audit.test-plan.md`
- `docs/operations/post-phase-8-audit-incident-evidence-packet-contract-report.md`

## Contract behavior

- Accepts only `AuditIncidentTimelineContractResult` with
  `timelineContractReady === true` and `timelineDisposition ===
  "redacted_timeline_ready"`.
- Produces only a safe plan candidate with redacted summaries, source manifest
  codes, redacted finding codes, redacted evidence index, tenant-scoped hashes,
  counts and policy flags.
- Requires reviewer permission, tenant scope, time-scoped support grant,
  justification, incident/timeline/packet correlations, idempotency, same-tenant
  resource confirmation, bounded scope, recipient role and handoff purpose.
- Requires no raw files, no exports, retention policy, access policy,
  append-only follow-up, security/LGPD/clinical/provider/billing assessments and
  specialist reviewers for handoff-specific packet actions.
- Blocks raw payloads, raw clinical data, raw provider references, PII,
  credentials, Redis, BullMQ, queues, database, Prisma, audit store, storage,
  external APIs, providers, WhatsApp, billing, trial, clinical processing,
  AI/RAG, ticketing, incident record writes, exports, notifications and
  remediation.
- Returns `must_ask_user` for cost, credentials, real data, production,
  external notification or legal/clinical approval.

## Validation

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run test:unit`: passed, 505 tests.
- `npm run check:ui`: passed, 158 assertions.
- `npm run check`: passed. Tooling warnings remain non-blocking for missing
  `pnpm`/`yarn` and documented sensitive marker references.
- `npm run build`: passed.
- Smoke route `/security`: passed at `http://127.0.0.1:3001/security`.

## Risks

- This is still a contract and test layer. It does not provide a real support,
  DPO, legal or incident response workflow.
- Evidence packet exports remain intentionally blocked until there is an
  approved storage/export provider, access model, retention policy and legal
  review.
- Real incident handling still needs approved operational procedures before
  customer, provider, DPO, legal or clinical communications.

## Next recommended step

Add the next provider-free operational contract for incident closure and
postmortem approval, preserving the same no-provider, no-export and no-real-data
boundaries until the user approves external tooling.
