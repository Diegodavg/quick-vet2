# F1.3-D Prisma Schema Review

Date: 2026-05-19
Owner: F1.3-D Persistence Reviewer
Status: documentation-only review

## Scope

This review covers the preliminary Prisma schema in `prisma/schema.prisma` and the related persistence, tenant isolation and acceptance documents. No schema edits, migrations, generated clients, database connections or provider integrations were performed.

Reviewed inputs:

- `prisma/schema.prisma`
- `docs/architecture/data-model.md`
- `docs/architecture/persistence-readiness.md`
- `docs/architecture/tenant-isolation-policy.md`
- `specs/features/persistence.md`
- `specs/acceptance/persistence-acceptance.md`
- `tests/integration/persistence-readiness.test-plan.md`

## Executive Summary

The schema is acceptable as a planning artifact for the current phase. It captures the main SaaS persistence boundaries: global users, organization-rooted tenancy, memberships, clinical profiles, validation evidence, trial usage, subscription events, file metadata and minimized audit logs.

It is not ready for production migration yet. The main remaining work is to validate cross-tenant consistency for relations that carry both `organizationId` and another foreign key, lock down JSON/redacted metadata rules, align naming across tests and schema, and run Prisma validation once the Node/npm/Prisma environment is available.

Recommendation: keep the schema as draft, approve it for review-driven iteration, and do not create migrations until the acceptance criteria in `specs/acceptance/prisma-schema-contract-acceptance.md` are satisfied.

## Strong Points

- `Organization` is correctly modeled as the tenant root.
- `User` is provider-neutral and can belong to multiple organizations.
- `MembershipRole` is separate from `ClinicalProfileType`, which prevents role alone from implying clinical authorization.
- `ClinicalProfileEvidence` links to `FileRecord` instead of embedding proof documents in profile rows.
- Trial usage has idempotency through `TrialUsageEvent.idempotencyKey`.
- Billing webhook processing has idempotency through `SubscriptionEvent.providerEventId`.
- `FileRecord` stores metadata only and does not store file bytes.
- Audit events use redacted metadata fields instead of raw payload fields.
- The draft avoids storing passwords, provider tokens, card data, raw clinical messages, prompts, PDFs, images or audio content.

## Findings

### P1 - Cross-tenant relation consistency needs explicit enforcement

Several models carry `organizationId` and also point to another tenant-scoped record:

- `TrialUsageEvent.organizationId` plus `trialAccountId`
- `TrialUsageEvent.organizationId` plus `fileId`
- `ClinicalProfileEvidence.clinicalProfileId` plus `fileId`
- `FileRecord.organizationId` plus `ownerUserId`
- future audit targets through `AuditLog.targetType` and `targetId`

The schema shape makes tenant scope visible, but it does not by itself guarantee that the referenced row belongs to the same organization. Before migrations, the implementation plan must define one of these enforcement strategies:

- composite foreign keys or composite unique constraints where Prisma supports them;
- service-level invariants with tests before writes;
- database triggers or check helpers if Prisma cannot express the invariant cleanly;
- repository methods that never accept cross-tenant links.

Minimum required tests: attempt to link a file from tenant B as validation evidence for a profile in tenant A, attempt to consume trial usage for tenant A using tenant B's trial account, and attempt to attach a tenant B file to tenant A usage.

### P1 - Tenant-scoped audit events must not omit `organizationId`

`AuditLog.organizationId` is nullable, which is appropriate for global auth events before tenant resolution. It is risky for tenant-scoped categories such as `FILE`, `WHATSAPP`, `AI`, `CLINICAL_SAFETY`, `BILLING`, `TRIAL`, `PROFILE`, `ORGANIZATION` and `ADMIN`.

Before implementation, the audit module must define a category/action policy:

- global auth events may omit `organizationId`;
- tenant-scoped events must require `organizationId`;
- failed access to a known tenant should log the attempted tenant id when safe;
- errors must not reveal that a resource exists in another tenant.

### P1 - JSON and redacted metadata fields need a whitelist

The schema uses `settings Json?` and several `metadataRedacted Json?` fields. This is useful, but it can become a storage path for raw provider payloads, clinical text, prompts, documents or payment details.

Before any live provider integration, each JSON field needs a small allowed-key contract:

- `Organization.settings`
- `TrialUsageEvent.metadataRedacted`
- `Subscription.metadataRedacted`
- `SubscriptionEvent.metadataRedacted`
- `FileRecord.metadataRedacted`
- `AuditLog.metadataRedacted`

The contract should reject tokens, cookies, raw WhatsApp payloads, clinical message bodies, full prompts, document text, image/audio/PDF content and card data.

### P2 - `ASSISTANT_REPLY` can accidentally count toward trial

`TrialUsageEvent.counted` defaults to `true`, while the product decision says assistant replies should not count by default in the MVP. Because `TrialUsageKind` includes `ASSISTANT_REPLY`, a caller could accidentally create a counted assistant reply.

