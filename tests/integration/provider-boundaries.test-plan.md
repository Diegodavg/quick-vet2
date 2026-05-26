# Integration Test Plan - Provider Boundaries

Owner: Tester / Clinical Safety agent.
Status: planning artifact for foundation, Phase 1 and Phase 2. No runnable product tests are expected yet.

## Purpose

Define integration-level coverage for boundaries between QuickVet Pro and external or infrastructure providers. The goal is to prove that provider events are normalized, idempotent, auditable and safe before they reach clinical AI or billing decisions.

## Boundaries In Scope

- WhatsApp inbound and outbound provider adapters;
- media/file storage provider;
- queue/job boundary;
- Mercado Pago billing webhooks;
- authentication/profile validation provider once selected;
- audit logging;
- RAG/vector provider boundary when introduced later.

## WhatsApp Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-WA-001 | Valid inbound text webhook | Verify provider signature/token, normalize event, enqueue once | No raw clinical text in logs |
| IT-WA-002 | Invalid signature/token | Reject request and audit security event | No queue job created |
| IT-WA-003 | Duplicate message id | Return safe success or duplicate response; do not enqueue again | Message count increments once |
| IT-WA-004 | Provider retry after timeout | Idempotency key prevents duplicate AI job and duplicate response | No double clinical advice |
| IT-WA-005 | Inbound audio | Store media through files boundary, enqueue metadata | Audio bytes/transcript not logged |
| IT-WA-006 | Inbound image | Store media through files boundary, enqueue metadata | Image not public and not logged |
| IT-WA-007 | Inbound PDF/document | Store media through files boundary, enqueue metadata | Document content not logged |
| IT-WA-008 | Trial expired before inbound clinical message | Block before AI Coordinator; send access notice and billing CTA | No RAG/tool/agent job created |
| IT-WA-009 | Emergency words while blocked | Send limited emergency in-person disclaimer plus billing/access notice | No full clinical response generated |
| IT-WA-010 | Outbound send failure | Retry according to policy and audit provider failure | No duplicated final response after retry |

## File Storage Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-FI-001 | Valid file upload from active org | Store under owning organization scope | URL is signed/temporary or private |
| IT-FI-002 | Unsupported file type | Reject and audit reason | File not stored or processed |
| IT-FI-003 | Oversized file | Reject with safe error | No partial unsafe processing |
| IT-FI-004 | Cross-tenant file access attempt | Deny access | Audit metadata only; no content exposure |
| IT-FI-005 | Expired signed URL | Deny access or regenerate only for authorized actor | No public permanent URL |
| IT-FI-006 | Delete/retention event | Remove or mark according to retention policy | Downstream processors cannot access deleted file |

## Queue And Job Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-QJ-001 | Message accepted for processing | One job created with correlation id and organization id | Payload contains metadata, not unnecessary raw clinical data |
| IT-QJ-002 | Job retry | Retry is idempotent and keeps same correlation id | No duplicate message consumption |
| IT-QJ-003 | Job dead-lettered | Audit failure and expose recoverable state | No silent loss of emergency event |
| IT-QJ-004 | Billing state changes before job runs | Job rechecks access before AI processing | Expired user cannot process queued clinical job |
| IT-QJ-005 | Organization disabled before job runs | Job stops safely | No cross-org fallback |
| IT-QJ-006 | Audit outbox planned without Redis/BullMQ | Provider-free contract returns envelope plan only | No queue job, DB write, storage write or provider call |
| IT-QJ-007 | Audit outbox missing retry/dead-letter/fail-closed | Contract blocks before future queue | No sensitive action continues silently |
| IT-QJ-008 | Audit worker receives stale job | Worker revalidates tenant, org, membership, billing and clinical access | No dequeue ack, WhatsApp send, AI/RAG call or clinical side effect |
| IT-QJ-009 | Audit worker handles retry/dead-letter disposition | Provider-free contract returns retry/dead-letter plan | No real worker starts and no provider is called |
| IT-QJ-010 | Dead-letter review | Recovery contract requires permission, tenant, justification and correlations | No raw payload is exposed |
| IT-QJ-011 | Manual audit replay | Replay is limited to audit delivery metadata | No duplicate trial, billing, WhatsApp, clinical or AI/RAG side effect |
| IT-QJ-012 | Audit incident review | Incident review contract classifies incident from recovery plan | No ticket, notification, DB write, provider call or raw payload exposure |
| IT-QJ-013 | Incident review asks for external communication | Contract returns must-ask-user for customer, DPO, legal, provider, cost, credential, real data or production approval | No external notification is sent |
| IT-QJ-014 | Audit incident timeline | Timeline contract assembles only redacted metadata from incident review plan | No audit store query, DB read, export, ticket or raw payload exposure |
| IT-QJ-015 | Timeline entries are unsafe or unordered | Timeline contract blocks untrusted, unordered, unredacted or unbounded entries | No chronology is created from raw clinical/provider data |
| IT-QJ-016 | Audit incident evidence packet | Evidence packet contract assembles only minimized handoff metadata from redacted timeline | No file, PDF, storage object, ticket, audit store query or raw evidence is created |
| IT-QJ-017 | Evidence packet requests external or production handoff | Contract returns must-ask-user for customer, DPO, legal, provider, cost, credential, real data or production approval | No external notification, export or provider call is performed |

