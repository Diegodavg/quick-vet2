# Data Model

Status: preliminary planning artifact.
Owner: persistence/data model thread F1.2-C.
Scope: users, organizations, memberships, clinical profiles, trial usage, subscriptions, file metadata and audit logs.

This document describes the first persistence boundary for QuickVet Pro. It supports a multi-tenant veterinary AI SaaS without connecting to a database, creating migrations or generating a Prisma client in this step.

## Goals

- Represent identity, organizations and memberships without tying the domain to a single auth provider.
- Keep operational roles separate from clinical profile validation.
- Model the 7 day or 30 message trial with idempotent usage events.
- Store subscription state from Mercado Pago without storing card data.
- Store file metadata without storing clinical file contents in the database.
- Keep audit logs useful but minimized for LGPD and clinical privacy.
- Make tenant scope explicit for every private resource.

## Non-goals

- No production migration.
- No seed data.
- No database connection.
- No Prisma client generation.
- No Mercado Pago, WhatsApp, storage, auth or AI integration.
- No storage of raw clinical messages, prompts, PDFs, audios or images in the relational schema.

## Tenancy Model

`Organization` is the tenant boundary. Private resources must either include `organizationId` directly or be reachable through a required relation to an organization.

Tenant-scoped models in the first schema:

| Model | Tenant rule |
| --- | --- |
| `Organization` | Tenant root. |
| `Membership` | Unique per `organizationId` and `userId`. |
| `ClinicalProfile` | Unique per `organizationId` and `userId`. |
| `TrialAccount` | One per organization. |
| `TrialUsageEvent` | Always carries `organizationId`. |
| `Subscription` | Always carries `organizationId`. |
| `FileRecord` | Always carries `organizationId`. |
| `AuditLog` | Carries `organizationId` when the event is tenant-scoped; auth-only events may be global. |

`User` is intentionally not tenant-scoped because a person may belong to multiple organizations. A user's access to tenant data always depends on an active membership plus policy checks.

## Identity and Users

`User` stores internal identity and minimal profile fields:

- auth provider and provider user id;
- email;
- display name;
- phone hash, not raw phone in the first schema;
- locale, timezone and account status.

The schema allows Clerk, Supabase Auth, Auth.js or a local adapter because the provider is still a product decision. External provider data should be mapped into `User` through an adapter and not leaked across domain modules.

Sensitive notes:

- Do not store provider tokens in `User`.
- Do not store passwords in this schema.
- Avoid logging raw email or phone; prefer user id and hashed contact fields in audit metadata.

## Organizations and Memberships

`Organization` represents a clinic, hospital, pet shop, professional account, education account or other tenant.

`Membership` represents a user's operational role inside an organization:

- `OWNER`;
- `ADMIN`;
- `CLINICIAN`;
- `ATTENDANT`;
- `STUDENT`;
- `VIEWER`.

Membership status can be active, invited, suspended or removed. A unique constraint on `organizationId` and `userId` keeps one membership record per user per organization for the MVP. Historical changes should be captured in audit logs.

Important boundary:

- Membership role is not clinical authorization.
- A user can be `OWNER` and still not have an approved veterinarian clinical profile.
- Clinical access must consult membership, clinical profile, validation status, trial/billing and safety policy together.

## Clinical Profiles and Validation Evidence

`ClinicalProfile` stores the declared clinical profile per user per organization:

- veterinarian;
- student;
- attendant.

It also stores validation status:

- pending;
- approved;
- rejected;
- expired.

The profile can store a hashed validation reference and a display-safe reference. For example, a CRMV or student RA should not be stored raw unless encryption and access policy are approved. `validationDisplayRef` should be masked, such as a partial CRMV or final characters only.

`ClinicalProfileEvidence` links validation evidence to a `FileRecord`. This keeps actual documents in private storage while the database stores only metadata and review status.

Sensitive notes:

- Validation documents are sensitive files.
- Reviewer notes must be redacted and should not contain raw document text.
- Rejection reason should use stable codes where possible.

## Trial Usage

`TrialAccount` is one per organization. The trial ends when the first of these limits is reached:

- 7 days after activation;
- 30 counted user-originated interactions.

`TrialUsageEvent` records idempotent consumption events. It has:

- `idempotencyKey` to prevent duplicated counting;
- `providerMessageIdHash` for WhatsApp or future channels, never the raw provider id;
- `correlationId` to join usage, audit and webhook processing without storing the raw payload;
- `kind` to classify text, audio, image, PDF, file or manual adjustment;
- `counted` to allow non-billable events;
- `quantity`, normally 1.

