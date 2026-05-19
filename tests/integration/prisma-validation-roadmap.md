# Prisma Validation Roadmap

Date: 2026-05-19
Owner: F1.3-D Persistence Reviewer
Status: roadmap for future executable validation

## Purpose

This roadmap defines how the preliminary Prisma schema should be validated once the project environment has Node/npm/Prisma available. It is intentionally documentation-only and does not require a database in the current thread.

## Current Boundary

Current phase:

- no production database;
- no migration files;
- no generated Prisma client;
- no seed data;
- no real clinical, payment, WhatsApp or provider payloads;
- no schema edits by this thread.

The next persistence builder should use this roadmap to turn review findings into repeatable checks.

## Stage 0 - Repository Checks Without External Services

These checks can run before any database exists:

```powershell
node scripts/check-foundation.mjs
node scripts/check-source-contracts.mjs --strict
```

Expected result:

- foundation files exist;
- persistence files are present;
- schema markers include the approved model names;
- no runtime provider integrations or secrets are introduced.

Recommended addition for a later builder:

```powershell
node scripts/check-prisma-schema.mjs
```

That script should inspect `prisma/schema.prisma` for required models, tenant-scope markers, forbidden raw clinical fields and naming alignment. It should not require Prisma CLI.

## Stage 1 - Prisma CLI Offline Validation

Run only after dependencies are installed and Prisma CLI is available.

```powershell
npx prisma validate --schema prisma/schema.prisma
```

Expected result:

- schema parses;
- relations are valid;
- enum maps are valid;
- provider and generator blocks are valid.

Formatting command:

```powershell
npx prisma format --schema prisma/schema.prisma
```

Important: `prisma format` rewrites the schema. Use it only in a builder thread that owns schema edits, or run it on a temporary copy during review.

Offline SQL preview:

```powershell
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
```

Expected review points:

- no tables for raw clinical message bodies;
- no tables for provider tokens or card data;
- foreign keys are generated where expected;
- unique constraints exist for idempotency keys;
- indexes include tenant-scoped access paths;
- JSON fields are recognized as flexible risk areas.

## Stage 2 - Disposable Database Validation

Run only with a disposable local or CI database. Never point this at production or a database containing real clinical data.

Suggested sequence once migration ownership is approved:

```powershell
$env:DATABASE_URL="postgresql://quickvet_test:quickvet_test@localhost:5432/quickvet_test"
npx prisma migrate dev --name init_persistence --create-only --schema prisma/schema.prisma
npx prisma validate --schema prisma/schema.prisma
```

After a migration is reviewed:

```powershell
npx prisma migrate deploy --schema prisma/schema.prisma
```

Expected result:

- migration SQL matches reviewed schema intent;
- no real data is required;
- migration can be applied in a disposable database;
- generated tables preserve tenant boundaries.

Do not run destructive reset commands outside a disposable database.

## Stage 3 - Repository Integration Tests

When repository adapters exist, integration tests should create fake data only:

- `org_alpha`;
- `org_beta`;
- one user active only in `org_alpha`;
- one user active only in `org_beta`;
- veterinarian, student and attendant profiles;
- validation evidence files;
- trial usage events;
- subscription and webhook events;
- audit logs for allowed and denied actions.

No real patient, tutor, CRMV document, RA file, clinical history, image, audio, PDF, payment credential or provider payload may be used.

## Required Test Cases

| ID | Area | Scenario | Expected result |
| --- | --- | --- | --- |
| PVR-001 | Prisma syntax | Run `prisma validate` | Schema validates without relation errors |
| PVR-002 | Migration boundary | Check repo after validation | No migration is committed before approval |
| PVR-003 | Tenant root | Create two organizations | Private resources remain scoped to one organization |
| PVR-004 | Membership uniqueness | Insert duplicate membership for same user and org | Duplicate is rejected or converted to update flow |
| PVR-005 | Role vs profile | Owner without approved clinical profile requests advanced clinical access | Access is denied |
| PVR-006 | Evidence file scope | Tenant A profile links tenant B file | Write is rejected |
| PVR-007 | Trial idempotency | Same usage idempotency key is replayed | Counter increments once |
| PVR-008 | Assistant reply counting | Store `ASSISTANT_REPLY` event | Event is non-counted by policy |
| PVR-009 | Trial limit | Consume 30 counted interactions | Trial blocks clinical interactions after limit |
| PVR-010 | Trial days | Advance beyond 7 days | Trial blocks clinical interactions by date |
| PVR-011 | Billing webhook idempotency | Same provider event id is replayed | Event processes once |
| PVR-012 | File metadata | Store file record | Bytes and raw document content are absent from DB |
| PVR-013 | Audit tenant requirement | Tenant-scoped audit without organization id | Write is rejected by audit policy |
| PVR-014 | Audit minimization | Audit metadata includes raw clinical text or token | Write is rejected or redacted before storage |
| PVR-015 | Cross-tenant reads | User from tenant A reads tenant B file, billing or audit data | Read returns deny or not found without leakage |
| PVR-016 | BigInt serialization | Expose file size through API boundary | Response serializes safely |
| PVR-017 | Soft deletion | Delete/anonymize a user | Email, membership and audit behavior follows approved lifecycle |
| PVR-018 | Naming alignment | Run contract checks | Docs, scripts and schema agree on `AuditLog` or a documented `AuditEvent` DTO distinction |

## Same-Tenant Consistency Assertions

Future tests must verify these same-tenant invariants:

- `ClinicalProfileEvidence.fileId` belongs to the same organization as the linked `ClinicalProfile`.
- `TrialUsageEvent.trialAccountId` belongs to the same organization as `TrialUsageEvent.organizationId`.
- `TrialUsageEvent.fileId`, when present, belongs to the same organization as the usage event.
- `FileRecord.ownerUserId`, when present, is authorized through membership or an approved ownership policy.
- tenant-scoped audit targets must belong to the same organization as `AuditLog.organizationId`.

## Sensitive Data Assertions

Tests must fail if the schema, repositories or fixtures store:

- password;
- token;
- cookie;
- raw API key;
- JWT;
- raw WhatsApp payload;
- raw clinical message body;
- full prompt;
- PDF, image, audio or exam contents;
- full CRMV, RA or institutional document text;
- payment card data.

## Required Review Gates

Before any production-like migration:

1. Prisma schema validates.
2. Migration SQL preview is reviewed.
3. Tenant isolation tests exist for every private resource.
4. Trial counting tests cover day limit, message limit and idempotency.
5. Billing webhook tests cover duplicate and out-of-order events.
6. File tests confirm metadata-only storage and private access policy.
7. Audit tests confirm minimization and tenant scope.
8. Clinical safety reviewers confirm that persistence does not grant clinical access by role alone.

## Exit Criteria

This roadmap is complete when future threads can run one clear path:

```text
static checks
  -> prisma validate
  -> migration SQL preview
  -> disposable database migration
  -> repository integration tests
  -> security and clinical safety review
```

Until then, `prisma/schema.prisma` remains a draft planning artifact.
