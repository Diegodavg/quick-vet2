# Feature Spec - Safe Repository And Endpoint Contracts

Status: provider-free post-Phase 8 hardening.
Date: 2026-05-20

## Goal

Define a reusable gate for future repositories, endpoints, queues, support
views, exports and observability sinks so they consume only safe surfaces, not
internal rich packages or raw provider/clinical payloads.

## In Scope

- Provider-free evaluator for safe surface payloads.
- Consumers: repository, endpoint, queue, support, export and observability.
- Surfaces: admin dashboard, admin support access, audit event draft, audit
  read query, future export manifest, RAG safe projection, billing/files/
  WhatsApp safe metadata.
- Tenant scope and correlation id requirements.
- Runtime denial for raw content, cross-tenant flags, provider/DB/storage/queue/
  export activity and raw RAG identifiers/references.

## Out Of Scope

- Real HTTP route handlers.
- Real repositories or Prisma Client.
- Database reads/writes.
- Storage, queue, provider, observability or support tooling.
- Real user, clinical, billing, file or provider data.

## Functional Contract

`evaluateSafeSurfaceContract` accepts:

- surface name;
- intended consumer;
- server-resolved `organizationId`;
- server-generated `correlationId`;
- payload already projected by a domain-specific safe surface.

It returns:

- allow/deny outcome;
- `safeForRepository` or `safeForEndpoint` when consumer-specific approval
  matches;
- violation codes and counts;
- provider-free flags proving no payload was persisted, returned or sent to a
  provider;
- `metadataRedacted` safe for audit/governance.

## Safety Rules

- Missing tenant scope denies before payload use.
- Missing correlation id denies before payload use.
- Raw clinical text, provider payloads, prompts, URLs, secrets, file content,
  payment payloads and raw RAG IDs/references deny.
- Flags that claim provider, DB, storage, queue, signed URL, export file or real
  data activity deny.
- `allowed=true` is not enough: repository code must check `safeForRepository`;
  endpoint code must check `safeForEndpoint`.

## Handoff

The next implementation slice may create typed DTOs per safe surface. It must
still avoid real database, route handler, provider SDK, storage, queue,
observability and real data.

## Provider-Free Fake Adapters

`planProviderFreeSafeSurfaceAdapter` turns a safe surface decision into a
non-executing plan for future repository or endpoint boundaries.

Rules:

- `fake_repository` requires `safeForRepository=true`.
- `fake_endpoint` requires `safeForEndpoint=true`.
- repository operations (`append_audit_event`, `store_admin_snapshot`,
  `store_safe_projection`) cannot run through endpoint adapters;
- endpoint operations (`plan_export_manifest`, `return_safe_projection`,
  `return_safe_status`) cannot run through repository adapters;
- adapter plans never accept, return, persist or execute payloads;
- adapter plans re-check safe decision invariants, including contract version,
  tenant scope, correlation id, provider-free flags and raw-content flags.

The fake adapters are not repositories, endpoints or fakes over real providers.
They are a contract bridge that proves future implementation layers cannot skip
the safe surface decision.

## Safe Surface DTO Schemas

Before any fake adapter becomes an in-memory port or runtime adapter, each safe
surface must pass a DTO schema gate.

First supported schemas:

- `admin_dashboard_snapshot`;
- `audit_read_query`;
- `future_export_manifest`;
- `rag_safe_surface_projection`.

Second supported schemas:

- `billing_safe_metadata`;
- `files_safe_metadata`;
- `whatsapp_safe_metadata`;
- `admin_support_access`.

Rules:

- DTO evaluation requires server-resolved `organizationId`.
- DTO evaluation requires server-generated `correlationId`.
- Unsupported surfaces deny until they receive a schema.
- Unknown top-level keys deny.
- Nested keys associated with raw clinical content, provider payload, prompt,
  URL, secret, payment or raw RAG/source/reference deny.
- Values that look like URLs, tokens, provider payloads, prompts, payment data
  or raw clinical content deny.
- Runtime flags true at any depth deny.
- Decisions never return payload, unknown keys, required keys or unsafe values.

Billing, files, WhatsApp and support DTOs remain provider-free metadata gates.
They do not grant clinical access, issue storage URLs, accept webhooks in
production, process payments, open support sessions, write audit records or
call external providers. They only approve minimized DTO shapes for future
repository/endpoint composition.

