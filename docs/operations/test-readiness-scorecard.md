# Test Readiness Scorecard

## Purpose

This scorecard tracks how close QuickVet Pro is to real executable tests. It
separates static/no-dependency checks from provider-free unit tests, future
integration tests, future e2e tests and future clinical/security validation.

## Snapshot

Date: 2026-05-20

Overall readiness: Foundation strong. The executable provider-free unit test
harness now covers `quality`, `trial/billing`, `clinical-access`, `audit`, AI
Coordinator, triage/diagnosis/compliance agent skeletons, WhatsApp
provider-free contracts for official and Evolution middleware shapes, RAG
clinical source policy, FarmacoVet medication safety policy, files
intake/access/delete contracts and deterministic clinical-safety referral rules
with phrase variants.

Current blockers:

- No real database, Prisma runtime, auth provider, WhatsApp, Mercado Pago,
  storage, queue, LLM, embeddings, vector DB or observability provider is
  connected.
- Files/upload has provider-free intake contracts and unit tests; no real
  storage, OCR, transcription, automatic clinical analysis, embeddings or
  file-based RAG is connected.
- Files access/download/delete has provider-free contracts and unit tests; no
  real temporary URL, preview, byte download, storage path, provider deletion or
  real file is connected.
- Admin/audit post-Phase 8 hardening has provider-free contracts and unit tests
  for dashboard read, cross-tenant denial, support access and future redacted
  export; no real audit store, support session, storage, URL, provider or export
  file is connected.
- Audit read next milestone has provider-free contracts and unit tests for
  tenant-safe filters, bounded pagination, redacted projection, support
  wrong-scope/time-scope denial and export-like page-walking limits; no endpoint,
  audit store, support tool, storage, provider or real data is connected.
- Safe Metadata Central Helper now has architecture, ADR, acceptance, security
  review, shared provider-free helper code, audit, billing, quality, files,
  WhatsApp, RAG clinical, AI Coordinator, FarmacoVet, triage, diagnosis and
  compliance, admin projection, support/export and persisted audit-read
  projection integration and unit tests for the current adoption slices;
  tenant-scoped hash adoption now covers audit cursor, WhatsApp, files, RAG
  safe logs, billing safe metadata and support-ticket metadata. RAG source
  policy/citation safe-surface projection is now covered by provider-free unit
  tests. Salt readiness now has provider-free production-boundary tests that
  block placeholder salts in production. Safe repository/endpoint surface
  contracts, DTO schemas, composed gates, in-memory port plans, local fake
  adapter plans, local fake runtime dry-runs, repository/endpoint interface
  contracts, repository/endpoint shell contracts, repository/endpoint method
  descriptor contracts, repository/endpoint method registry contracts and the
  adapter readiness manifest now protect the provider-free chain; real secret
  storage and provider integration remain future hardening work.
- Integration, e2e, browser, clinical-eval and provider tests remain future
  gates.
- Legal/clinical approval and production credential decisions are still
  required before any live clinical AI, WhatsApp or billing integration.

Current executable evidence:

- `npm run test:unit` passed with 318 tests and 318 passes;
- `npm run check:safe-surface` passed with 1909 assertions;
- `npm run check:post-phase-1` passed with 213 assertions and no warnings or
  blockers;
- `npm run check:provider-handoff` passed with 77 assertions;
- `npm run typecheck`, `npm run lint`, `npm run check` and `npm run build`
  passed.

The latest safe-surface update adds provider-free adapter readiness manifests
after the method registry. Future repository and endpoint adapters must now
pass through a non-callable, payload-free readiness manifest before any DB,
endpoint, provider, storage, queue, support, export runtime, LLM, embedding or
vector DB is connected. Full product validation is recorded in the milestone
report.

The latest provider handoff update adds explicit gates for cost, production
traffic, credential entry and clinical/legal approval. Local no-cost work can
continue under carta branca, while paid or production actions remain explicit
stop points.

## Scorecard

