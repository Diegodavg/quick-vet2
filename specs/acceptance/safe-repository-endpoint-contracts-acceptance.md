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
- DTO schemas allow only approved top-level keys for
  `admin_dashboard_snapshot`, `audit_read_query`, `future_export_manifest` and
  `rag_safe_surface_projection`.
- DTO schemas allow only approved top-level keys for
  `billing_safe_metadata`, `files_safe_metadata`, `whatsapp_safe_metadata` and
  `admin_support_access`.
- DTO evaluation denies missing tenant scope and missing correlation id.
- DTO evaluation denies unsupported surfaces until a dedicated schema exists.
- DTO evaluation denies nested raw clinical, prompt, provider, URL, secret,
  payment and source/reference fields.
- DTO evaluation denies raw support ticket identifiers such as
  `supportTicketId` and `ticketId`.
- DTO evaluation denies runtime flags true at any depth.
- DTO decisions never return payload, unknown keys, required keys or unsafe
  values.
- Composed gate requires DTO decision, safe surface decision and fake adapter
  plan before allow.
- Composed gate denies surface, consumer, tenant, correlation, adapter and
  operation mismatches.
- Composed gate denies forged decisions with inconsistent versions, runtime
  flags, payload flags or execution flags.
- Composed gate never accepts, returns, persists, writes, routes or creates
  response payloads.
- In-memory port planning requires `allow_composed_gate`.
- In-memory repository port denies endpoint gates, wrong adapters, wrong
  surfaces and wrong operations.
- In-memory endpoint port denies repository gates, wrong adapters, wrong
  surfaces and wrong operations.
- In-memory port planning denies forged composed gates with provider/runtime or
  payload/execution flags.
- In-memory port plans never create in-memory storage, accept payload, return
  payload, persist, write, route or create response payloads.
- `storageProviderConfigured=true` and `urlReturned=true` are explicit runtime
  violations before any safe surface can reach a port plan.
- Local fake adapter planning requires `allow_in_memory_port_plan`.
- Local fake repository planning denies endpoint port plans.
- Local fake endpoint planning denies repository port plans.
- Local fake adapter planning denies wrong surface and wrong operation.
- Local fake adapter planning denies forged port plans with stale version,
  wrong outcome, missing surface, missing operation, missing tenant metadata,
  missing correlation metadata or runtime/execution flags.
- Local fake adapter plans never create runtime, create in-memory storage,
  accept payload, return payload, persist, write, route or create response
  payloads.
- Local fake adapter denials never echo unsafe values from forged
  `requiredActions`.
- Local fake runtime dry-run requires `allow_local_fake_adapter_plan`.
- Local fake repository runtime denies endpoint adapter plans.
- Local fake endpoint runtime denies repository adapter plans.
- Local fake runtime denies wrong surface and wrong operation.
- Local fake runtime denies forged adapter plans with stale version, wrong
  outcome, missing surface, missing operation, missing tenant metadata, missing
  correlation metadata or runtime/execution flags.
- Local fake runtime dry-runs never accept payload, return payload, persist
  payload, create in-memory storage, write repository data, execute route
  handlers or create response payloads.
- Local fake runtime receipts never include tenant, correlation, payload, raw
  clinical content, provider payload, URL, payment data or secrets.
- Local fake runtime denials never echo unsafe values from forged `reasons` or
  forged `requiredActions`.
- Repository/endpoint interface binding requires
  `allow_local_fake_runtime_dry_run`.
- Repository interface denies endpoint dry-runs.
- Endpoint interface denies repository dry-runs.
- Repository/endpoint interface denies wrong surface and wrong operation.
- Repository/endpoint interface denies dry-runs with stale version, wrong
  outcome, `dryRunExecuted=false`, forged receipt, missing surface, missing
  operation, missing tenant metadata, missing correlation metadata or
  runtime/execution flags.
- Repository/endpoint interface contracts never accept payload, return payload,
  persist payload, create in-memory storage, write repository data, execute
  route handlers or create response payloads.
- Repository/endpoint interface denials never echo unsafe values from forged
  `reasons` or forged `requiredActions`.
