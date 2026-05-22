# Post-Phase 8 Report - Audit Worker Contract

Date: 2026-05-21
Owner: Codex Builder + Explorer/Reviewer
Status: completed as provider-free contract

## Scope

Prepared the audit worker boundary for future queue processing, retry and
dead-letter decisions. This milestone did not connect Redis, BullMQ,
PostgreSQL, Prisma, storage, external APIs, WhatsApp, AI/RAG, real credentials,
real clinical data or production traffic.

## Delivered

- Added a provider-free audit worker contract.
- Added unit coverage for outbox readiness, worker/dequeue interface,
  safe-log metadata, enqueue/server timestamps, stale window, lease plan,
  attempt validation, duplicate/retry/dead-letter plans, stale job
  revalidation, tenant/correlation requirements, unsafe inputs and provider/
  runtime blocks.
- Updated architecture decisions with ADR-0060.
- Updated acceptance and integration test planning for future worker behavior.

## Safety Position

- Worker execution remains disabled.
- Queue dequeue and ack remain disabled.
- Redis/BullMQ remain disabled.
- Stale jobs block before dequeue ack or side effects.
- Real customer data remains disabled.
- Future workers must revalidate tenant, organization, membership,
  billing/trial and clinical access before side effects.
- Raw payloads, raw provider references, clinical content, PII and credentials
  block worker readiness.
- Cost, credentials, real data or production traffic require user approval.

## Validation

Validation completed for this milestone:

- `npm run typecheck`
- `npm run lint`
- `npm run test:unit`
- `npm run check:ui`
- `npm run check`
- `npm run build`
- Local smoke check: `GET http://127.0.0.1:3001/security` returned 200.

## Remaining Risks

- A real worker still needs queue provider choice, leases, ack semantics,
  retry scheduler, dead-letter storage, idempotent transactions,
  observability, alerting and operational runbooks.
- Future worker implementation must prove stale jobs fail closed when
  organization, membership, billing/trial or clinical access changes.
- Production queue/provider choices still require cost/credential approval and
  legal/LGPD review.

## Next Recommended Step

Implement a provider-free audit delivery recovery contract so manual replay,
dead-letter review and incident handling can be evaluated before production
queue infrastructure is enabled.