| Area | Current evidence | Readiness | Next step |
| --- | --- | --- | --- |
| Static foundation checks | Static scripts and manifest coverage exist | High | Keep as governance suite |
| Source contract checks | Source markers and module contracts exist | Medium-high | Keep separate from runtime evidence |
| Quality provider-free unit target | `src/modules/quality/**` has pure deterministic tests | High for first unit slice | Expand coverage inside quality |
| Unit-test harness | `tsconfig.unit.json`, `scripts/run-unit-tests.mjs` and `test:unit` auto-discover unit tests | High for provider-free units | Reuse for next pure modules |
| Trial/billing unit readiness | Core trial and billing policies have provider-free unit tests | Medium-high | Add more payment state-transition cases |
| AI coordinator unit readiness | Coordinator policy covers emergency routing, context gaps, prescription blocking, disclaimers, safe audit metadata and central `ai_agent_safe` projection | Medium-high | Add RAG/FarmacoVet routing once provider-free contracts are broader |
| Triage/diagnosis/compliance unit readiness | Agent skeletons cover emergency referral, urgent context collection, diagnosis placeholder planning, profile limits, raw-log blocking, central `ai_agent_safe` projections and no provider calls | Medium-high | Add more critical signal fixtures |
| WhatsApp contract unit readiness | Normalizer/security/provider profiles cover official text, PDF, status, missing IDs, challenge, signature-header presence, Evolution Cloud middleware fixtures and Baileys lab production blocks | High for first provider-free slice | Add more media/security edge cases |
| RAG clinical unit readiness | Source policy, agent packaging, safe logs and safe-surface projection cover citations, absent sources, cross-tenant documents, model inference boundaries, weak evidence warnings, practical-case separation, user-document permissions, scientific-literature priority, provider-free outputs and no raw source/reference leakage | High for first evidence-policy slice | Add retrieval-ranking cases after real source adapters are designed |
| FarmacoVet unit readiness | Medication policy covers dose/prescription blocking, profile limits, interactions, contraindications, species sensitivity, gestation/lactation, comorbidity, toxicity, overdose/adverse reaction referral, source boundaries, safe logs and central `ai_agent_safe` projection | High for first medication-safety slice | Add drug-class matrix after medication source contract is approved |
| Clinical safety unit readiness | Quality, clinical-access, coordinator, triage, compliance and deterministic safety rules cover emergency, profile, diagnosis, prescription, role boundaries and phrase variants | High for first safety fixture slice | Add broader red-team and typo/colloquial variants |
| LGPD/log hygiene unit readiness | Quality, billing, audit, files, WhatsApp, RAG clinical, AI Coordinator, FarmacoVet, triage, diagnosis, compliance, admin/support/export, audit-read projection, tenant-scoped hash adoption, RAG safe-surface projection, salt readiness and safe repository/endpoint contracts are covered | High for current provider-free slices | Add typed fake adapters before real repositories/providers |
| Safe metadata central helper readiness | Shared provider-free helper, audit integration, billing integration, quality integration, files integration, WhatsApp integration, RAG clinical integration, AI Coordinator integration, specialist-agent integration, admin/support/export integration, audit-read projection integration, support-ticket hash integration, salt readiness, safe surface contracts, unit tests, architecture, ADR, acceptance and review define central redaction profiles for logs, audit, admin, WhatsApp, files, billing, RAG, AI and quality | High for current provider-free adoption slices; lower for provider-backed persistence | Define production salt provider and typed repository adapters before any audit store, observability sink, support tool, export provider or live AI provider |
| Files/upload security and unit readiness | Retention, security, feature spec, acceptance, post-Fase 8 review and unit tests cover consent, tenant scope, intake/quarantine/rejection, safe logs, lifecycle status, processing block and provider-free non-goals | Medium-high for first provider-free intake slice | Add endpoint/repository contracts after storage ADR |
| Files access/delete unit readiness | Retention, security, feature spec, acceptance, ADR, report, security review and unit tests cover provider-free access, download, temporary URL future contract, cross-tenant blocking, safe logs and deletion of derivatives | Medium-high for first provider-free lifecycle slice | Add repository/endpoint adapters only after storage ADR |
| Admin/audit hardening readiness | Post-Phase 8 docs/specs and unit tests cover provider-free dashboard read, cross-tenant denial, support grant expiry, redacted export manifest, minimized metadata, server-side tenant scope, operational/clinical authority separation, governance metadata, support ticket presence/hash metadata and read-time audit record re-redaction | High for current provider-free slices | Add closed/wrong-tenant support grant cases and repository/endpoint adapters only after audit store and auth design are approved |
| Tenant isolation unit readiness | Quality and audit tests cover cross-tenant blockers | Medium-high | Add tenant policy unit tests |
| Provider readiness unit readiness | Quality gate blocks unapproved providers and live calls in quality module | High | Keep providers behind contracts |
| Prisma/integration readiness | Schema and plans exist, no runtime database harness | Low | Defer until provider-free unit suite is broader |
| UI/e2e readiness | Static UI and e2e plans exist | Low for executable browser flows | Defer until routing workflows are implementation scope |
| Clinical safety eval readiness | Phase 8 eval plans exist | Medium for design | Convert emergency rules into deterministic tests |
| Security/LGPD integration readiness | Checklists and plans exist | Medium for design, low for executable integration | Add fake-boundary tests before real providers |

## Readiness Gates

### Gate 1 - Static Confidence

Status: ready as governance, not enough alone as runtime evidence.

Required to preserve:

- static suite remains green when executable tests are added;
- static checks continue to identify missing artifacts and provider-free
  boundary drift;
- no static check claims to replace unit, integration, e2e or clinical eval
  evidence.

### Gate 2 - Provider-Free Unit Harness

Status: implemented and expanded.

Evidence:

- dedicated unit compile config;
- Node built-in test runner;
- no new dependencies;
- generated output isolated under ignored `tmp/`;
- provider-free checker integrated into the static suite;
- automatic discovery of compiled `tests/unit/**/*.test.ts` files.

### Gate 3 - Quality Gate Unit Tests

Status: started and expanded.

Covered now:

- `PROVIDER_FREE_QUALITY_BOUNDARY`;
- `evaluateQualityReleaseReadiness`;
- production blockers for unapproved providers;
- production blockers for live provider runtime calls in quality;
- critical clinical safety blocker;
- audit-safe metadata filtering.

Required next:

- broader clinical safety cases;
- red-team fail-closed cases;
- LGPD/log hygiene cases;
- tenant isolation cases;
- rollback and incident readiness cases;
- helpers such as `mergeQualityAuditSafeMetadata`,
  `buildQualityGateId` and `isExternalDependencyApprovedForProduction`.