## Composed Gate

`evaluateSafeSurfaceComposedGate` is the required bridge before any future
in-memory port, repository or endpoint boundary.

It requires:

- approved DTO decision;
- approved safe surface contract decision;
- approved fake adapter plan.

It denies when:

- any decision is missing or denied;
- versions or provider-free invariants are tampered;
- `surface`, `consumer`, tenant scope, correlation id, adapter or operation do
  not match;
- any decision claims payload return/persistence, repository write, route
  execution, response body creation, provider calls, DB, storage, queue,
  network or real data.

The composed gate does not receive, return, persist or log payload. It emits
only a provider-free decision for future port planning.

## In-Memory Port Plan

`planProviderFreeInMemorySafeSurfacePort` is the first allowed consumer after
the composed gate. It is still a plan, not a repository, endpoint, route,
cache, database adapter or provider adapter.

It requires:

- `gateDecision.allowed=true`;
- `gateDecision.outcome=allow_composed_gate`;
- current composed gate version;
- all provider-free and non-executing flags false.

Port mapping:

- `in_memory_repository_port` requires `consumer=repository` and
  `adapter=fake_repository`;
- `in_memory_endpoint_port` requires `consumer=endpoint` and
  `adapter=fake_endpoint`;
- `expectedSurface` and `expectedOperation`, when provided, must match the
  composed gate.

The port plan never accepts payload, returns payload, persists payload, creates
in-memory storage, writes repository data, executes route handlers, creates
response bodies, calls providers, queries DB, calls storage, creates queue jobs
or requires real data.

Future manifest runtime flags such as `storageProviderConfigured` and
`urlReturned` are safe only when false. If true, they must deny before a port
plan can be allowed.

## Local Fake Adapter Plan

`planProviderFreeLocalSafeSurfaceFakeAdapter` is a plan-only bridge after the
in-memory port. It is not a fake runtime, repository, endpoint, cache, storage
adapter, route handler or provider adapter.

It requires:

- `SafeSurfaceInMemoryPortPlan`;
- `portPlan.allowed=true`;
- `portPlan.outcome=allow_in_memory_port_plan`;
- current in-memory port plan version;
- `surface`, `operation`, tenant metadata and correlation metadata;
- all provider-free and non-executing flags false.

Adapter mapping:

- `local_fake_repository` requires `in_memory_repository_port`;
- `local_fake_endpoint` requires `in_memory_endpoint_port`;
- `expectedSurface` and `expectedOperation`, when provided, must match the port
  plan.

The local fake adapter plan never accepts payload, returns payload, persists
payload, creates a local fake runtime, creates in-memory storage, writes
repository data, executes route handlers, creates response bodies, calls
providers, queries DB, calls storage, creates queue jobs or requires real data.

Denied plans use fixed safe actions and metadata. They must not echo unsafe
strings from forged `requiredActions`, raw payloads, clinical content, URLs,
provider data or secrets.

## Local Fake Runtime Dry Run

`runProviderFreeLocalSafeSurfaceFakeRuntime` is the first controlled execution
point after the local fake adapter plan.

It requires:

- `SafeSurfaceLocalFakeAdapterPlan`;
- `adapterPlan.allowed=true`;
- `adapterPlan.outcome=allow_local_fake_adapter_plan`;
- current local fake adapter plan version;
- `surface`, `operation`, tenant metadata and correlation metadata;
- all provider-free and non-executing flags false.

Runtime mapping:

- `local_fake_repository_runtime` requires `local_fake_repository`;
- `local_fake_endpoint_runtime` requires `local_fake_endpoint`;
- `expectedSurface` and `expectedOperation`, when provided, must match the
  adapter plan.

The dry-run emits only an enum-based receipt for the approved runtime, surface
and operation. It never accepts payload, returns payload, persists payload,
creates in-memory storage, writes repository data, executes route handlers,
creates response bodies, calls providers, queries DB, calls storage, creates
queue jobs, calls LLMs, uses embeddings, uses vector DBs or requires real data.

Denied dry-runs use fixed safe actions and metadata. They must not echo unsafe
strings from forged `reasons`, forged `requiredActions`, raw payloads, clinical
content, URLs, provider data or secrets.

## Repository/Endpoint Interface Contract

`bindProviderFreeSafeSurfaceRepositoryEndpointInterface` is a provider-free
contract for future repository and endpoint layers.

