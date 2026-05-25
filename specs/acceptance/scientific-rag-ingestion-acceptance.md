# Acceptance - Scientific RAG Ingestion

Status: planned acceptance, no real ingestion yet.

## Acceptance Criteria

### Source Whitelist

- The whitelist includes PubMed/MEDLINE, PubMed Central, NLM Veterinary Science
  Search, WSAVA, AAHA, veterinary guidelines/consensus and peer-reviewed
  veterinary journals.
- Each source family has purpose, allowed scope, citation fields and evidence
  strength guidance.
- NLM Veterinary Science Search is marked as discovery-only, not direct clinical
  evidence.

### Source Registry

- The source registry exposes the same approved source families as executable
  provider-free policies.
- Citation sources require source id, source family, source type, title, issuer,
  year/version and URL, PMID, PMCID or DOI locator.
- Discovery-only sources remain retrievable as metadata context but cannot
  become citations, full text or embeddings.
- User documents cannot be registered as scientific literature.
- Full-text use is blocked until license or public guideline status is approved.
- Embeddings are blocked until provider, budget and approval gates are explicit.
- Registry evaluation records no real PubMed, PMC, OpenAI, embedding, vector DB,
  database, storage, WhatsApp, Mercado Pago or network call.

### Metadata Adapter

- Metadata profiles exist for PubMed/MEDLINE, PubMed Central and NLM veterinary
  discovery.
- PubMed metadata supports `pmid`, `doi` and sanitized `query`.
- PubMed Central metadata supports `pmcid`, `doi` and sanitized `query`.
- NLM veterinary discovery supports sanitized `query` only and remains
  discovery context, not citation authority.
- The adapter blocks provider/profile mismatch, unsupported lookup kind,
  missing lookup value and unsupported source family before candidate matching.
- The adapter blocks network, paid API, full-text access and raw provider
  result logging.
- The adapter reuses the source registry evaluator and blocks registry-denied
  candidates before retrieval, citation, embedding or storage.
- Adapter results record no real PubMed, PMC, NLM, OpenAI, embedding, vector DB,
  database, storage, WhatsApp, Mercado Pago or network call.

### Retrieval Ranking

- Retrieval ranking accepts only metadata adapter results.
- Retrieval ranking blocks metadata results that are not ready, not
  provider-free, called network or paid APIs, returned full text, logged raw
  provider payloads or contain registry-denied candidates.
- Retrieval ranking blocks embedding, vector DB, database, raw content and
  network attempts.
- Ranking scores use only safe metadata: source family, evidence strength,
  query-term matches, year/version recency and citable status.
- NLM veterinary discovery may appear as discovery-only candidate context but
  must not become a retrieval result or citation.
- Retrieval results must contain normalized references and safe metadata only,
  with no raw article body, provider payload, clinical prompt, patient data or
  secret.
- Ranking results record no real PubMed, PMC, NLM, OpenAI, embedding, vector DB,
  database, storage, WhatsApp, Mercado Pago or network call.

### Evidence Extraction

- Evidence extraction accepts only retrieval ranking results.
- Evidence extraction blocks ranking results that are not ready, not
  provider-free, called embeddings, vector DB, database or network, or returned
  raw content.
- Evidence extraction blocks LLM calls, raw content use, final clinical answer
  generation and autonomous prescription.
- Evidence items are created only from citable retrieval results.
- Evidence items use metadata-only findings, require citation and require
  veterinarian validation.
- Discovery-only candidates may be recorded as skipped context but must not
  become evidence items, citations, clinical claims or final answers.
- Evidence extraction results record no real PubMed, PMC, NLM, OpenAI,
  embedding, vector DB, database, storage, WhatsApp, Mercado Pago, LLM or
  network call.

### Pipeline Dry Run

- Pipeline dry-run accepts only provider-free metadata candidates and
  configured provider-free requests.
- Pipeline dry-run composes metadata adapter, retrieval ranking, evidence
  extraction and RAG clinical package.
- Pipeline dry-run stops or blocks by stage for metadata, ranking, extraction
  and source policy failures.
- Pipeline dry-run does not call LLM, read raw content, call providers,
  generate final clinical answers or prescribe autonomously.
- Discovery-only and no-sources statuses remain explicit and cannot be treated
  as clinical evidence.
- Pipeline dry-run results record no real PubMed, PMC, NLM, OpenAI, embedding,
  vector DB, database, storage, WhatsApp, Mercado Pago, LLM or network call.

### Pipeline Safe Handoff Projection

- Pipeline safe handoff accepts only pipeline results and emits projection
  metadata for Coordinator, Admin, Audit and Support surfaces.
- Pipeline safe handoff exposes only statuses, counts, booleans, stage names,
  block codes, source-family ids and tenant-scoped hashes.
- Pipeline safe handoff must not expose question text, metadata lookup values,
  matched query terms, excerpts, findings, citation labels, source references,
  block messages, required action text, raw content, provider payloads, article
  bodies, secrets or real clinical data.
- Pipeline safe handoff blocks unsafe or forged results that report
  non-provider-free execution, external provider calls or final clinical answer
  generation.
- Pipeline safe handoff records no real PubMed, PMC, NLM, OpenAI, embedding,
  vector DB, database, storage, WhatsApp, Mercado Pago, LLM or network call.

### Pipeline Admin Readiness Projection

- Pipeline admin readiness accepts only the safe handoff projection and emits
  display metadata for future admin/readiness UI surfaces.
- Pipeline admin readiness exposes only display status, readiness level, cards,
  stage rows, counts, severities, source-family ids and tenant-scoped hashes.