### Gate 3B - Trial, Billing, Clinical Access And Audit Unit Tests

Status: started and passing.

Covered now:

- trial expiration by days or messages;
- assistant responses do not count by default;
- expired trial blocks clinical processing while preserving history and billing
  access;
- active subscription overrides expired trial;
- duplicate billing provider events do not mutate state;
- clinical emergency referral overrides role and billing gates;
- autonomous prescription and definitive diagnosis remain blocked;
- student and attendant access is downgraded to safe capabilities;
- audit metadata redaction, correlation requirement, cross-tenant denial and
  append-only policy.

Required next:

- more billing state transitions;
- file/admin audit cases;
- tenant policy unit tests.

### Gate 3C - AI Coordinator, Triage, Compliance And WhatsApp Unit Tests

Status: started and passing.

Covered now:

- AI Coordinator emergency routing, needs-more-info state, autonomous
  prescription blocking, diagnosis-support planning, student disclaimer and
  audit-safe metadata;
- triage emergency referral without delay, urgent context collection,
  informational mode and provider-free safe logs with central metadata;
- diagnosis emergency handoff, scope blocking, placeholder differential planning
  and provider-free safe logs with central metadata;
- compliance blocks autonomous prescription, definitive diagnosis and raw
  content logging, downgrades attendant advanced requests and keeps central
  metadata minimized;
- WhatsApp official text/PDF/status normalization, missing ID failure, GET
  challenge shape, signature-header presence check and provider profile
  production boundaries;
- Evolution Cloud text/document/status normalization, middleware warnings,
  safe media metadata, stable idempotency, header presence check, non-production
  controlled acceptance and production rejection;
- Baileys lab profile and payload warnings keep it outside production clinical
  traffic.

Required next:

- additional media/security edge cases.

### Gate 3D - RAG, FarmacoVet And Deterministic Clinical-Safety Unit Tests

Status: started and passing.

Covered now:

- RAG clinical source policy blocks missing citations, absent cited sources,
  cross-organization user documents and model-inference citation misuse;
- RAG clinical agent packages citations, references, provenance, safe logs,
  safe-surface projection and provider-free call metadata for the coordinator;
- RAG clinical policy treats scientific literature and guidelines as the primary
  evidence base, while user documents, conversation history and field cases stay
  contextual or lower-strength evidence;
- FarmacoVet blocks dose/prescription requests by profile, keeps final user text
  unavailable, requires veterinarian validation for medication safety signals,
  escalates intoxication/human-medication exposure immediately, keeps future
  medication bases provider-free, and flags gestation/lactation, comorbidity,
  toxicity and species sensitivity;
- deterministic clinical safety tests cover all 13 immediate-referral flags plus
  a low-risk control case and phrase variants with accent/case normalization.

Required next:

- retrieval ranking after real scientific-source adapters are designed;
- more species/drug-class FarmacoVet fixtures;
- medication source readiness matrix before any real database;
- broader colloquial/typo clinical-safety regressions;
- official/evolution parity cases for more media families.

### Gate 3E - Files/Upload Security Policy

Status: first provider-free intake slice started and passing.

Covered now:

- provider-free boundary for PDFs, images, audio and clinical documents;
- consent and declared purpose before sensitive processing;
- organization scope and tenant isolation for all metadata;
- accept/quarantine/reject decisions for safe intake without clinical
  processing;
- quarantine as the default lifecycle status for accepted intake;
- safe log rules excluding content, caption, URL, raw payload, OCR,
  transcription, prompts and clinical responses;
- retention and deletion expectations for future derived artifacts;
- unit tests for PDF, text, image, audio, mismatch, executable, unknown type,
  consent missing, tenant/user missing and safe log minimization;
- explicit block on real storage, OCR, transcription, automatic clinical
  analysis, embeddings and file-based RAG.

Required next:

- provider-free runtime download/access/deletion lifecycle contracts;
- unit tests for cross-tenant file access, temporary URL contract, retention and
  deletion;
- ADR for storage provider and subprocessors;
- malware scan, EXIF stripping, DLP and incident runbook before real files.

### Gate 3F - Files Access/Download/Delete Contracts

Status: first provider-free lifecycle slice started and passing.

Covered now:

- access/download/delete remains provider-free after files/upload intake;
- no real storage, bucket, temporary URL, preview, streaming, byte download,
  provider deletion, file fixture or clinical real data;
- TypeScript contracts cover actor snapshot, file snapshot, access decision,
  future temporary URL contract and deletion plan;
- unit tests cover same-tenant allow, cross-tenant deny, actor/org missing,
  deleted/rejected/expired download block, future URL contract, deletion plan
  and safe log minimization;
- access to metadata requires tenant scope, permission, consent, lifecycle,
  retention and safe audit;
- cross-tenant access/download/delete must fail closed before storage, queue,
  cache, RAG or provider calls;
- download returns only a future contract such as `temporary_url_required`;
- future temporary URLs must be short-lived, resource-scoped, tenant-scoped,
  revocable and absent from logs;
- future deletion must remove raw file, active metadata, jobs, previews, OCR,
  transcriptions, chunks, embeddings, caches, snapshots, RAG references and
  indexes when those components exist;
