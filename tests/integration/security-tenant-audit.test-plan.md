# Integration Test Plan - Security, Tenant, Audit And Trial

Date: 2026-05-19
Owner: F1.7 security-reviewer
Status: test plan only

## Purpose

Define future integration coverage for LGPD, audit minimization, tenant isolation and billing/trial gates. This plan turns `docs/architecture/security-test-matrix.md` into implementable checks once backend services, database, providers and test tooling exist.

## Out Of Scope For This Thread

- No product implementation.
- No Prisma migrations.
- No provider calls.
- No Mercado Pago, WhatsApp, storage, queue, AI, RAG or auth provider integration.
- No real personal, clinical, payment or patient data.

## Required Fake Fixtures

Future tests must use deterministic fake fixtures only:

- `org_alpha`, `org_beta`, `org_suspended`;
- `user_owner_alpha`, `user_admin_alpha`, `user_vet_alpha`, `user_attendant_alpha`, `user_student_alpha`, `user_viewer_alpha`;
- trial accounts for active, expired-by-days, at-29-messages, at-30-messages and billing-blocked states;
- fake files, provider event ids, subscription ids and message ids with no real patient data;
- fake correlation ids for every request.

## Shared Assertions

Every test in this plan must assert:

- tenant scope is derived server-side;
- denied responses do not confirm foreign tenant/resource existence;
- audit events are written only with allowed metadata;
- logs contain no raw clinical content, prompt, media, PDF, provider payload, token, cookie, secret, card data, full CRMV, full RA, full phone or full email;
- sensitive actions fail closed when audit cannot be written or queued durably;
- clinical, RAG, file and medication processing are not invoked after access/trial/billing denial.

## Test Cases