It requires:

- `SafeSurfaceLocalFakeRuntimeDryRun`;
- `dryRun.allowed=true`;
- `dryRun.outcome=allow_local_fake_runtime_dry_run`;
- current local fake runtime version;
- `dryRunExecuted=true`;
- enum-only dry-run receipt;
- `surface`, `operation`, tenant metadata and correlation metadata;
- all provider-free and non-executing flags false.

Interface mapping:

- `provider_free_repository_interface` requires
  `local_fake_repository_runtime`;
- `provider_free_endpoint_interface` requires `local_fake_endpoint_runtime`;
- `expectedSurface` and `expectedOperation`, when provided, must match the
  dry-run.

The interface contract never accepts payload, returns payload, persists payload,
creates in-memory storage, writes repository data, executes route handlers,
creates response bodies, calls providers, queries DB, calls storage, creates
queue jobs, calls LLMs, uses embeddings, uses vector DBs or requires real data.

Denied interface contracts use fixed safe actions and metadata. They must not
echo unsafe strings from forged `reasons`, forged `requiredActions`, raw
payloads, clinical content, URLs, provider data or secrets.

## Repository/Endpoint Shell Contracts

`bindProviderFreeSafeSurfaceRepositoryEndpointShell` is a provider-free shell
contract for future repository and endpoint adapter layers.

It requires:

- `SafeSurfaceRepositoryEndpointInterfaceContract`;
- `interfaceContract.allowed=true`;
- `interfaceContract.outcome=allow_provider_free_interface_contract`;
- current interface contract version;
- `dryRunVerified=true`;
- `interfaceContractReady=true`;
- `surface`, `operation`, tenant metadata and correlation metadata;
- all provider-free and non-executing flags false.

Shell mapping:

- `provider_free_repository_shell` requires
  `provider_free_repository_interface`;
- `provider_free_endpoint_shell` requires `provider_free_endpoint_interface`;
- `expectedSurface` and `expectedOperation`, when provided, must match the
  interface contract.

The shell contract never exposes future methods, accepts payload, returns
payload, persists payload, creates in-memory storage, writes repository data,
executes route handlers, creates response bodies, calls providers, queries DB,
calls storage, creates queue jobs, calls LLMs, uses embeddings, uses vector DBs
or requires real data.

Denied shell contracts use fixed safe actions and metadata. They must not echo
unsafe strings from forged `reasons`, forged `requiredActions`, raw payloads,
clinical content, URLs, provider data or secrets.

## Repository/Endpoint Method Descriptor Contracts

`describeProviderFreeSafeSurfaceRepositoryEndpointMethod` is a provider-free
descriptor contract for future repository and endpoint method layers.

It requires:

- `SafeSurfaceRepositoryEndpointShellContract`;
- `shellContract.allowed=true`;
- `shellContract.outcome=allow_provider_free_shell_contract`;
- current shell contract version;
- `interfaceVerified=true`;
- `shellContractReady=true`;
- `surface`, `operation`, tenant metadata and correlation metadata;
- method descriptor operation matching the approved shell operation;
- all provider-free and non-executing flags false.

Descriptor mapping:

- `provider_free_repository_method_descriptor` requires
  `provider_free_repository_shell`;
- `provider_free_endpoint_method_descriptor` requires
  `provider_free_endpoint_shell`;
- repository method descriptors map only to repository operations:
  `append_audit_event`, `store_admin_snapshot`, `store_safe_projection`;
- endpoint method descriptors map only to endpoint operations:
  `plan_export_manifest`, `return_safe_projection`, `return_safe_status`;
- `expectedSurface` and `expectedOperation`, when provided, must match the
  shell contract.

The method descriptor contract never exposes future methods, makes methods
callable, binds handlers, accepts payload, returns payload, persists payload,
creates in-memory storage, writes repository data, executes route handlers,
creates response bodies, calls providers, queries DB, calls storage, creates
queue jobs, calls LLMs, uses embeddings, uses vector DBs or requires real data.

Denied method descriptor contracts use fixed safe actions and metadata. They
must not echo unsafe strings from forged `reasons`, forged `requiredActions`,
raw payloads, clinical content, URLs, provider data or secrets.

## Repository/Endpoint Method Registry Contracts