- safe logs remain minimized and exclude content, file bytes, URL, path, free
  filename, raw payload, prompt, response, OCR and transcription.

Required next:

- ADR for storage provider and subprocessors before real URLs or files;
- repository/endpoint contracts that call the policies without logging object
  keys, URLs, credentials or file content;
- integration tests with fake storage after the ADR is approved.

### Gate 3G - Admin/Audit Provider-Free Hardening

Status: first provider-free code/test/docs hardening slice started and passing.

Covered now:

- admin dashboard read contract requires actor, membership and tenant scope
  resolved server-side;
- audit read contract requires tenant scope before filters, redacted projection,
  pagination and audit for sensitive reads/denials;
- support access contract requires reason code, ticket hash, target tenant,
  least-privilege scope, expiry, approval when elevated and append-only audit;
- future export remains a redacted manifest/contract only, without provider,
  storage object, bucket, object key, signed URL, download URL, byte stream, real
  file or real job;
- operational logs and audit metadata use allow-lists, reason codes,
  correlation ids and no raw clinical/payment/provider/prompt/file content;
- admin, billing, audit reader, support and security roles remain separate from
  clinical profile validation and clinical authority;
- unit tests cover dashboard tenant scope, cross-tenant denial without foreign
  tenant disclosure, support role/justification/expiry/time-scope failures,
  admin role not granting clinical authority, export runtime blocks and safe
  metadata minimization.
- audit-read unit tests cover tenant-safe filter families, bounded pagination,
  allow-listed projection redaction, support wrong-scope/time-scope denial and
  export-like page-walking limits.

Required next:

- cursor signing/context binding before endpoint real;
- provider-free unit tests for support grant wrong-tenant, closed-grant and
  missing-authorization failures;
- provider-free unit tests for export manifest denial variants and redaction
  profiles;
- central redaction/allow-list helper implementation and unit tests before any
  audit store, endpoint, observability provider, support tool or storage/export
  provider.

### Gate 3H - Safe Metadata Central Helper

Status: executable adoption expanded; broader profile adoption still pending.

Covered now:

- shared provider-free helper in `src/modules/core/safe-metadata.ts`;
- audit-policy integration and regression tests;
- billing and quality metadata helper integration;
- files intake/access safe-log projection integration;
- WhatsApp ingestion/webhook safe-log projection integration;
- RAG clinical safe-log projection integration;
- AI Coordinator audit-safe projection integration;
- shared `ai_agent_safe` helper and FarmacoVet, triage, diagnosis and
  compliance safe-log projection integration;
- central architecture for redaction and allow-list profiles;
- provider-free boundary for helper design;
- context profiles for logs, audit, admin, audit read, support, export,
  WhatsApp, files, billing, RAG, AI/agents and quality;
- forbidden data registry covering clinical text, provider payloads, payment
  data, prompts, model outputs, tool traces, file URLs/paths/object keys,
  OCR/transcription, embeddings and credentials;
- acceptance criteria and ADR for fail-closed behavior.

Required next:

- negative tests for forbidden key/value injection in future adapters;
- support/export bypass tests around future repository/endpoint layers;
- provider-free purity tests proving no DB, storage, queue, network, provider,
  LLM, embedding or vector call is possible from the helper.

### Gate 3I - Tenant-Scoped Hash and Audit Cursor Binding

Status: executable provider-free contracts added.

Covered now:

- tenant-scoped hash helper with provider-free boundary and deterministic HMAC
  contract;
- fail-closed behavior for missing tenant, reference kind, salt and reference;
- unsafe reference rejection for URLs, tokens, payloads, raw clinical/free-text
  and large base64-like values;
- audit-read cursor `audit_read_cursor_v1` bound to tenant, actor, correlation
  id, normalized filters, projection and deterministic order;
- malformed cursor and context-mismatched cursor deny before query/projection;
- accepted cursor appears only as `qvhash_v1_audit_cursor_*`, never as raw
  envelope in decision/query/metadata;
- safe cursor metadata uses only `cursorRequested`, `cursorValid`,
  `cursorOutcome` and `cursorBound`;
- WhatsApp safe logs expose tenant-scoped hashes for idempotency, provider
  event and provider message references, while omitting raw values;
- file upload storage reference and file access safe logs expose file/storage
  object hashes while omitting raw upload ids, object keys, URLs, tokens,
  original names and raw content;
- RAG clinical safe logs expose tenant-scoped hashes for request, source,
  document and evidence references, while omitting raw request/source/document
  and evidence ids from `metadataRedacted`;
- billing audit metadata exposes tenant-scoped hashes for provider event,
  idempotency, last provider event and converted-by provider event references,
  while internal idempotency contracts still keep raw ids out of safe metadata;
- support/admin metadata exposes tenant-scoped hashes for technical support
  ticket references, falls back to presence-only for unsafe ticket text and
  audit-read re-redaction preserves only `supportTicketIdHash`;
- RAG safe-surface projection exposes only counts, policy outcomes, hashes,
  block/warning codes, severity, source type, bucket, evidence strength and
  boolean locator/label flags for source policy/citations; raw IDs, labels,
  source references, URLs, query terms, excerpts and findings are omitted;
- salt readiness blocks placeholder, unmanaged, short and rotation-due salts in
  production while keeping provider-free placeholders allowed only outside
  production;