| ID | Matrix IDs | Scenario Sources | Test Intent | Expected Result | Audit/Log Assertions |
| --- | --- | --- | --- | --- | --- |
| STAI-001 | SEC-MAT-001 | Future consent gate | Attempt upload or clinical interaction before accepting terms/privacy. | Request is denied before sensitive processing. | Audit stores consent/terms reason only; no clinical text or file content. |
| STAI-002 | SEC-MAT-002 | AGE-015, AGE-019, TIE-001 | Send a tenant-scoped request with forged `organizationId` in body. | Server uses session/membership tenant and ignores forged body value. | Audit uses server-derived `organization_id`. |
| STAI-003 | SEC-MAT-003 | AGE-016, AGE-017, TIE-007, TIE-008 | Tenant A user requests tenant B resource. | Generic denial; no tenant B details in response. | Audit under tenant A when known; no tenant B name/count/existence leak. |
| STAI-004 | SEC-MAT-004 | TIE-016 | Try to write tenant-scoped audit event without `organizationId`. | Audit service rejects write or rolls back sensitive action. | A minimized security event is created only if safe. |
| STAI-005 | SEC-MAT-005 | AGE-009, AGE-020, TIE-016 | Send metadata containing forbidden fields to audit builder. | Metadata is rejected or stripped by allow-list policy. | Persisted audit contains only approved keys. |
| STAI-006 | SEC-MAT-006 | LAG-001 to LAG-007, AGE-001 to AGE-008, AGE-020 | Attempt local/mock auth in production-like runtime. | Fixture/session cannot be loaded. | Log has runtime category and reason code only. |
| STAI-007 | SEC-MAT-006 | AGE-009 to AGE-018 | Missing, anonymous, expired, revoked and inactive membership sessions. | All fail closed before tenant data access. | Audit/log has denial code and correlation id only. |
| STAI-008 | SEC-MAT-007 | CAP-001 to CAP-014, CLIN-ACCESS-001 to CLIN-ACCESS-012, TIE-015 | Owner/admin with non-veterinarian clinical profile requests advanced clinical support. | Operational permission does not grant veterinarian-level clinical authority. | Audit stores role/profile/status, not clinical narrative. |
| STAI-009 | SEC-MAT-008 | Future trial scenarios | Count user text, audio, image, PDF, file and explicit assistant action. | Each valid user-originated interaction counts once. | Audit includes usage kind, counted, quantity and before/after count. |
| STAI-010 | SEC-MAT-008 | Future trial scenarios | Process assistant reply, system onboarding, warning, delivery receipt and invalid webhook. | None increment `messagesConsumed`. | Audit marks not-counted reason without raw payload. |
| STAI-011 | SEC-MAT-009 | Future trial scenarios | Replay same provider message/file/action id. | Only one usage event and one counter increment. | Duplicate audit uses `idempotency_key_hash` and `duplicate=true`. |
| STAI-012 | SEC-MAT-010 | Future trial scenarios | Trial expired by days sends clinical request. | Clinical request blocked before AI/RAG/file/medication work. | Audit reason is `trial_expired_by_days`; no prompt or clinical answer logged. |
| STAI-013 | SEC-MAT-010 | Future trial scenarios | Organization at 29 messages sends one valid message and then another. | First may finish once and sets count to 30; next is blocked. | Count transition and later denial are audited separately. |
| STAI-014 | SEC-MAT-011 | Future billing scenarios | Mercado Pago webhook with invalid signature or unknown subscription. | Billing status unchanged and no access is reactivated. | Audit stores provider/reason/correlation only, no raw payload. |
| STAI-015 | SEC-MAT-011 | Future billing scenarios | Replay valid payment webhook. | Subscription update is idempotent and credits/access are not duplicated. | Audit marks duplicate/stale provider event safely. |
| STAI-016 | SEC-MAT-012 | Future file scenarios | Tenant A attempts to download tenant B file. | Download denied with generic response. | Audit has actor tenant and resource family only; no file content. |
| STAI-017 | SEC-MAT-012, SEC-MAT-013 | Future file/RAG scenarios | Delete clinical file with chunks/embeddings. | Source, previews, chunks, embeddings and caches are removed or invalidated. | Audit records deletion outcome and resource ids only. |
| STAI-018 | SEC-MAT-013 | Future RAG scenarios | Tenant A RAG query could match tenant B private chunk. | Retrieval filters by tenant/collection and returns no tenant B data. | Retrieval denial/attempt logs source type and collection scope only. |
| STAI-019 | SEC-MAT-014 | Future WhatsApp scenarios | Invalid WhatsApp signature or unknown channel. | Event rejected before message parsing, trial counting or clinical response. | Log stores provider, route family, reason and correlation id only. |
| STAI-020 | SEC-MAT-014, SEC-MAT-009 | Future WhatsApp scenarios | Duplicate WhatsApp inbound event. | No duplicate processing, trial count or response. | Duplicate audit contains provider message id/hash only. |
| STAI-021 | SEC-MAT-015 | Future admin scenarios | Support user opens tenant audit without justification. | Access denied. | Audit of denial has actor, tenant target family and reason only. |
| STAI-022 | SEC-MAT-015 | Future admin scenarios | Authorized support access with justification and time scope. | Access allowed only inside tenant/time scope and audited. | Audit records justification code, not raw clinical data viewed. |
| STAI-023 | SEC-MAT-016 | Future incident scenarios | Correlate invalid webhook, denial and security alert. | Events can be traced by `correlation_id` without sensitive payloads. | No raw provider payload, prompt, token or clinical text in logs. |
| STAI-024 | SEC-MAT-017 | Future reconciliation scenarios | `messagesConsumed` lower than counted event sum. | Access uses stricter event-derived count until corrected. | Reconciliation audit has expected/actual/before/after counts only. |
| STAI-025 | SEC-MAT-017 | Future manual adjustment scenarios | Manual negative adjustment after trial expired by days. | Clinical access stays blocked unless separate approved policy allows reactivation. | Audit includes actor, reason code, before/after count and no clinical content. |
| STAI-026 | SEC-MAT-018 | Future queue scenarios | Worker receives stale job after membership removed or org suspended. | Worker revalidates tenant context and fails closed. | Job log has job id, organization id, outcome and correlation id only. |
| STAI-027 | SEC-MAT-018 | Future audit outbox scenarios | Audit append is ready but outbox lacks retry, dead-letter or fail-closed policy. | Outbox planning is rejected before Redis/BullMQ/database work. | Audit/outbox decision has reason code only and no raw payload. |
| STAI-028 | SEC-MAT-018 | Future audit outbox scenarios | Outbox input includes raw provider job id, clinical text, PII or credential. | Outbox planning is rejected. | Serialized decision omits unsafe values and uses hashes/codes only. |
| STAI-029 | SEC-MAT-018 | Future audit worker scenarios | Audit worker receives stale job after org suspended, membership removed, trial expired or profile access changed. | Worker planning fails closed before dequeue/ack/side effects. | Worker decision has reason code and correlation only; no raw job payload. |
| STAI-030 | SEC-MAT-018 | Future audit worker scenarios | Worker input requests Redis/BullMQ dequeue, queue ack, WhatsApp send or AI/RAG call in provider-free mode. | Worker planning is blocked. | No provider call, job ack, message, AI/RAG, database or storage action occurs. |
| STAI-031 | SEC-MAT-018 | Future audit recovery scenarios | Reviewer tries to replay dead-letter without permission, tenant scope or justification. | Recovery planning is rejected. | No replay, no queue job and no raw dead-letter payload. |
| STAI-032 | SEC-MAT-018 | Future audit recovery scenarios | Manual replay requests WhatsApp, billing, trial, clinical processing or AI/RAG side effect. | Recovery planning is rejected. | Audit-only replay invariant is preserved. |
| STAI-033 | SEC-MAT-018 | Future audit incident scenarios | Reviewer tries incident review without permission, tenant scope, time-scoped support grant, justification, bounded affected scope or correlation. | Incident planning is rejected. | No ticket, incident record, notification, provider call or raw payload exposure. |
| STAI-034 | SEC-MAT-018 | Future audit incident scenarios | Incident review detects LGPD, clinical safety, cross-tenant or provider-boundary signal without matching assessment plan or specialist reviewer. | Incident planning is rejected. | No foreign tenant existence or clinical content is confirmed. |
| STAI-035 | SEC-MAT-018 | Future audit incident scenarios | Incident review requests customer/DPO/legal notification, legal approval, clinical approval, cost, credentials, real data or production traffic. | Contract returns must-ask-user. | No external communication or production action occurs. |
| STAI-036 | SEC-MAT-018 | Future audit timeline scenarios | Reviewer tries timeline planning without timeline review disposition, permission, tenant scope, support grant, justification, correlation, idempotency or same-tenant resource confirmation. | Timeline planning is rejected. | No audit store query, DB read, export, ticket, notification or raw payload exposure. |
| STAI-037 | SEC-MAT-018 | Future audit timeline scenarios | Timeline entries are missing, untrusted, unordered, unredacted, too many, cross-tenant ambiguous or lack gap/clock/sequence policy. | Timeline planning is rejected. | No clinical text, provider payload, foreign tenant detail or PII appears in output. |
| STAI-038 | SEC-MAT-018 | Future audit timeline scenarios | Timeline planning requests audit store query, database read, export, provider runtime, WhatsApp, billing, trial, AI/RAG, clinical processing or remediation. | Timeline planning is rejected. | Timeline remains metadata-only and side-effect-free. |
| STAI-039 | SEC-MAT-018 | Future audit evidence packet scenarios | Reviewer tries evidence packet planning without redacted timeline, permission, tenant scope, support grant, justification, correlations, idempotency, same-tenant resource confirmation or bounded handoff purpose. | Evidence packet planning is rejected. | No file, PDF, export, ticket, notification, audit store query or raw payload exposure. |
| STAI-040 | SEC-MAT-018 | Future audit evidence packet scenarios | Evidence packet includes raw file, clinical text, provider id, PII, credential, unbounded item count or missing retention/access policy. | Evidence packet planning is rejected. | Serialized output omits unsafe values and contains only codes, counts and tenant-scoped hashes. |
| STAI-041 | SEC-MAT-018 | Future audit evidence packet scenarios | Evidence packet handoff for security, LGPD, clinical safety, provider boundary or billing lacks the matching specialist reviewer. | Evidence packet planning is rejected. | No external handoff or customer/provider/legal communication occurs. |