- Repository/endpoint shell binding requires
  `allow_provider_free_interface_contract`.
- Repository shell denies endpoint interfaces.
- Endpoint shell denies repository interfaces.
- Repository/endpoint shell denies wrong surface and wrong operation.
- Repository/endpoint shell denies interfaces with stale version, wrong
  outcome, `dryRunVerified=false`, `interfaceContractReady=false`, missing
  surface, missing operation, missing tenant metadata, missing correlation
  metadata or runtime/execution flags.
- Repository/endpoint shell contracts never expose future methods, accept
  payload, return payload, persist payload, create in-memory storage, write
  repository data, execute route handlers or create response payloads.
- Repository/endpoint shell denials never echo unsafe values from forged
  `reasons` or forged `requiredActions`.
- Repository/endpoint method descriptor binding requires
  `allow_provider_free_shell_contract`.
- Repository method descriptor denies endpoint shells.
- Endpoint method descriptor denies repository shells.
- Repository/endpoint method descriptor denies wrong surface, wrong operation
  and mismatched method descriptor operation.
- Repository/endpoint method descriptor denies shells with stale version, wrong
  outcome, `interfaceVerified=false`, `shellContractReady=false`, missing
  surface, missing operation, missing tenant metadata, missing correlation
  metadata or runtime/execution flags.
- Repository/endpoint method descriptor contracts never expose future methods,
  make methods callable, bind handlers, accept payload, return payload, persist
  payload, create in-memory storage, write repository data, execute route
  handlers or create response payloads.
- Repository/endpoint method descriptor denials never echo unsafe values from
  forged `reasons` or forged `requiredActions`.
- Repository/endpoint method registry requires at least one
  `allow_provider_free_method_descriptor`.
- Repository method registry denies endpoint method descriptors.
- Endpoint method registry denies repository method descriptors.
- Repository/endpoint method registry denies duplicate method descriptors.
- Repository/endpoint method registry denies wrong surface and missing required
  operation.
- Repository/endpoint method registry denies descriptors with stale version,
  wrong outcome, `shellVerified=false`, `methodDescriptorReady=false`, missing
  surface, mismatched operation/methodOperation, missing tenant metadata,
  missing correlation metadata or runtime/execution flags.
- Repository/endpoint method registry contracts never expose future methods,
  make methods callable, bind handlers, accept payload, return payload, persist
  payload, create in-memory storage, write repository data, execute route
  handlers or create response payloads.
- Repository/endpoint method registry denials never echo unsafe values from
  forged `reasons` or forged `requiredActions`.
- Adapter readiness manifest requires
  `allow_provider_free_method_registry`.
- Repository adapter readiness manifest denies endpoint method registries.
- Endpoint adapter readiness manifest denies repository method registries.
- Adapter readiness manifest denies provider configuration attempts in this
  provider-free layer.
- Adapter readiness manifest denies wrong surface and missing required
  operation.
- Adapter readiness manifest denies registries with stale version, wrong
  outcome, `descriptorsVerified=false`, `methodRegistryReady=false`, missing
  surface, mismatched operation count, missing tenant metadata, missing
  correlation metadata or runtime/execution flags.
- Adapter readiness manifest contracts never accept provider configuration,
  enable adapter runtime, make adapters callable, expose future methods, make
  methods callable, bind handlers, accept payload, return payload, persist
  payload, create in-memory storage, write repository data, execute route
  handlers or create response payloads.
- Adapter readiness manifest denials never echo unsafe values from forged
  `reasons` or forged `requiredActions`.
- Static safe-surface boundary check requires explicit allow-listed imports for
  every file in the chain.
- Static safe-surface boundary check denies parent-directory imports.
- Static safe-surface boundary check denies provider/runtime import fragments
  such as Prisma, Next routes, storage, queue, auth, observability, network,
  provider SDKs, LLM, embeddings and vector DB modules.
- Static safe-surface boundary check denies forbidden runtime markers such as
  `fetch(`, `process.env`, provider clients, storage clients, queue clients and
  browser storage APIs.
- Static safe-surface boundary check requires boundary markers for contract,
  DTO, adapter, composed gate, in-memory port and local fake adapter files.