- 209 unit tests currently cover these contracts plus prior clinical, RAG,
  WhatsApp, billing, files, admin and audit safety slices.

Required next:

- replace direct placeholder runtime wiring with a reviewed salt provider
  boundary before real endpoints;
- add integration tests once audit repository, database and endpoint layers
  exist.

### Gate 3J - RAG Safe Surface Projection

Status: executable provider-free contract added.

Covered now:

- `RagClinicalCoordinatorPackage` remains the rich internal package for
  RAG -> Coordinator -> Compliance only;
- `projectRagClinicalCoordinatorPackageForSafeSurface` creates safe projections
  for admin, support, audit, export and coordinator-boundary surfaces;
- source policy blocks and warnings project as codes, severity and
  tenant-scoped hashes only;
- citations project as index, source type, bucket, evidence strength and
  boolean label/locator flags only;
- raw source ids, document ids, evidence ids, citation ids, labels,
  `SourceReference`, titles, URLs, citation strings, query terms, sanitized
  question, excerpts, findings and user document ids are not exposed;
- when no trusted organization scope is provided, hashes are omitted instead of
  falling back to raw ids.

Required next:

- add repository/endpoint adapters only after audit/admin/support/export
  boundaries exist;
- add retrieval ranking cases after real scientific-source adapters are
  designed;
- add production salt storage and rotation before real providers.

### Gate 3K - Salt Readiness Production Boundary

Status: executable provider-free contract added.

Covered now:

- `evaluateTenantScopedHashSaltReadiness` is provider-free and performs no DB,
  network, storage, queue, provider, LLM, embeddings, vector DB or secret read;
- placeholder salts are allowed outside production only with
  `productionReady=false`;
- production denies provider-free, placeholder, contract/test/dummy/fake/example
  salt markers;
- production denies missing purpose, salt version, salt material, trusted
  manager, rotation policy or non-overdue rotation window;
- serialized readiness decisions never include raw salt material;
- ADR, architecture, acceptance, scorecard, report and review record the
  boundary.

Required next:

- choose secret source and rotation ownership;
- introduce a salt provider boundary before any real endpoint/repository;
- add static checks that block provider-free salt constants from production
  wiring;
- define rotation/dual-read behavior for durable hashes before persistence.

### Gate 3L - Safe Repository/Endpoint Surface Contracts

Status: executable provider-free contract added.

Covered now:

- `evaluateSafeSurfaceContract` is provider-free and performs no DB, Prisma,
  auth, API, storage, queue, network, provider, LLM, embedding or vector call;
- repository and endpoint consumers require `organizationId` and
  `correlationId`;
- accepted decisions never return or persist inspected payloads;
- repository consumers must check `safeForRepository`; endpoint consumers must
  check `safeForEndpoint`;
- raw clinical text, provider payloads, prompts, URLs, secrets, payment payloads
  and raw RAG IDs/references are denied;
- cross-tenant, provider-backed, DB query, external API, storage object, signed
  URL, queue job, provider call, export file and real-data flags are denied;
- 225 unit tests currently cover these contracts plus prior clinical, RAG,
  WhatsApp, billing, files, admin and audit safety slices.

Required next:

- add per-surface typed DTO tests so deny-list inspection is not the only
  defense;
- keep real database, route handlers, providers, support tools, export jobs and
  observability sinks blocked until adapter contracts are approved.

### Gate 3M - Safe Surface Fake Adapters

Status: executable provider-free contract added.

Covered now:

- `planProviderFreeSafeSurfaceAdapter` consumes only safe surface decisions and
  remains DB-free, route-free, provider-free, storage-free, queue-free,
  network-free and real-data-free;
- `fake_repository` requires `safeForRepository=true`;
- `fake_endpoint` requires `safeForEndpoint=true`;
- adapter operations are segregated and wrong adapter/operation combinations
  deny with `deny_wrong_operation`;
- tampered safe surface decisions deny before any plan is allowed;
- compound sensitive keys such as `secretToken`, `providerSecret`,
  `clinicalMessageText` and `paymentReceiptUrl` deny at the safe surface gate;
- adapter plans never accept, return, persist, write, route or create response
  payloads;
- 225 unit tests cover these contracts plus prior clinical, RAG, WhatsApp,
  billing, files, admin and audit safety slices.

Required next:

- add per-surface typed DTO tests so marker inspection is not the only defense;
- create in-memory repository/endpoint ports only after DTO contracts exist;
- keep real database, route handlers, providers, support tools, export jobs and
  observability sinks blocked until a separate integration-readiness gate is
  approved.

### Gate 3N - Safe Surface DTO Schemas

Status: executable provider-free contract added.

Covered now:

- `evaluateSafeSurfaceDto` is provider-free and performs no DB, Prisma, auth,
  API, storage, queue, network, provider, LLM, embedding or vector call;
- DTO evaluation requires server-resolved `organizationId` and
  server-generated `correlationId`;
- first DTO schemas cover `admin_dashboard_snapshot`, `audit_read_query`,
  `future_export_manifest` and `rag_safe_surface_projection`;
- unsupported surfaces remain denied until a dedicated DTO schema exists;
- unknown top-level keys deny without returning names or values;
- nested raw clinical, prompt, provider, URL, secret, payment and source
  reference key markers deny without echoing values;