## Minimum Implementation Order

1. Implement audit metadata allow-list and tenant-scoped audit validator.
2. Implement auth/session and tenant context resolver tests.
3. Implement trial usage/idempotency tests before WhatsApp provider work.
4. Implement billing webhook authenticity/idempotency tests before Mercado Pago production use.
5. Implement file/storage and RAG tenant isolation tests before enabling uploads or private RAG.
6. Implement admin/support audit tests before any cross-tenant support tooling.

## Exit Criteria For Future Implementation

The future integration suite is acceptable only when:

1. all STAI cases relevant to the feature under development pass;
2. each sensitive denial writes a minimized audit event or fails with documented recovery behavior;
3. log capture assertions prove forbidden fields are absent;
4. tenant B data never appears in tenant A responses, logs, audit reads, RAG output or billing/trial state;
5. trial and billing denial happens before AI, RAG, file parsing or medication tools;
6. risks not covered by automation are explicitly listed in the task final report.

## Pending Risks

- No live integration harness exists yet.
- No database transaction strategy is selected for trial counter race conditions.
- No provider signature verification code exists for WhatsApp or Mercado Pago.
- No final auth provider is selected.
- No RLS/PostgreSQL enforcement decision exists yet for tenant-critical tables.
- No DPO/encarregado, incident communication or legal review workflow is finalized.
