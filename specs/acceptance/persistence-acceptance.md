# Acceptance Criteria - Persistence Foundation

## Scope

These criteria validate the persistence planning deliverable for F1.2-C. They do not require a live database or generated Prisma client.

## File Criteria

- `prisma/schema.prisma` exists.
- `docs/architecture/data-model.md` exists.
- `specs/features/persistence.md` exists.
- `specs/acceptance/persistence-acceptance.md` exists.
- No migration files are created.
- No generated Prisma client is committed.
- No database connection is attempted.

## Schema Criteria

- Schema defines `User`.
- Schema defines `Organization`.
- Schema defines `Membership`.
- Schema defines `ClinicalProfile`.
- Schema defines validation evidence linked to file metadata.
- Schema defines `TrialAccount`.
- Schema defines `TrialUsageEvent`.
- Schema defines `Subscription`.
- Schema defines a billing webhook/event table for idempotency.
- Schema defines `FileRecord`.
- Schema defines `AuditLog`.
- Schema includes enums for roles, statuses, profile types, trial usage, subscription status, file purpose and audit severity.

## Tenant Isolation Criteria

- `Organization` is the tenant root.
- `Membership` includes `organizationId`.
- `ClinicalProfile` includes `organizationId`.
- `TrialAccount` is unique by `organizationId`.
- `TrialUsageEvent` includes `organizationId`.
- `TrialUsageEvent` includes `providerMessageIdHash`, not a raw provider message id.
- `TrialUsageEvent` includes `correlationId` for safe audit/process joining.
- `TrialUsageEvent.counted` defaults to false; counted trial usage must be explicit.
- `Subscription` includes `organizationId`.
- `FileRecord` includes `organizationId`.
- `AuditLog` supports `organizationId` for tenant-scoped events.
- The documentation states that client-provided `organizationId` is not trusted as the source of truth.

## Sensitive Data Criteria

- The schema does not store file bytes.
- The schema does not store raw clinical message body fields.
- The schema does not store prompts.
- The schema does not store payment card data.
- The schema uses redacted metadata fields for audit, subscription events, trial usage and files.
- The documentation identifies CRMV, RA, validation documents, clinical files and audit metadata as sensitive.
- The documentation states that raw CRMV/RA storage requires an explicit encryption decision.

## Trial Criteria

- Trial status supports active, expired by days, expired by messages and converted states.
- Trial account stores message limit and consumed count.
- Trial usage event has an idempotency key.
- Trial usage event supports counted and non-counted events.
- Documentation recommends not counting assistant replies by default in the MVP.
- Documentation states that trial ends at the first of 7 days or 30 counted user-originated interactions.

## Subscription Criteria

- Subscription model supports Mercado Pago through a provider enum.
- Subscription stores provider subscription id.
- Subscription stores status and plan code.
- Subscription event stores unique provider event id.
- Documentation states that raw provider payloads and card data are not stored.

## File Metadata Criteria

- File metadata stores organization scope.
- File metadata stores owner user when available.
- File metadata stores purpose and sensitivity.
- File metadata stores private storage location.
- File metadata stores MIME type, size and checksum fields.
- File metadata supports retention and deletion timestamps.
- Documentation states that signed URLs must be short-lived and server-authorized.

## Audit Criteria

- Audit log supports category and severity.
- Audit log supports actor, target, correlation id and redacted metadata.
- Documentation prohibits raw clinical text, provider payloads, prompts, tokens and payment data in audit logs.
- Tenant-scoped audit events must include organization id.
- Repository ports must accept safe DTOs only, validated by a safe surface
  contract before any future Prisma/in-memory adapter persists or returns
  payload.
- Safe repository contracts must deny missing tenant scope, missing correlation
  id, raw clinical/provider/prompt/URL/secret/payment fields, raw RAG IDs or
  references, cross-tenant flags and provider runtime flags.

## Review Criteria

- Persistence model preserves separation between operational role and clinical profile.
- Persistence model does not grant clinical access by membership alone.
- Persistence model supports future AccessPolicy checks using organization, membership, clinical profile, validation status, trial and subscription.
- Persistence model is compatible with future WhatsApp, files, billing, AI and RAG modules without coupling to external SDKs.

## Ready for Next Thread

The deliverable is ready for the next persistence builder only when:

1. all four owned files exist;
2. no files outside F1.2-C ownership were edited;
3. schema and docs mention multi-tenant boundaries;
4. schema and docs mention sensitive-data minimization;
5. no migration or generated client exists;
6. known open decisions are documented;
7. future repository payloads are documented as safe surfaces, not raw internal
   packages.