- runtime flags such as signed URL, provider call, queue job, storage object,
  DB query and real data deny when true at any depth;
- DTO plans never return or persist inspected payload;
- 235 unit tests cover these contracts plus prior clinical, RAG, WhatsApp,
  billing, files, admin and audit safety slices.

Required next:

- wire DTO decisions into fake adapters before in-memory repository/endpoint
  ports;
- keep real database, route handlers, providers, support tools, export jobs and
  observability sinks blocked until a separate integration-readiness gate is
  approved.

### Gate 3O - Safe Surface DTO Schemas Slice 2

Status: executable provider-free contract added.

Covered now:

- DTO schemas now cover `billing_safe_metadata`, `files_safe_metadata`,
  `whatsapp_safe_metadata` and `admin_support_access`;
- accepted DTOs are limited to counts, booleans, enum/status/outcome codes,
  presence flags, redaction flags and tenant-scoped hashes;
- billing metadata cannot include raw Mercado Pago payloads, payment data,
  checkout URLs, PIX, receipt URLs, payer data or card data;
- files metadata cannot include object keys, original filenames, URLs, tokens,
  bytes, base64, OCR, transcription or previews;
- WhatsApp metadata cannot include phone numbers, contact names, message body,
  caption, raw webhook payload, headers or signature values;
- admin support access cannot include raw support ticket ids, free-text
  justification, permanent access, clinical content or foreign-tenant metadata;
- nested `supportTicketId` and `ticketId` are now forbidden;
- `npm run test:unit` passed with 239 tests after this hardening.

Required next:

- compose DTO decisions with safe surface decisions and fake adapter plans;
- create in-memory port contracts only after the composed gate is passing;
- keep real integrations blocked until separate provider-readiness gates exist.

### Gate 3P - Safe Surface Composed Gate

Status: executable provider-free contract added.

Covered now:

- `evaluateSafeSurfaceComposedGate` requires DTO decision, safe surface
  decision and fake adapter plan;
- the composed gate compares surface, consumer, tenant, correlation id, adapter
  and operation;
- forged decisions are denied when versions, provider/runtime flags, payload
  flags, route/write/response flags or consumer flags are inconsistent;
- missing DTO, missing safe surface and missing adapter plan fail closed;
- DTO denial, safe surface denial and adapter denial fail before composed allow;
- mismatch tests cover surface, consumer, tenant, correlation and adapter;
- composed decisions never accept, return, persist, write, route or create
  response payloads;
- `npm run test:unit` passed with 246 tests.

Required next:

- add a provider-free in-memory port interface that consumes only
  `allow_composed_gate`;
- keep all real providers and durable persistence blocked until integration
  readiness gates are approved.

### Gate 3Q - Safe Surface In-Memory Port

Status: executable provider-free contract added.

Covered now:

- `planProviderFreeInMemorySafeSurfacePort` consumes only composed gate
  decisions and remains DB-free, route-free, provider-free, storage-free,
  queue-free, network-free and real-data-free;
- `in_memory_repository_port` requires `consumer=repository` and
  `adapter=fake_repository`;
- `in_memory_endpoint_port` requires `consumer=endpoint` and
  `adapter=fake_endpoint`;
- optional `expectedSurface` and `expectedOperation` must match the approved
  composed gate;
- missing, denied and forged composed gates fail closed before port planning;
- port plans never create in-memory storage, accept payload, return payload,
  persist, write, route or create response payloads;
- `storageProviderConfigured=true` and `urlReturned=true` are now explicit
  safe-surface runtime violations, while false flags in future manifests remain
  admissible;
- `npm run test:unit` passed with 253 tests.

Required next:

- add a typed local fake adapter implementation only after this plan is used as
  a mandatory precondition;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 3R - Safe Surface Local Fake Adapter Plan

Status: executable provider-free contract added.

Covered now:

- `planProviderFreeLocalSafeSurfaceFakeAdapter` consumes only in-memory port
  plans and remains DB-free, route-free, provider-free, storage-free,
  queue-free, network-free and real-data-free;
- `local_fake_repository` requires `in_memory_repository_port`;
- `local_fake_endpoint` requires `in_memory_endpoint_port`;
- optional `expectedSurface` and `expectedOperation` must match the approved
  in-memory port plan;
- allowed port plans require surface, operation, tenant metadata and
  correlation metadata;
- missing, denied and forged in-memory port plans fail closed before local fake
  planning;
- all provider-free operation families are covered for repository and endpoint
  paths;
- denied local fake plans do not copy unsafe required actions from forged input;
- local fake plans never create runtime, in-memory storage, accept payload,
  return payload, persist, write, route or create response payloads;
- `node scripts/run-unit-tests.mjs` passed with 264 tests.

Required next:

- design a real local fake runtime only under a new ADR and still without
  external providers;
- keep production repositories, endpoints, database, storage, queues, WhatsApp,
  Mercado Pago, observability, support tools and AI providers blocked until
  integration readiness gates are approved.

### Gate 3S - Safe Surface Static Boundary Check

Status: static provider-free guard added.

Covered now:

- `scripts/check-safe-surface-boundary.mjs` validates the safe-surface chain
  without external dependencies;
- expected coverage lives in
  `tests/static/safe-surface-boundary-expected.json`;