`registerProviderFreeSafeSurfaceRepositoryEndpointMethods` is a provider-free
registry contract for approved future repository and endpoint method
descriptors.

It requires:

- at least one `SafeSurfaceRepositoryEndpointMethodDescriptorContract`;
- every descriptor with `allowed=true`;
- every descriptor with `outcome=allow_provider_free_method_descriptor`;
- current method descriptor contract version;
- `shellVerified=true`;
- `methodDescriptorReady=true`;
- `surface`, `operation`, tenant metadata and correlation metadata;
- descriptor `operation` matching `methodOperation`;
- no duplicate method descriptors in the same registry;
- required operations, when provided, present in the descriptor list;
- all provider-free and non-executing flags false.

Registry mapping:

- `provider_free_repository_method_registry` requires only
  `provider_free_repository_method_descriptor`;
- `provider_free_endpoint_method_registry` requires only
  `provider_free_endpoint_method_descriptor`;
- `expectedSurface`, when provided, must match every descriptor in the
  registry.

The method registry contract never exposes future methods, makes methods
callable, binds handlers, accepts payload, returns payload, persists payload,
creates in-memory storage, writes repository data, executes route handlers,
creates response bodies, calls providers, queries DB, calls storage, creates
queue jobs, calls LLMs, uses embeddings, uses vector DBs or requires real data.

Denied method registry contracts use fixed safe actions and metadata. They must
not echo unsafe strings from forged `reasons`, forged `requiredActions`, raw
payloads, clinical content, URLs, provider data or secrets.

## Adapter Readiness Manifest Contracts

`createProviderFreeSafeSurfaceAdapterReadinessManifest` is a provider-free
readiness manifest for future repository and endpoint adapter implementations.

It requires:

- `SafeSurfaceRepositoryEndpointMethodRegistryContract`;
- registry with `allowed=true`;
- registry with `outcome=allow_provider_free_method_registry`;
- current method registry contract version;
- `descriptorsVerified=true`;
- `methodRegistryReady=true`;
- `surface`, tenant metadata and correlation metadata;
- required operations, when provided, present in the registry;
- all provider-free and non-executing flags false;
- no provider configuration request in this layer.

Manifest mapping:

- `provider_free_repository_adapter_readiness_manifest` requires only
  `provider_free_repository_method_registry`;
- `provider_free_endpoint_adapter_readiness_manifest` requires only
  `provider_free_endpoint_method_registry`;
- `expectedSurface`, when provided, must match the method registry.

The adapter readiness manifest contract never accepts provider configuration,
enables adapter runtime, makes adapters callable, exposes future methods, makes
methods callable, binds handlers, accepts payload, returns payload, persists
payload, creates in-memory storage, writes repository data, executes route
handlers, creates response bodies, calls providers, queries DB, calls storage,
creates queue jobs, calls LLMs, uses embeddings, uses vector DBs or requires
real data.

Denied adapter readiness manifest contracts use fixed safe actions and
metadata. They must not echo unsafe strings from forged `reasons`, forged
`requiredActions`, raw payloads, clinical content, URLs, provider data or
secrets.

## Static Boundary Guard

`check-safe-surface-boundary` is the static guard for the whole safe-surface
chain.

It validates:

- each safe-surface file exists;
- required boundary markers and exported planner/evaluator names are present;
- relative imports match the allow-list for that file;
- parent-directory imports are denied;
- forbidden provider/runtime import fragments are absent;
- forbidden runtime markers such as `fetch(`, `process.env`, provider clients,
  storage clients, queue clients and browser storage APIs are absent;
- non-executing flags remain false in source text.

The guard covers:

- `safe-surface-contract`;
- `safe-surface-dtos`;
- `safe-surface-adapters`;
- `safe-surface-composed-gate`;
- `safe-surface-in-memory-port`;
- `safe-surface-local-fake-adapter`.
- `safe-surface-local-fake-runtime`.
- `safe-surface-repository-endpoint-interface`.
- `safe-surface-repository-endpoint-shell`.
- `safe-surface-repository-endpoint-method-descriptor`.
- `safe-surface-repository-endpoint-method-registry`.
- `safe-surface-adapter-readiness-manifest`.

This guard does not prove runtime correctness. It is a regression alarm that
keeps the provider-free chain free from database, route, storage, queue, auth,
AI, observability, provider and network coupling until a separate integration
ADR approves those layers.