- Pipeline admin readiness may show degraded readiness when the provider-free
  pipeline is safely blocked by policy.
- Pipeline admin readiness blocks display when the handoff is not allowed,
  unsafe runtime is detected, an external provider/API call is detected, final
  clinical answer generation is detected, surface is not admin, raw content
  flags are present or provider payload flags are present.
- Pipeline admin readiness must not expose question text, metadata lookup
  values, matched query terms, excerpts, findings, citation labels, source
  references, block messages, required action text, raw content, provider
  payloads, article bodies, secrets or real clinical data.
- Pipeline admin readiness records no real PubMed, PMC, NLM, OpenAI, embedding,
  vector DB, database, storage, WhatsApp, Mercado Pago, LLM or network call.

### Static Admin UI Fixture

- Static admin UI fixture renders RAG readiness with synthetic data only.
- Static admin UI fixture is typed by the admin readiness projection contract.
- Static admin UI fixture may show readiness badges, cards, stage rows, counts,
  guardrail flags and source-family ids.
- Static admin UI fixture must show `SCIENTIFIC_RAG_SOURCES_UI_V1` with
  PubMed/MEDLINE, PubMed Central, NLM Veterinary Science Search, WSAVA
  Guidelines, AAHA Guidelines, Veterinary Guidelines And Consensus and
  Peer-Reviewed Veterinary Journals.
- Static admin UI fixture must state or imply source registry provider-free
  status and must not imply real ingestion.
- Static admin UI fixture must not fetch data, call providers, read database,
  read storage, show question text, metadata lookup values, matched query
  terms, excerpts, findings, citation labels, source references, block
  messages, required action text, raw content, provider payloads, article
  bodies, secrets or real clinical data.
- Static admin UI fixture must stay explicit that it is synthetic and
  provider-free.

### Journal Intake Packet

- `SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1` can be
  `ready_for_manual_journal_intake` only when the source whitelist has approved
  source families and at least one peer-reviewed veterinary journal family.
- The packet must keep `productionRagLive = false`,
  `externalProviderCallsAllowed = false`, `rawFullTextAllowed = false` and
  `embeddingAllowed = false`.
- Journal intake must require authority review, article scope review, citation
  metadata review, license review, evidence strength review, species
  applicability review, embedding budget gate and clinical safety review.
- Journal intake can allow metadata review, verified citation and open access
  article use only after license review.
- Journal intake must block restricted full text without license, embedding
  without budget/provider approval, missing citation metadata, predatory or
  unverified journals, human-only evidence without species limitation, user
  uploads promoted as science and AI summaries without primary source.
- `SCIENTIFIC_RAG_JOURNAL_INTAKE_UI_V1` must show only status, counts, allowed
  uses, blocked uses and forbidden data. It must not show article body, query,
  clinical text, provider payload, credentials or real data.

### Prohibited Sources

- Blogs, social media, forums, vendor marketing, AI summaries, unverified
  journals, user uploads as science and field cases as consensus are rejected.
- Paid or licensed sources require explicit approval before ingestion.
- Human-only evidence requires explicit species limitation before use.

### Citation And Provenance

- RAG-supported answers must include source family, title, organization or
  journal, year/version, URL or stable id, PMID/PMCID/DOI when available,
  retrieval date, evidence strength and evidence role.
- Missing reliable evidence must produce a limitation, not an invented
  citation.
- User documents and field cases must be labeled separately from scientific
  evidence.

### Evidence Strength

- Accepted labels are `strong`, `moderate`, `weak`, `insufficient` and
  `context_only`.
- Evidence must be downgraded when species, design, recency or applicability is
  weak.
- Contradictory evidence must be flagged for clinical review.

### Safety And Compliance

- No source can authorize autonomous prescription.
- Emergency triage rules override RAG output.
- FarmacoVet and Compliance gates are required before medication or clinical
  safety claims.
- Raw clinical content and raw source bodies must not be logged.
- Cross-tenant retrieval must be blocked before citation or content output.

### Embeddings And Vector DB

- Embeddings are blocked until source registry, provider approval and budget
  approval exist.
- pgvector/Supabase Vector is the MVP target unless future scale requires
  Qdrant or Pinecone.
- Vector metadata must include source family, source id, citation id, species,
  topic, evidence strength, article type, publication year, review status,
  license status, tenant visibility, content hash and retrieval date.

### Static Validation

- `scripts/check-scientific-rag-sources.mjs` passes.
- `tests/unit/rag-clinical-source-registry.test.ts` passes.
- `tests/unit/rag-clinical-metadata-adapter.test.ts` passes.
- `tests/unit/rag-clinical-retrieval-ranker.test.ts` passes.
- `tests/unit/rag-clinical-evidence-extractor.test.ts` passes.
- `tests/unit/rag-clinical-pipeline.test.ts` passes.
- `tests/unit/rag-clinical-pipeline-handoff.test.ts` passes.
- `tests/unit/rag-clinical-pipeline-admin-readiness.test.ts` passes.
- `scripts/check-ui-contracts.mjs` passes for the RAG admin readiness fixture.
- The check does not call network, provider SDKs, database, storage, queue,
  WhatsApp, Mercado Pago, OpenAI, PubMed, PMC, embeddings or vector DB.
- The check validates only repo-local documents and JSON.

## Non-Acceptance

This acceptance does not mean:

- PubMed/PMC are connected;
- full-text documents are indexed;
- embeddings exist;
- vector search is live;
- sources are legally approved for production use;
- clinical reviewers have approved final content;
- WhatsApp AI responses are using live RAG.