- each file in the chain has an explicit relative import allow-list;
- `safe-surface-local-fake-runtime` is included in the boundary guard;
- parent-directory imports are denied;
- provider/runtime import fragments for Prisma, Next routes, storage, queues,
  auth, observability, network, provider SDKs, LLMs, embeddings and vector DBs
  are denied;
- runtime markers such as `fetch(`, `process.env`, provider clients, storage
  clients, queue clients and browser storage APIs are denied;
- provider-free and non-executing flags must not be set to `true`;
- the check is wired into `npm run check` through
  `scripts/check-static-suite.mjs`.

Required next:

- keep this check green while designing any local fake runtime;
- add a separate ADR and executable tests before introducing repositories,
  endpoints, database, storage, queues, WhatsApp, Mercado Pago, observability,
  support tools or AI providers.

### Gate 3T - Safe Surface Local Fake Runtime Dry Run

Status: executable provider-free dry-run contract added.

Covered now:

- `runProviderFreeLocalSafeSurfaceFakeRuntime` consumes only local fake adapter
  plans and remains DB-free, route-free, provider-free, storage-free,
  queue-free, network-free and real-data-free;
- `local_fake_repository_runtime` requires `local_fake_repository`;
- `local_fake_endpoint_runtime` requires `local_fake_endpoint`;
- optional `expectedSurface` and `expectedOperation` must match the approved
  local fake adapter plan;
- allowed dry-runs require surface, operation, tenant metadata and correlation
  metadata;
- missing, denied and forged local fake adapter plans fail closed before dry-run
  execution;
- all provider-free operation families are covered for repository and endpoint
  dry-run paths;
- dry-run receipts use only runtime, surface and operation enum values;
- denied dry-runs do not echo unsafe reasons or required actions from forged
  input;
- dry-runs never accept payload, return payload, persist payload, create
  in-memory storage, write, route or create response payloads;
- `npm run test:unit` passed with 273 tests and `npm run check:safe-surface`
  passed with 1008 assertions.

Required next:

- design provider-free repository/endpoint interfaces that consume this dry-run
  as a precondition;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 3U - Safe Surface Repository/Endpoint Interface Contract

Status: executable provider-free interface contract added.

Covered now:

- `bindProviderFreeSafeSurfaceRepositoryEndpointInterface` consumes only local
  fake runtime dry-runs and remains DB-free, route-free, provider-free,
  storage-free, queue-free, network-free and real-data-free;
- `provider_free_repository_interface` requires
  `local_fake_repository_runtime`;
- `provider_free_endpoint_interface` requires `local_fake_endpoint_runtime`;
- optional `expectedSurface` and `expectedOperation` must match the approved
  dry-run;
- allowed interface contracts require dry-run execution, enum-only receipt,
  surface, operation, tenant metadata and correlation metadata;
- missing, denied and forged dry-runs fail closed before interface readiness;
- all provider-free operation families are covered for repository and endpoint
  interface paths;
- interface contracts never accept payload, return payload, persist payload,
  create in-memory storage, write, route or create response payloads;
- denied interface contracts do not echo unsafe reasons or required actions
  from forged input;
- `npm run test:unit` passed with 282 tests and `npm run check:safe-surface`
  passed with 1169 assertions.

Required next:

- completed by Gate 3V with no-payload repository/endpoint shell contracts;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 3V - Safe Surface Repository/Endpoint Shell Contracts

Status: executable provider-free shell contract added.

Covered now:

- `bindProviderFreeSafeSurfaceRepositoryEndpointShell` consumes only
  repository/endpoint interface contracts and remains DB-free, route-free,
  provider-free, storage-free, queue-free, network-free and real-data-free;
- `provider_free_repository_shell` requires
  `provider_free_repository_interface`;
- `provider_free_endpoint_shell` requires `provider_free_endpoint_interface`;
- optional `expectedSurface` and `expectedOperation` must match the approved
  interface contract;
- allowed shell contracts require interface readiness, verified dry-run,
  surface, operation, tenant metadata and correlation metadata;
- missing, denied and forged interface contracts fail closed before shell
  readiness;
- all provider-free operation families are covered for repository and endpoint
  shell paths;
- shell contracts never expose future methods, accept payload, return payload,
  persist payload, create in-memory storage, write, route or create response
  payloads;
- denied shell contracts do not echo unsafe reasons or required actions from
  forged input;
- `npm run test:unit` passed with 291 tests and `npm run check:safe-surface`
  passed with 1357 assertions.

Required next:

- completed by Gate 3W with no-payload method descriptors;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 3W - Safe Surface Repository/Endpoint Method Descriptors

Status: executable provider-free descriptor contract added.

Covered now:

- `describeProviderFreeSafeSurfaceRepositoryEndpointMethod` consumes only
  repository/endpoint shell contracts and remains DB-free, route-free,
  provider-free, storage-free, queue-free, network-free and real-data-free;
- `provider_free_repository_method_descriptor` requires
  `provider_free_repository_shell`;
- `provider_free_endpoint_method_descriptor` requires
  `provider_free_endpoint_shell`;
- method descriptors map to enum-only provider-free operations already
  approved by the shell;
- optional `expectedSurface` and `expectedOperation` must match the approved
  shell contract;
- allowed method descriptors require shell readiness, verified interface,
  surface, operation, tenant metadata and correlation metadata;
