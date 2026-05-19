# Acceptance Criteria - Prisma Schema Contract

Date: 2026-05-19
Owner: F1.3-D Persistence Reviewer
Status: contract for future validation

## Scope

These criteria define when the preliminary Prisma schema is acceptable to move from planning artifact to migration candidate. They do not authorize production database setup, real provider integration, real patient data, migrations or Prisma client generation by this thread.

## File Criteria

- `prisma/schema.prisma` exists.
- `docs/reviews/f1-3-prisma-schema-review.md` exists.
- `tests/integration/prisma-validation-roadmap.md` exists.
- `specs/acceptance/prisma-schema-contract-acceptance.md` exists.
- No migration files are created without explicit migration ownership.
- No Prisma client is generated or committed before the adapter boundary is approved.
- No seed file contains real clinical, payment, WhatsApp, provider or credential data.

## Prisma Validation Criteria

- `npx prisma validate --schema prisma/schema.prisma` passes once Prisma CLI is available.
- A migration SQL preview can be generated and reviewed before any migration is committed.
- `prisma format` is run only by a thread allowed to edit the schema, or on a temporary copy during review.
- Validation results are recorded in a future execution report.

## Tenant Isolation Criteria

- `Organization` remains the tenant root.
- Every private table has `organizationId` or a required relation path to `Organization`.
- Repository and service methods for private resources require tenant context from the server.
- Client-provided `organizationId` is never the source of truth.
- Queries for private resources combine resource identity with tenant scope.
- Cross-tenant reads return a safe denial or not-found response without confirming that the foreign resource exists.
- Same-tenant consistency is enforced for relations that combine `organizationId` with another tenant-scoped foreign key.

Minimum same-tenant consistency checks:

- validation evidence cannot link a tenant B file to tenant A profile;
- trial usage cannot reference tenant B trial account from tenant A;
- trial usage cannot attach a tenant B file to tenant A;
- billing events cannot affect another organization's subscription;
- tenant-scoped audit targets must match the audit organization;
- future RAG, conversation and WhatsApp records must carry tenant scope.

## Sensitive Data Criteria

- The schema does not store passwords.
- The schema does not store provider tokens.
- The schema does not store cookies, API keys or JWTs.
- The schema does not store card data.
- The schema does not store file bytes.
- The schema does not store raw clinical message bodies.
- The schema does not store prompts or full tool traces.
- The schema does not store raw WhatsApp provider payloads.
- CRMV, RA and institutional references are hashed, masked or stored only after an approved encryption decision.
- Validation documents, clinical images, audio, PDFs, exams and laudos remain in private storage, with database metadata only.
- `metadataRedacted` and other JSON fields have allowed-key contracts before provider integrations.

## Auth And Organization Criteria

- `User` remains provider-neutral.
- Provider subject identifiers are stored without provider secrets.
- Email uniqueness and deleted-user behavior are explicitly decided before production.
- `MembershipRole` does not imply clinical authorization by itself.
- `ClinicalProfileType` and `ValidationStatus` participate in clinical access decisions.
- Active membership, active organization, clinical profile, validation status, trial/billing status and safety policy are all available to future access policy checks.

## Clinical Profile Criteria

- A user can have one current clinical profile per organization in the MVP.
- Validation evidence links to file metadata rather than storing documents in profile rows.
- Reviewer notes are redacted.
- Rejection reason codes are stable and documented before broad use.
- Revalidation and profile transition history are handled through audit logs or a future append-only history table.

## Trial Criteria

- Trial is scoped to organization.
- Trial ends at the first limit reached: 7 days or 30 counted user-originated interactions.
- `TrialUsageEvent.idempotencyKey` prevents duplicate counting.
- `messagesConsumed` updates atomically with usage event creation.
- A reconciliation path exists for `messagesConsumed` versus counted usage events.
- `ASSISTANT_REPLY` events are non-counted by default in domain policy.
- Manual adjustments are audited and never hide expired trial status.

## Billing Criteria

- Mercado Pago is represented as a billing provider without storing card data.
- Provider subscription ids support lookup and idempotent synchronization.
- Provider event ids are unique for webhook idempotency.
- Raw webhook payloads are not stored.
- Duplicate webhook events process once.
- Out-of-order webhook events do not incorrectly reactivate or block an organization.
- Billing screens remain accessible when clinical interactions are blocked.

## File Criteria

- Files are represented by metadata only.
- Storage buckets are private.
- Object keys include tenant scope or are protected by equivalent immutable metadata.
- Downloads are server-authorized.
- Signed URLs are short-lived.
- File purpose, sensitivity, scan status, retention date and deletion date are represented.
- Deleting a file invalidates derived previews, chunks, embeddings and caches when those modules exist.

## Audit Criteria

- `AuditLog` stores category, severity, action, actor, target, correlation id and redacted metadata.
- Global auth events may omit `organizationId` only before tenant resolution.
- Tenant-scoped audit events require `organizationId`.
- Audit metadata excludes tokens, cookies, raw provider payloads, raw clinical text, prompts, files and payment details.
- Admin and support actions include justification, actor and tenant scope when implemented.
- Audit naming is aligned across schema, docs, scripts and tests.

## Naming And Contract Criteria

- Schema model names, docs and test plans agree on `AuditLog` or document a deliberate `AuditEvent` DTO distinction.
- Enum values are stable before migration.
- High-volume free-form fields have registries or documented naming conventions:
  - `AuditLog.action`;
  - `AuditLog.targetType`;
  - `SubscriptionEvent.eventType`;
  - `ClinicalProfile.rejectionReasonCode`.
- `BigInt` fields have API serialization rules before frontend exposure.

## Done Criteria

The Prisma schema can be promoted to migration candidate only when:

1. all validation commands in the roadmap pass in the approved environment;
2. no schema field stores prohibited sensitive data;
3. same-tenant relation consistency is enforced by database, repository or service tests;
4. trial and billing idempotency tests pass;
5. file and audit minimization tests pass;
6. naming mismatches are resolved or explicitly documented;
7. security and clinical safety reviewers approve the persistence boundary;
8. the final report lists changed files, commands run, unresolved risks and next steps.