Required guard: domain code must force `counted = false` for `ASSISTANT_REPLY` unless a future billing policy explicitly allows otherwise. This should be tested as a pure policy and as a repository/write invariant.

### P2 - `messagesConsumed` can drift from usage events

`TrialAccount.messagesConsumed` is a denormalized counter. It is useful for fast gates, but it can drift from `TrialUsageEvent` during retries, failed transactions, manual adjustments or future backfills.

Required guard:

- trial consumption must be atomic and idempotent;
- retries with the same idempotency key must not increment twice;
- a reconciliation query should compare `messagesConsumed` with counted usage events;
- manual adjustments must be audited.

### P2 - Billing event processing is reachable by organization only through subscription

`SubscriptionEvent` does not include `organizationId`; it reaches the tenant through `Subscription`. This is acceptable for a normalized draft, but webhook processing, audit screens and support workflows will often need organization filtering.

Before migration, choose one approach:

- keep normalized relation and require repository joins for all tenant reads;
- duplicate `organizationId` on `SubscriptionEvent` with same-tenant consistency checks;
- keep the schema unchanged but document the performance and audit implications.

### P2 - File object keys must include or verify tenant scope

`FileRecord` has `organizationId` and a globally unique storage location. The schema does not enforce that `objectKey` includes tenant scope. This is fine if storage authorization is always server-side, but object key policy must be documented before upload implementation.

Minimum policy:

- buckets are private;
- object keys include tenant scope or equivalent immutable metadata;
- signed URLs are short-lived;
- downloads re-check membership and purpose;
- deletion invalidates derived previews, chunks, embeddings and caches.

### P2 - Naming mismatch between `AuditLog` and earlier readiness text

The schema defines `AuditLog`, and current source-contract checks look for `AuditLog`. However, `tests/integration/persistence-readiness.test-plan.md` still references `AuditEvent` in required markers and scenarios.

Before F1.3 exits, future test documentation should align on one term. Recommendation: keep the schema model as `AuditLog` and use `AuditEvent` only as a domain/event DTO name if that distinction is intentional.

### P2 - Clinical profile history is not modeled yet

`ClinicalProfile` is unique by `organizationId` and `userId`, which is suitable for MVP state. It means profile changes, revalidation attempts and transitions such as student to veterinarian must be represented by updates plus audit logs or by future history tables.

Required decision before production: whether audit logs are enough for validation history, or whether credential review history needs its own append-only table.

### P3 - Global email uniqueness needs an account lifecycle decision

`User.email` is globally unique and `User` supports `DELETED` plus `deletedAt`. This avoids duplicate accounts but may block re-registration after deletion or provider changes.

Required policy: define whether deleted users keep email reserved, whether email is nulled or anonymized on deletion, and whether unverified provider emails can ever be trusted for linking.

### P3 - `BigInt` fields need API serialization rules

`FileRecord.sizeBytes` uses `BigInt`. This is appropriate for file sizes, but JSON responses and frontend props must serialize it safely.

Required policy: convert to string or bounded number at API boundaries and test that serialization does not fail.

### P3 - Free-form strings can drift

Fields such as `SubscriptionEvent.eventType`, `AuditLog.action`, `AuditLog.targetType`, `AuditLog.targetId` and `ClinicalProfile.rejectionReasonCode` are intentionally flexible. They need naming registries before broad implementation to prevent inconsistent values.

Required policy: maintain enums or documented registries for high-volume actions, target types and rejection codes.

## Readiness By Area

| Area | Current status | Review result |
| --- | --- | --- |
| Tenant isolation | Strong tenant root and visible `organizationId` fields | Needs same-tenant relation enforcement plan |
| Sensitive data minimization | Good draft posture | Needs JSON whitelist and deletion/anonymization rules |
| Trial | Good data model and idempotency anchor | Needs atomic counter and assistant reply guard |
| Billing | Good provider/event idempotency anchor | Needs decision on direct tenant scope for events |
| Files | Metadata-only model is correct | Needs object-key, retention and derived-data policy |
| Audit | Good categories and redacted metadata | Needs category policy for nullable organization id |
| Naming | Mostly coherent | Needs `AuditLog` vs `AuditEvent` alignment |
| Validation commands | Not run in this thread | Needs Prisma CLI validation after dependencies are installed |

## Required Before Migration

1. Run Prisma CLI validation against `prisma/schema.prisma`.
2. Decide how same-tenant relation consistency will be enforced.
3. Define JSON allowed-key contracts for every redacted metadata field.
4. Align `AuditLog` and `AuditEvent` wording across docs and test plans.
5. Add policy tests for trial counting, especially `ASSISTANT_REPLY`.
6. Add cross-tenant tests for files, validation evidence, trial usage, subscriptions and audit logs.
7. Decide whether audit history is enough for profile validation lifecycle.
8. Decide soft deletion and anonymization rules for `User.email` and validation references.

## Review Conclusion

The schema is heading in the right direction and respects the product's clinical safety and LGPD posture at the planning level. The next persistence step should be validation and contract hardening, not migrations or production database setup.

No schema edits were made by this review thread.
