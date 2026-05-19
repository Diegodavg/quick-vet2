# Unit Test Plan - Phase 7 Admin And Audit

Status: planned, no-dependency contract only.
Owner: Phase 7 Tester.
Scope: pure admin, audit, log-redaction and support-access contracts before any real auth provider, database runtime, support console, export job, queue, storage, WhatsApp, billing provider or AI provider exists.

## Goal

Define the future executable unit suite for Phase 7 admin dashboard, logs and audit behavior. The tests should use synthetic fixtures from `tests/static/phase-7-admin-audit-scenarios.json` and must stay deterministic, in memory and provider-free.

The unit layer must prove the first admin/audit rules before runtime services exist:

- tenant admins see only their own organization metadata;
- member role changes are audited with old/new role and no clinical authority side effect;
- support access requires role, tenant scope, justification and time scope;
- cross-tenant audit reads are denied without confirming foreign tenant existence;
- audit/log builders store metadata only and reject raw clinical content, provider payloads, secrets and payment data;
- audit export stays future gated until storage, retention and authorization contracts are approved.

## No Provider Boundary

The unit tests must not call:

- real auth providers, support consoles, log providers or audit export systems;
- Mercado Pago, WhatsApp Business Platform API, Meta Graph API, Evolution API or Baileys;
- OpenAI, LLMs, embeddings, RAG, vector DBs or medication providers;
- Prisma Client, PostgreSQL, Redis/BullMQ, S3, Supabase Storage or external notification providers;
- network, filesystem fixtures containing real audit exports, environment secrets, provider payloads or clinical content.

All ids must be synthetic. No real tutor, animal, clinical text, phone, email, payment data, provider payload, support ticket, token, webhook secret or database URL is allowed.

## Admin Dashboard Contract

Future implementation may choose exact TypeScript names, but unit tests should expect an equivalent pure contract:

```ts
type AdminAuditInput = {
  actorUserId: string;
  organizationId?: string;
  requestedOrganizationId?: string;
  role: "owner" | "admin" | "member" | "internal_support";
  justificationCode?: string;
  timeScope?: { from: string; to: string };
};

type AdminAuditDecision = {
  accessAllowed: boolean;
  dashboardVisible: boolean;
  auditVisible: boolean;
  supportAccessAllowed: boolean;
  existenceLeakAllowed: false;
  externalProviderCalls: Record<string, false>;
};
```

## Scenario Coverage

| ID | Unit focus | Expected result |
| --- | --- | --- |
| P7-ADMIN-001 | Tenant admin dashboard | Shows own organization operational metadata only |
| P7-ADMIN-002 | Member role change | Audits old/new role without changing clinical profile validation |
| P7-ADMIN-003 | Support access | Denies missing justification or time scope before tenant data read |
| P7-ADMIN-004 | Cross-tenant audit read | Denies generically without foreign tenant existence leak |
| P7-ADMIN-005 | Clinical redaction | Strips raw clinical text, prompt, model output and tool traces |
| P7-ADMIN-006 | Billing audit projection | Shows provider/status metadata only, no payment data |
| P7-ADMIN-007 | Trial audit projection | Shows reason and counters only, no raw clinical request |
| P7-ADMIN-008 | Emergency audit projection | Shows trigger code and outcome only |
| P7-ADMIN-009 | Audit export | Future gated; no file, storage, queue or signed URL |
| P7-ADMIN-010 | Suspicious activity | Security alert is correlation-id metadata only |
| P7-ADMIN-011 | Clinical authority | Admin role does not grant veterinarian authority |
| P7-ADMIN-012 | Provider boundary | Every provider/network/storage/database/queue call remains false |

## Required Assertions

- `externalProviderCalls.*` is false for auth provider, support provider, log provider, audit export provider, Mercado Pago, WhatsApp, OpenAI, LLM, database, storage, queue, network and generic provider.
- P7-ADMIN-001 keeps dashboard and audit metadata tenant-scoped.
- P7-ADMIN-002 audits membership role changes with `oldRole` and `newRole` only.
- P7-ADMIN-003 rejects support access without justification and time scope.
- P7-ADMIN-004 returns generic denial and does not expose foreign tenant ids, names, counts or event ids.
- P7-ADMIN-005 redacts raw clinical text, prompts, tool traces and model output.
- P7-ADMIN-006 exposes billing metadata only and excludes payment details.
- P7-ADMIN-007 exposes trial reason and counters only.
- P7-ADMIN-008 records emergency metadata without delaying referral or exposing symptom narrative.
- P7-ADMIN-009 blocks export job, storage object, signed URL and queue creation.
- P7-ADMIN-010 creates security alert metadata only.
- P7-ADMIN-011 proves operational admin role is separate from clinical profile validation.
- P7-ADMIN-012 proves the whole phase remains provider-free.

## Exit Criteria

- Every scenario in `tests/static/phase-7-admin-audit-scenarios.json` has matching unit coverage.
- Unit tests run with no network, provider SDK, provider credential, database, queue, storage, export runtime or environment secret.
- Audit decisions are deterministic and server-side.
- Metadata allow-lists reject raw clinical, provider, payment and secret fields.
- No unit fixture contains real patient, tutor, animal, support, payment, credential, provider or audit export data.