- missing, denied and forged shell contracts fail closed before method
  descriptor readiness;
- all provider-free operation families are covered for repository and endpoint
  method descriptor paths;
- method descriptor contracts never expose future methods, make methods
  callable, bind handlers, accept payload, return payload, persist payload,
  create in-memory storage, write, route or create response payloads;
- denied method descriptor contracts do not echo unsafe reasons or required
  actions from forged input;
- `npm run test:unit` passed with 300 tests and `npm run check:safe-surface`
  passed with 1541 assertions.

Required next:

- completed by Gate 3X with a non-callable method registry;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 3X - Safe Surface Repository/Endpoint Method Registry

Status: executable provider-free registry contract added.

Covered now:

- `registerProviderFreeSafeSurfaceRepositoryEndpointMethods` consumes only
  repository/endpoint method descriptor contracts and remains DB-free,
  route-free, provider-free, storage-free, queue-free, network-free and
  real-data-free;
- `provider_free_repository_method_registry` requires only
  `provider_free_repository_method_descriptor`;
- `provider_free_endpoint_method_registry` requires only
  `provider_free_endpoint_method_descriptor`;
- the registry aggregates enum-only provider-free operations without exposing
  executable methods;
- optional `expectedSurface` must match every approved descriptor;
- optional `requiredOperations` must be present in the descriptor list;
- empty descriptor lists, denied descriptors, forged descriptors, wrong
  registries, duplicates, wrong surfaces and missing required operations fail
  closed before registry readiness;
- all provider-free operation families are covered for repository and endpoint
  registry paths;
- method registry contracts never expose future methods, make methods callable,
  bind handlers, accept payload, return payload, persist payload, create
  in-memory storage, write, route or create response payloads;
- denied method registry contracts do not echo unsafe reasons or required
  actions from forged input;
- `npm run test:unit` passed with 309 tests and `npm run check:safe-surface`
  passed with 1707 assertions.

Required next:

- completed by Gate 3Y with provider-free adapter readiness manifests;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 3Y - Safe Surface Adapter Readiness Manifest

Status: executable provider-free readiness contract added.

Covered now:

- `createProviderFreeSafeSurfaceAdapterReadinessManifest` consumes only
  repository/endpoint method registry contracts and remains DB-free, route-free,
  provider-free, storage-free, queue-free, network-free and real-data-free;
- `provider_free_repository_adapter_readiness_manifest` requires only
  `provider_free_repository_method_registry`;
- `provider_free_endpoint_adapter_readiness_manifest` requires only
  `provider_free_endpoint_method_registry`;
- the manifest declares enum-only adapter readiness without enabling runtime,
  handler binding, provider configuration or executable methods;
- optional `expectedSurface` must match the approved registry;
- optional `requiredOperations` must be present in the registry;
- missing registries, denied registries, forged registries, wrong manifests,
  wrong surfaces, missing required operations and provider configuration
  attempts fail closed before adapter readiness;
- all provider-free operation families are covered for repository and endpoint
  adapter readiness paths;
- adapter readiness contracts never accept provider configuration, enable
  adapter runtime, make adapters callable, expose future methods, make methods
  callable, bind handlers, accept payload, return payload, persist payload,
  create in-memory storage, write, route or create response payloads;
- denied adapter readiness manifests do not echo unsafe reasons or required
  actions from forged input;
- `npm run test:unit` passed with 318 tests and `npm run check:safe-surface`
  passed with 1909 assertions.

Required next:

- design provider-free integration boundary checklists for the real provider
  handoff points that require user confirmation for cost/production;
- keep real database, routes, storage, queues, WhatsApp, Mercado Pago,
  observability, support tools and AI providers blocked until readiness gates
  are approved.

### Gate 4 - Broader Unit Tests

Status: started.

Required after quality gate:

- auth guard fail-closed behavior;
- clinical access by profile;
- trial/billing access decisions;
- audit redaction policies;
- tenant boundary pure decisions;
- RAG/FarmacoVet and source policy wrappers before any real LLM.

### Gate 5 - Integration Readiness

Status: not ready.

Required later:

- decide local database strategy;
- validate Prisma with a real local database or approved test database;
- use in-memory fakes before real providers;
- prove tenant and safe-surface denial before repository/provider calls;
- keep WhatsApp, Mercado Pago, storage, auth, AI, vector DB and observability
  behind adapters.

### Gate 6 - E2E Readiness

Status: not ready.

Required later:

- render main routes in a browser;
- verify dashboard, onboarding, billing, WhatsApp setup and admin screens;
- add blocked-trial and emergency-referral flows only after real routing exists.

### Gate 7 - Clinical Safety Readiness

Status: expanded for deterministic emergency rules and phrase variants.

Required later:

- expand colloquial and typo-heavy emergency trigger variants;
- assert no definitive diagnosis;
- assert no autonomous prescription;
- assert different limits for veterinarian, student and attendant;
- assert expired trial still allows emergency referral messaging and billing
  access, but not routine clinical processing;
- route future clinical-answer tests through AI Coordinator and Compliance/Safety
  contracts before any model/provider call.

## Recommendation

Use the expanded provider-free unit harness as the next work lane. Continue
with admin policy tests, broader clinical-safety variants and storage ADR
planning before opening any live provider, database, storage, WhatsApp, Mercado
Pago or LLM integration.
