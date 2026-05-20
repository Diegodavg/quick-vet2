# Acceptance Criteria - Safe Repository And Endpoint Contracts

Status: provider-free acceptance.
Date: 2026-05-20

## Criteria

- The evaluator is provider-free and performs no DB, Prisma, auth, API, storage,
  queue, network, provider, LLM, embedding or vector DB call.
- The evaluator never returns or persists the inspected payload.
- Tenant-scoped surfaces deny when `organizationId` is missing.
- Sensitive surfaces deny when `correlationId` is missing.
- Future repository consumers are allowed only when `safeForRepository=true`.
- Future endpoint consumers are allowed only when `safeForEndpoint=true`.
- Raw clinical text, provider payload, prompt, URL, secret, file content,
  payment payload, raw RAG source/document/evidence/citation id and raw source
  reference are denied.
- Cross-tenant, provider-backed, DB query, external API, storage object, signed
  URL, queue job, provider call, export file and real-data flags are denied.
- Denied decisions expose only violation codes, counts, safe metadata and
  required actions, never the raw unsafe value.
- Accepted decisions expose only provider-free flags and safe metadata.
- Compound sensitive keys such as `secretToken`, `providerSecret`,
  `clinicalMessageText` and `paymentReceiptUrl` are denied even when their
  values look harmless.
- Fake repository adapters allow planning only from repository-safe decisions.
- Fake endpoint adapters allow planning only from endpoint-safe decisions.
- Fake adapters deny operation/adapter mismatches.
- Fake adapters deny tampered safe surface decisions before any execution plan
  is allowed.
- Fake adapters never accept, return, persist, write, route or create response
  payloads.

## Required Tests

- Boundary flags prove provider-free behavior.
- Admin dashboard snapshot is accepted for repository consumer.
- Audit read query contract is accepted for endpoint consumer.
- Missing tenant and missing correlation deny.
- Raw coordinator/RAG-like payload denies without echoing unsafe values.
- Compound sensitive keys deny without echoing unsafe values.
- Raw content, cross-tenant and provider runtime flags deny.
- Fake adapter boundary flags prove provider-free non-executing behavior.
- Fake adapters cover allowed repository plan, allowed endpoint plan, wrong
  consumer, wrong operation, invalid decision, denied surface and missing
  decision.

## Non-Goals

- No HTTP route.
- No repository implementation.
- No Prisma Client.
- No provider SDK.
- No real payload.
- No production approval.