- Static safe-surface boundary check fails if provider-free/non-executing flags
  are set to `true` in the safe-surface chain.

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
- DTO tests cover provider-free boundary, positive admin dashboard, positive
  audit read query, positive future export manifest, positive RAG safe
  projection, missing tenant, missing correlation, unknown key, nested RAG raw
  reference, nested runtime flag and unsupported surface.
- DTO tests cover positive billing/files/WhatsApp/support metadata, tenant and
  correlation denial for those surfaces, nested unsafe keys, unsafe values,
  runtime true flags and no echo of unsafe fixture values.
- Composed gate tests cover provider-free boundary, happy repository path,
  missing decisions, DTO/safe surface/adapter denials, surface mismatch,
  consumer mismatch, tenant mismatch, correlation mismatch, adapter mismatch,
  forged decisions and no echo of unsafe values.
- In-memory port tests cover provider-free boundary, happy repository path,
  happy endpoint path, missing gate, denied gate, wrong consumer, wrong adapter,
  wrong surface, wrong operation, forged composed gate and no echo of unsafe
  values.
- Safe surface contract tests cover provider runtime denials for
  `storageProviderConfigured` and `urlReturned`.
- Local fake adapter tests cover provider-free boundary, happy repository path,
  happy endpoint path, every provider-free operation family, missing plan,
  denied plan, wrong port, wrong surface, wrong operation, stale version,
  wrong outcome, missing surface, missing operation, missing tenant metadata,
  missing correlation metadata, runtime/execution forged flags and no echo of
  unsafe values.
- Local fake runtime tests cover provider-free boundary, happy repository dry
  run, happy endpoint dry run, every provider-free operation family, missing
  plan, denied plan, wrong runtime, wrong surface, wrong operation, stale
  version, wrong outcome, missing surface, missing operation, missing tenant
  metadata, runtime/execution forged flags and no echo of unsafe values.
- Repository/endpoint interface tests cover provider-free boundary, happy
  repository binding, happy endpoint binding, every provider-free operation
  family, missing dry-run, denied dry-run, wrong interface, wrong surface, wrong
  operation, stale version, wrong outcome, `dryRunExecuted=false`, missing
  tenant metadata, forged receipt, runtime/execution forged flags and no echo
  of unsafe values.
- Repository/endpoint shell tests cover provider-free boundary, happy
  repository shell, happy endpoint shell, every provider-free operation family,
  missing interface, denied interface, wrong shell, wrong surface, wrong
  operation, stale version, wrong outcome, not-ready interface, missing tenant
  metadata, runtime/execution forged flags and no echo of unsafe values.
- Repository/endpoint method descriptor tests cover provider-free boundary,
  happy repository descriptor, happy endpoint descriptor, every provider-free
  operation family, missing shell, denied shell, wrong descriptor, wrong
  surface, wrong operation, mismatched method operation, stale version, wrong
  outcome, not-ready shell, missing tenant metadata, runtime/execution forged
  flags and no echo of unsafe values.
- Repository/endpoint method registry tests cover provider-free boundary, happy
  repository registry, happy endpoint registry, every provider-free operation
  family, empty registry, denied descriptor, wrong registry, duplicate
  descriptor, wrong surface, missing required operation, stale version, wrong
  outcome, not-ready descriptor, missing tenant metadata, runtime/execution
  forged flags and no echo of unsafe values.
- Adapter readiness manifest tests cover provider-free boundary, happy
  repository manifest, happy endpoint manifest, every provider-free operation
  family, missing registry, denied registry, provider configuration denial,
  wrong manifest, wrong surface, missing required operation, stale version,
  wrong outcome, not-ready registry, missing tenant metadata, mismatched counts,
  runtime/execution forged flags and no echo of unsafe values.
- Static safe-surface boundary tests run through
  `scripts/check-safe-surface-boundary.mjs` and cover expected file existence,
  required markers, import allow-lists, forbidden imports, forbidden runtime
  markers and false runtime flags.

## Non-Goals

- No HTTP route.
- No repository implementation.
- No Prisma Client.
- No provider SDK.
- No real payload.
- No production approval.