Recommendation for MVP:

- Count user-originated text, audio, image, PDF and relevant assistant actions initiated by the user.
- Do not count assistant replies by default.
- Store usage events as non-counted unless the service explicitly marks a validated user-originated event as counted.
- Store assistant reply events only when needed for audit or billing analysis, with `counted = false`.

## Subscriptions

`Subscription` stores the current commercial status for an organization. It is provider-neutral but starts with Mercado Pago.

Fields include:

- provider subscription id;
- plan code;
- status;
- amount in cents;
- currency;
- current period dates;
- past due, canceled and trial end timestamps.

`SubscriptionEvent` stores provider webhook ids for idempotency and a minimized processed event trail. It must not store card data or full payment payloads.

Billing access rule:

- A blocked organization should still be allowed to access subscription and billing screens.
- Clinical interactions should be blocked when trial or subscription policy says so.

## File Metadata

`FileRecord` stores metadata for files in private object storage:

- storage provider, bucket and object key;
- purpose;
- sensitivity;
- scan/status state;
- MIME type;
- size;
- checksum;
- retention date;
- deletion date.

The database does not store file bytes, extracted clinical text, images, audios or PDFs. Any temporary extraction for exams, RAG or image analysis must be handled by a separate processing pipeline with explicit permissions and minimized logs.

Storage notes:

- Buckets must be private.
- Download must be server-authorized.
- Signed URLs must be short-lived.
- Object keys should include tenant scope or equivalent metadata.
- Deleting a file must also invalidate related previews, chunks, embeddings and caches when those modules exist.

## Audit Logs

`AuditLog` stores security, organization, profile, trial, billing, file, WhatsApp, AI, clinical safety and admin events.

Allowed audit data:

- internal ids;
- category and action;
- target type and id;
- severity;
- correlation id;
- hashed IP and user agent;
- redacted metadata.

Prohibited audit data:

- tokens;
- passwords;
- full webhook payloads;
- raw clinical text;
- full prompts;
- image, audio, PDF or exam contents;
- payment card data.

Some audit events may have no `organizationId`, for example a failed login before tenant resolution. Any tenant event must include `organizationId`.

## Index and Idempotency Strategy

The preliminary schema adds indexes for:

- organization status and type;
- membership lookups by user and organization;
- clinical profile access by organization, profile type and validation status;
- trial state and usage event lookup;
- subscription state by organization;
- file lookup by organization and purpose;
- audit lookup by organization, actor, category and correlation id.

Idempotency anchors:

- `TrialUsageEvent.idempotencyKey`;
- `TrialUsageEvent.providerMessageIdHash`;
- `SubscriptionEvent.providerEventId`;
- hashed or provider-safe references where available.

## Sensitive Data Classification

| Data | Location | Classification | Notes |
| --- | --- | --- | --- |
| Email | `User.email` | personal | Minimize logs. |
| Phone | `User.phoneHash` | personal | Store hash initially, not raw phone. |
| CRMV/RA | `ClinicalProfile.validationReferenceHash` | sensitive | Prefer hash and masked display. |
| Validation document | `FileRecord` metadata and private storage | restricted | File contents stay out of DB. |
| Clinical image/audio/PDF | `FileRecord` metadata and private storage | restricted | No raw contents in logs. |
| Trial usage | `TrialUsageEvent` | internal/sensitive | Avoid clinical message body. |
| Payment status | `Subscription` | financial | No card data. |
| Audit metadata | `AuditLog.metadataRedacted` | sensitive | Redacted and minimal only. |

## Open Decisions

1. Whether CRMV/RA references need encrypted raw values in addition to hash and masked display.
2. Whether clinical profile validation is tenant-scoped only or can later include reusable global credentials.
3. Whether audit logs should be append-only at the database level.
4. Whether PostgreSQL Row Level Security will be added before production.
5. Exact retention periods for validation files, clinical files and audit events.
6. Whether subscription history should later be split into invoices and payment attempts.

## Implementation Notes

- This schema is intentionally a planning artifact.
- The next builder thread should add Prisma dependencies only when the team is ready to run validation.
- The first executable persistence task should be schema validation plus a migration plan, not a production migration.
- Any repository/service layer must require tenant scope for private resources.
- Any future model that stores conversation, RAG chunks or AI events must repeat the same tenant and minimization rules.
- Any repository/endpoint adapter must accept safe DTOs only. Internal packages,
  provider payloads, RAG source references, prompt/model outputs, URLs, secrets
  and file contents must pass through a safe surface contract before reaching
  Prisma/runtime boundaries.