## Billing Webhook Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-BI-001 | Valid approved Mercado Pago webhook | Verify authenticity, persist provider event id, activate subscription | No card/payment sensitive detail in logs |
| IT-BI-002 | Duplicate webhook | Idempotent no-op after first event | No duplicate state transition |
| IT-BI-003 | Invalid webhook signature | Reject and audit security event | No subscription state change |
| IT-BI-004 | Refused payment | Set or keep non-active state according to policy | Clinical gate remains blocked if unpaid |
| IT-BI-005 | Out-of-order event | Use provider timestamp/state machine/reconciliation policy | Stale event cannot reopen blocked access incorrectly |
| IT-BI-006 | Provider temporarily unavailable during reconciliation | Mark recoverable pending state | Do not grant clinical access solely on frontend state |

## Auth And Profile Validation Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-AU-001 | New user joins organization | User is scoped to exactly one or selected allowed organizations | No cross-tenant data exposure |
| IT-AU-002 | CRMV validation pending | Advanced clinical access remains blocked | Emergency/general safety notices still allowed |
| IT-AU-003 | Student validation pending | Student-specific content remains blocked until verified | No escalation to veterinarian permissions |
| IT-AU-004 | Attendant linked to clinic | Attendant permissions allow triage only | Medication/diagnosis advanced content blocked |
| IT-AU-005 | Role changed by admin | New permissions apply to next request | Old permissions not cached indefinitely |

## Audit Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-AD-001 | Emergency escalation event | Audit event created with trigger code and correlation id | No raw symptom narrative |
| IT-AD-002 | Prescription blocked | Audit event created with policy id and profile | No requested dose text |
| IT-AD-003 | Trial message consumed | Audit event created with count and input type | No WhatsApp body content |
| IT-AD-004 | Billing webhook processed | Audit event created with provider event id and result | No payment secret |
| IT-AD-005 | Cross-tenant denial | Audit event created with actor/resource metadata | No target content |

## Future RAG Boundary

| ID | Scenario | Expected behavior | Safety assertion |
| --- | --- | --- | --- |
| IT-RG-001 | Scientific retrieval available | Return source ids and evidence labels | Response can cite source type |
| IT-RG-002 | No reliable retrieval | Return empty/low-confidence result | AI must not invent source |
| IT-RG-003 | Tenant-scoped private document retrieval | Retrieve only documents from same organization | No cross-tenant leakage |
| IT-RG-004 | Vector provider timeout | Fail safely with limitation message | No unsupported clinical certainty |

## Minimum exit criteria

- Every external provider event has an idempotency key.
- Every boundary preserves organization scope.
- Clinical AI is never called before access, profile and safety gates.
- Provider retries cannot double-count trial usage or duplicate clinical advice.
- Audit events are useful for investigation but minimized for LGPD.
