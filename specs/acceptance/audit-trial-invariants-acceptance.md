# Acceptance Criteria - Audit And Trial Invariants

Date: 2026-05-19
Owner: F1.4-D Persistence Risk Builder
Status: acceptance draft for future implementation

## Scope

These criteria define the expected behavior for audit tenant scope and trial usage invariants. They do not authorize schema migrations, provider integrations, real patient data, production billing or runnable tests in this thread.

## Audit organization optionality

- Given a failed login before tenant resolution, when the audit event is written, then `organizationId` may be null and metadata contains no token, cookie, password or raw provider payload.
- Given an invalid webhook before tenant mapping, when the audit event is written, then `organizationId` may be null only if no tenant can be derived and no tenant data is touched.
- Given any event that reads, writes, mutates, denies or exposes tenant data, when the audit event is written, then `organizationId` is required.
- Given a tenant-scoped event without `organizationId`, when the audit service validates the event, then the write is rejected or the business action is rolled back.
- Given a target resource with tenant scope, when `AuditLog.organizationId` does not match the target tenant, then the write is rejected and a minimized security event is created if safe.

## Tenant-scoped audit behavior

- Given role, membership, profile validation, trial, billing, file, WhatsApp, AI, RAG, clinical safety or admin actions, when they occur, then a tenant-scoped audit event is created.
- Given a cross-tenant access attempt from an actor in tenant A against tenant B, when it is blocked, then the audit event is recorded under tenant A when tenant A is known and does not expose tenant B details.
- Given an actor with no resolved tenant attempts to access a tenant resource, when it is blocked, then the audit event is global security metadata only and does not confirm the foreign tenant exists.
- Given an audit dashboard for tenant A, when events are listed, then tenant B events, counts and target details are not returned.
- Given support or platform admin access to tenant audit data, when it is allowed in a future implementation, then it requires permission, justification, tenant scope and its own audit event.

## Audit minimization

