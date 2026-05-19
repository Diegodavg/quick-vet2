# Persistence Readiness Integration Test Plan

## Scope

This plan defines integration-readiness checks for the future PostgreSQL and Prisma layer. F1.2 must only prepare the schema and contracts. It must not run a real migration, connect to a production database, or store real clinical data.

The persistence model must support local auth adapter development, tenant isolation, profile validation, trial and billing readiness, minimized audit logs, and future WhatsApp/files/AI boundaries.

## Required schema markers

The source contract check should validate these markers once F1.2-C is complete:

- `model User`
- `model Organization`
- `model Membership`
- `model ClinicalProfile`
- `model AuditEvent`
- `organizationId`
- uniqueness for user and organization membership
- tenant-scoped indexes for future reads

## Integration readiness cases

| ID | Scenario | Expected result |
| --- | --- | --- |
| PERSIST-001 | User identity maps to auth session | `User` stores local identity references without storing provider secrets |
| PERSIST-002 | Organization is tenant root | `Organization` owns tenant-scoped entities through explicit `organizationId` |
| PERSIST-003 | Membership uniqueness | A user cannot have duplicate active membership in the same organization |
| PERSIST-004 | Membership role separated from clinical profile | Owner/admin status never implies veterinarian validation |
| PERSIST-005 | ClinicalProfile validation lifecycle | `not_submitted`, `pending`, `approved`, `rejected`, and `expired` are representable |
| PERSIST-006 | CRMV and student fields are minimal | CRMV number/state, RA/institution, and proof reference can be represented without storing raw document content in user tables |
| PERSIST-007 | Attendant organization link | Attendant profile can reference organization scope without granting advanced clinical support |
| PERSIST-008 | Tenant-scoped audit | `AuditEvent` requires organization context when the action is tenant scoped and stores minimized metadata only |
| PERSIST-009 | Cross-tenant read path | Any future repository query for organization data must require actor user id plus target `organizationId` |
| PERSIST-010 | Trial and billing readiness | Trial and subscription status are designed around organization scope, not only individual users |
| PERSIST-011 | Files readiness | File metadata can carry organization, owner, purpose, type, retention status, and storage key without public permanent URLs |
| PERSIST-012 | No migration or live database requirement | This phase validates schema shape only; it does not require a database connection or migration execution |

## Data boundary assertions

- Tenant-scoped tables carry `organizationId` or have a documented reason not to.
- Every membership-sensitive query must be expressible with `userId` and `organizationId`.
- Audit metadata must not include token, cookie, password, raw clinical text, full documents, image/audio/PDF content, or card data.
- Profile validation proof files must be referenced by id or file metadata, not embedded in user or profile records.
- WhatsApp messages, future file uploads, and future RAG documents must be designed to remain organization-scoped.

## Suggested future executable setup

When the repository adds a real test runner and Prisma client, create an isolated test database or in-memory repository substitute with:

- two organizations: `org_alpha` and `org_beta`;
- at least one user with membership only in `org_alpha`;
- a second user with membership only in `org_beta`;
- veterinarian, student, and attendant profile records;
- audit events for allowed and denied actions;
- no real patient, tutor, payment, credential, or provider data.

## Out of scope

- Applying migrations.
- Connecting to production, staging, or developer cloud databases.
- Storing real CRMV documents, RA files, clinical histories, images, audios, PDFs, or exams.
- Implementing billing, WhatsApp, storage, RAG, or AI persistence.

## Done criteria

- Schema and docs can be reviewed without external services.
- F1.2-C artifacts pass `node scripts/check-source-contracts.mjs --strict` after they exist.
- Every future persistence test protects tenant isolation and sensitive log minimization.
- No migration or live database is required for this readiness phase.
