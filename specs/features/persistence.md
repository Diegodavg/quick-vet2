# Feature Spec - Persistence Foundation

## Objective

Create the first persistence model for QuickVet Pro using Prisma and PostgreSQL, covering users, organizations, memberships, clinical profiles, trial usage, subscriptions, file metadata and audit logs.

This is a planning and contract feature. It does not connect to a database, run migrations, generate Prisma client or implement repository code.

## Scope

- Preliminary Prisma schema in `prisma/schema.prisma`.
- Data-model documentation in `docs/architecture/data-model.md`.
- Multi-tenant rules for private resources.
- Sensitive-data notes for clinical, personal, payment and audit data.
- Idempotency anchors for trial usage and billing events.

## Out of Scope

- Database migration.
- Seed data.
- Prisma client generation.
- Runtime repositories.
- API endpoints.
- Auth provider integration.
- Mercado Pago integration.
- Storage integration.
- WhatsApp persistence.
- Conversation or AI response persistence.
- RAG chunk or embedding tables.

## Primary Models

### User

Represents a human account. A user can belong to multiple organizations. User records are provider-neutral and should not store provider tokens or passwords.

Required behavior:

- Map external auth identity to an internal `User`.
- Keep contact data minimal.
- Allow account suspension and soft deletion states.

### Organization

Represents the SaaS tenant: clinic, hospital, pet shop, professional, education account or other organization.

Required behavior:

- Every private business resource must be scoped to an organization.
- Organization status controls whether tenant actions are allowed.

### Membership

Represents a user's operational role in an organization.

Required behavior:

- Enforce one membership per user per organization in the MVP.
- Separate membership role from clinical authorization.
- Support active, invited, suspended and removed states.

### ClinicalProfile

Represents a user's declared clinical profile in an organization.

Required behavior:

- Support veterinarian, student and attendant profile types.
- Support pending, approved, rejected and expired validation statuses.
- Store only hashed or masked validation references until encryption decisions are approved.
- Link evidence through file metadata instead of storing documents in the profile row.

### TrialAccount and TrialUsageEvent

Represent free-trial status and usage.

Required behavior:

- One trial account per organization.
- Trial expires at the first of 7 days or 30 counted user-originated interactions.
- Trial consumption must be idempotent.
- Assistant replies should not count by default in the MVP.
- Counted usage must be explicit; new usage events default to non-counted until the service marks a validated user-originated event.
- Store provider message references as hashes, not raw WhatsApp provider ids.
- Include correlation id for joining safe audit and processing trails without storing raw provider payloads.

### Subscription and SubscriptionEvent

Represent billing state and provider webhook processing.

Required behavior:

- Start with Mercado Pago as the expected provider.
- Store subscription status, plan code, period dates and provider subscription id.
- Store provider event ids for webhook idempotency.
- Never store card data.

### FileRecord

Represents metadata for files stored outside the database.

Required behavior:

- Store only metadata, not bytes.
- Include organization scope, purpose, sensitivity, storage location, MIME type, size and retention date.
- Support validation documents, clinical images, exam reports, PDFs, audio messages and future RAG sources.

### AuditLog

Represents minimized audit events.

Required behavior:

- Support auth, organization, profile, trial, billing, file, WhatsApp, AI, clinical safety, security and admin categories.
- Store correlation id and redacted metadata.
- Avoid raw clinical, payment or provider payload data.

## Multi-tenant Requirements

1. Every private resource must include `organizationId` or have a required path to an organization.
2. API and repository code must not trust `organizationId` supplied by the client.
3. Cross-tenant queries must be blocked and tested.
4. File records, trial usage, subscriptions and audit logs must be queryable by organization.
5. Global resources are not part of this feature and must be added explicitly later.

## Sensitive Data Requirements

1. Clinical files, validation documents, PDFs, audios and images stay in private object storage.
2. Database rows store only metadata and redacted fields for sensitive resources.
3. Raw CRMV, RA or institutional identifiers should not be stored until encryption policy is approved.
4. Audit metadata must be minimized and redacted.
5. Payment card details must never be stored.
6. Provider webhook payloads must not be stored raw.

## Trial Counting Recommendation

Count as one message:

- user text;
- user audio;
- user image;
- user PDF;
- user file/document upload;
- each user-initiated assistant action that triggers meaningful processing.

Do not count assistant replies by default during the MVP. If stored for audit analysis, mark them as `counted = false`.

## Persistence Invariants

- An organization can have many memberships, but a user can only have one membership per organization in the MVP.
- A user can have one clinical profile per organization in the MVP.
- A trial account is unique per organization.
- Trial usage events require unique idempotency keys.
- Trial usage events use `providerMessageIdHash`, not raw provider ids.
- Trial usage events include `correlationId` when created from webhook or runtime processing.
- Subscription webhook events require unique provider event ids.
- File storage location must be globally unique across provider, bucket and object key.
- Tenant-scoped audit events must include organization id.

## Future Extensions

- Conversation, message and WhatsApp channel tables.
- AI coordinator events and safety decisions.
- RAG documents, chunks and embeddings.
- Medication knowledge base.
- Invoices, payment attempts and refunds.
- Admin support access requests.
- Data export and deletion jobs.
- PostgreSQL Row Level Security policies.

## Handoff for Builder Threads

The next implementation thread should:

1. confirm the auth provider decision;
2. add Prisma dependencies when approved;
3. run Prisma schema formatting and validation;
4. create a migration plan;
5. add repository tests for tenant isolation before production migrations;
6. require safe surface contract validation before repository adapters accept
   redacted JSON, audit payloads, RAG projections, provider references or export
   manifests;
7. keep migrations reversible while the product model is still evolving.