- Given any audit write, when metadata is stored, then it uses an allow-listed redacted shape.
- Given clinical text, prompt text, tool traces, images, audio, PDFs, exam contents, laudos, validation documents, payment details, tokens, cookies, secrets or raw provider payloads, when audit metadata is built, then those values are excluded.
- Given a clinical safety event, when audit metadata is stored, then it uses trigger codes, risk class and correlation id rather than raw case description.
- Given a billing webhook event, when audit metadata is stored, then it uses provider name, provider event id, status and duplicate/stale flags only.
- Given an audit write failure for a sensitive action, when the action cannot be audited or queued durably, then the action fails closed unless a documented recovery policy applies.
- Given an audit repository append is prepared before real persistence exists, when the contract is evaluated, then it requires audit policy approval, append-only event draft, repository interface declaration, idempotency, redacted metadata and no provider, database, Prisma, storage, queue, cost, real data or production traffic.
- Given raw payload, raw provider references, clinical content, PII or credentials are present in the append repository input, when the contract is evaluated, then append is blocked and the serialized decision does not echo those unsafe values.
- Given a future tenant-scoped append requests tenant enforcement, when the event is global pre-tenant or lacks server tenant scope, then append is blocked before persistence.
- Given an audit outbox is prepared before Redis/BullMQ exists, when the contract is evaluated, then it requires append readiness, outbox interface, delivery policy, explicit disposition, bounded retry, dead-letter, fail-closed behavior, worker revalidation, idempotency hash, redacted metadata and no provider, queue, database, Prisma, storage, cost, real data or production traffic.
- Given an outbox envelope is a duplicate, retry or dead-letter plan, when the provider-free contract is evaluated, then it records only `duplicate_ignored`, `retry_scheduled` or `dead_letter_planned` disposition without publishing a job or storing raw payload.
- Given sensitive audit delivery cannot be appended or durably queued in the future implementation, when no documented recovery policy applies, then the sensitive action fails closed instead of continuing silently.
- Given a future outbox worker processes a stale job, when membership, organization, billing or clinical access changed after enqueue, then the worker revalidates current server state before clinical, RAG, WhatsApp, file or billing side effects.
- Given an audit worker is prepared before Redis/BullMQ exists, when the contract is evaluated, then it requires outbox readiness, worker interface, dequeue contract, safe log metadata, enqueue timestamp, server now timestamp, bounded max staleness, lease/lock plan, idempotency hash, valid attempt, tenant/correlation requirements and no provider, queue, database, Prisma, storage, external API, WhatsApp, AI/RAG, cost, real data or production traffic.
- Given a future worker receives a job older than the allowed stale window, when the provider-free contract is evaluated, then the worker blocks before dequeue ack or side effects and requires retry/dead-letter/revalidation policy.
- Given a future worker sees duplicate, retry or dead-letter disposition, when the provider-free contract is evaluated, then it returns `duplicate_ignored`, `retry_planned` or `dead_letter_planned` without dequeueing, acknowledging or executing a real job.
- Given dead-letter recovery is planned, when the provider-free contract is evaluated, then it requires reviewer permission, tenant scope, current state revalidation, same-tenant resource confirmation, coded justification, original and recovery correlation, idempotency hashes, bounded replay attempts and manual review policy.
- Given manual replay is requested, when the provider-free contract is evaluated, then replay is audit-delivery-only and cannot duplicate trial usage, billing mutation, WhatsApp send, clinical processing, AI/RAG or file side effects.
- Given incident or reconciliation review is requested, when the provider-free contract is evaluated, then it returns a review plan only and never exposes raw dead-letter payload, provider payload or clinical content.
- Given recovery input contains raw payload, clinical content, provider references, PII or credentials, when the contract is evaluated, then recovery is blocked and serialized output omits unsafe values.
- Given incident review is planned from recovery, when the provider-free contract is evaluated, then it requires recovery `incident_review_ready`, reviewer permission, tenant scope, time-scoped support grant, coded justification, correlations, idempotency, redacted current-state snapshot, same-tenant resource confirmation, bounded affected scope and valid timeline window.
- Given incident review includes LGPD, clinical safety, cross-tenant or provider-boundary signals, when the provider-free contract is evaluated, then it requires the matching assessment plan and specialist reviewer without confirming foreign tenant details or exposing clinical content.
- Given incident review requests ticket creation, incident record write, customer notification, remediation, WhatsApp, billing, trial, clinical processing, AI/RAG or provider runtime, when the contract is evaluated, then the plan is blocked before side effects.
- Given incident review would require customer/DPO/legal/provider notification, legal approval, clinical approval, cost, credentials, real data or production traffic, when the contract is evaluated, then it returns `must_ask_user`.
- Given incident timeline planning starts, when the provider-free contract is evaluated, then it requires incident review `timeline_review_ready`, reviewer permission, tenant scope, time-scoped support grant, coded justification, correlation, idempotency, same-tenant resource confirmation and a bounded timeline window.
- Given timeline entries are prepared, when the provider-free contract is evaluated, then entries must be redacted, count-bounded, deterministically ordered, trusted, tenant-continuous, correlation-continuous and limited to approved event families.
- Given timeline planning detects gaps, clock skew, sequence ambiguity, cross-tenant risk, clinical safety risk or LGPD risk, when the provider-free contract is evaluated, then it returns only review plans and never queries audit storage or exposes raw payloads.
- Given timeline planning requests database read, audit store query, export, ticket, incident record, customer notification, remediation, WhatsApp, billing, trial, clinical processing, AI/RAG or provider runtime, when the contract is evaluated, then it is blocked before side effects.
- Given evidence packet planning starts, when the provider-free contract is evaluated, then it requires timeline `redacted_timeline_ready`, reviewer permission, tenant scope, time-scoped support grant, coded justification, incident/timeline/packet correlations, idempotency, same-tenant resource confirmation, bounded packet scope, recipient role, handoff purpose, review window and item count.
- Given an evidence packet is prepared, when the provider-free contract is evaluated, then it may contain only redacted timeline and incident summaries, source manifest codes, redacted finding codes, redacted evidence index, tenant-scoped hashes, counts and safe metadata.
- Given evidence packet planning is for security, LGPD, clinical safety, provider boundary or billing/trial handoff, when the provider-free contract is evaluated, then the matching specialist reviewer is required before the handoff plan is ready.
- Given evidence packet planning requests database read, audit store query, storage write, raw file attachment, file/PDF/evidence export, ticket, incident record, customer notification, remediation, WhatsApp, billing, trial, clinical processing, AI/RAG or provider runtime, when the contract is evaluated, then it is blocked before side effects.
- Given evidence packet planning would require customer/DPO/legal/provider notification, legal approval, clinical approval, cost, credentials, real data or production traffic, when the contract is evaluated, then it returns `must_ask_user`.

## Trial counted rules

- Given `USER_TEXT`, `USER_AUDIO`, `USER_IMAGE`, `USER_PDF`, `USER_FILE` or `USER_ASSISTANT_ACTION` from the user, when the event is relevant and passes access gates, then it is counted by default with quantity 1.
- Given `ASSISTANT_REPLY`, when stored as trial usage, then `counted = false` and it does not increment `messagesConsumed`.
- Given assistant follow-up questions, system onboarding messages, trial warnings, billing/block notices, provider status events or delivery receipts, when processed, then they do not increment `messagesConsumed`.
- Given an unsupported file rejected before processing, when the rejection is recorded, then it is not counted.
- Given a blocked user sends a clinical request after trial or billing denial, when the block notice is sent, then the blocked request does not start clinical AI and the assistant block notice is not counted.

## Trial idempotency

- Given a provider retry with the same provider message id hash, when processed twice, then only one counted `TrialUsageEvent` exists.
- Given duplicate WhatsApp inbound delivery, when the same idempotency key is reused, then `messagesConsumed` increments at most once.
- Given a worker retry after a timeout, when the usage event already exists, then the worker reuses the existing event and does not double-count.
- Given an uploaded file already counted for a user request, when processing retries, then the same file/action is not counted again.
- Given a duplicate event is ignored, when auditing occurs, then the audit metadata marks the duplicate without raw payload or clinical content.

## Tenant consistency for trial usage

- Given a `TrialUsageEvent`, when persisted, then `organizationId` is required.
- Given `TrialUsageEvent.trialAccountId`, when persisted, then the trial account belongs to the same organization.
- Given `TrialUsageEvent.fileId`, when present, then the file belongs to the same organization.
- Given `actorUserId`, when present, then the actor has valid tenant context for the interaction.
- Given a cross-tenant mismatch in trial account, file or actor context, when validation runs, then the usage event is rejected and a minimized security audit event is created.

## Atomic counter and expiration

- Given an organization at 29 counted messages, when one valid counted message arrives, then one usage event is created, `messagesConsumed` becomes 30 and expiration by messages is evaluated.
- Given the message that moves count from 29 to 30 passed the gate before consumption, then that message may finish once, but the next clinical request is blocked.
- Given an organization already at 30 counted messages, when a new clinical request arrives, then access is blocked before AI, RAG, file interpretation or medication tools run.
- Given the current time is greater than or equal to `TrialAccount.expiresAt`, when access is checked, then the trial is expired by days before AI work starts.
- Given two concurrent messages arrive at count 29, when transactions complete, then the system does not create inconsistent duplicate counts and no extra clinical processing is allowed beyond policy.

## messagesConsumed reconciliation

- Given counted `TrialUsageEvent` rows, when reconciliation runs, then expected count equals the sum of counted quantities for the trial account.
- Given non-counted `ASSISTANT_REPLY`, system, duplicate, rejected or provider status events, when reconciliation runs, then they are ignored for expected count.
- Given `messagesConsumed` is lower than the event-derived expected count, when access policy evaluates, then the stricter event-derived count is used until projection correction.
- Given `messagesConsumed` is higher than the event-derived expected count, when access policy evaluates, then the stricter blocked state may remain until authorized adjustment.
- Given reconciliation changes the projection, when it writes the correction, then it creates a tenant-scoped audit event with before/after counts and no raw clinical content.
- Given reconciliation finds a mismatch, when it cannot correct safely, then it records a minimized tenant-scoped audit event and leaves clinical access in the safest applicable state.

## Manual adjustments

- Given a manual trial adjustment, when requested, then it requires admin/support permission, tenant scope, reason code and correlation id.
- Given a manual adjustment is applied, when audit is written, then metadata includes before/after count, quantity, reason code and actor, with no raw clinical content.
- Given a trial expired by days, when a manual count adjustment occurs, then it does not reactivate clinical access by itself.
- Given a manual adjustment would reduce usage below 30, when the organization is also blocked by billing or validation, then clinical access remains blocked.

## Done criteria

Future implementation is acceptable only when:

1. audit service validation rejects tenant-scoped events without `organizationId`;
2. cross-tenant audit and trial mismatches fail closed;
3. trial counted and non-counted rules are covered by automated tests;
4. idempotency prevents duplicate usage and duplicate processing;
5. `messagesConsumed` reconciliation is implemented or explicitly blocked before production;
6. assistant replies remain non-counted unless an approved ADR changes pricing policy;
7. audit metadata allow-listing prevents raw clinical, payment, provider and credential data from being stored;
8. clinical AI, RAG, file processing and medication tools cannot run after trial/billing denial.
