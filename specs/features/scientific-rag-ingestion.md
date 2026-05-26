# Feature Spec - Scientific RAG Ingestion

Status: planned, no-dependency source policy, metadata adapter, retrieval ranking, evidence extraction, pipeline dry run, safe handoff projection, admin readiness projection and static admin UI fixture only.

## Goal

Create a controlled scientific ingestion path so QuickVet Pro can later retrieve
veterinary evidence from approved sources with citations, evidence strength and
clinical-safety guardrails.

This feature does not connect PubMed, PMC, OpenAI, embeddings, vector database,
storage, queues, paid APIs or real document ingestion yet.

## Users

- Veterinarian: may receive full clinical evidence support with citations and
  caution labels.
- Student: may receive educational evidence support with supervision reminders
  and limitations.
- Attendant: may receive triage and operational support; clinical advanced
  recommendations and medication details stay limited.
- Admin: may view ingestion readiness, review status and audit metadata without
  raw clinical data.

## Source Families

The first whitelist must include:

- PubMed/MEDLINE.
- PubMed Central.
- NLM Veterinary Science Search.
- WSAVA guidelines.
- AAHA guidelines.
- Veterinary guidelines and consensus from recognized bodies.
- Peer-reviewed veterinary journals with article-level quality review.

## Source Registry Contract

Every approved source must have:

- stable source id;
- source family;
- title;
- organization or journal;
- publication year or version when available;
- URL or stable identifier;
- PMID, PMCID or DOI when available;
- license/access note;
- species scope;
- clinical topic;
- evidence strength;
- article or document type;
- review status;
- content hash after snapshotting;
- retrieval date;
- ingestion status.

The provider-free source registry milestone now has executable contracts in
`src/modules/agents/rag-clinical/source-registry.ts`. It supports source-family
policies, citation-source versus discovery-only use, citation normalization,
review/license status and hard stop gates before full text, embeddings or
provider calls.

The registry must keep NLM Veterinary Science Search as discovery-only. User
documents, WhatsApp history and field cases can never be promoted to scientific
evidence.

## Metadata Adapter Contract

The provider-free metadata adapter milestone now has executable contracts in
`src/modules/agents/rag-clinical/metadata-adapter.ts`. It defines the shape for
future scientific metadata lookup without performing live lookup.

The first supported profiles are:

- `pubmed_metadata` for PubMed/MEDLINE and peer-reviewed veterinary journal
  metadata with `pmid`, `doi` or sanitized `query`.
- `pubmed_central_metadata` for PubMed Central metadata with `pmcid`, `doi` or
  sanitized `query`.
- `nlm_veterinary_discovery` for NLM veterinary discovery metadata with
  sanitized `query` only.

The adapter must remain provider-free until explicit handoff approval. It must
block network, paid API, full-text access, raw provider logging, wrong provider
profile, unsupported lookup kind, unsupported source family and any candidate
blocked by the source registry.

## Retrieval Ranking Contract

The provider-free retrieval ranking milestone now has executable contracts in
`src/modules/agents/rag-clinical/retrieval-ranker.ts`. It defines how
registry-approved metadata candidates are ordered before evidence extraction.

The ranker may score only safe metadata. It may consider source family,
evidence strength, query-term matches, year/version recency and whether the
candidate is citable. It must keep discovery-only sources out of
`retrievalResults`.

The ranker must block metadata results that are not ready, not provider-free,
called network or paid APIs, returned full text, logged raw provider payloads or
contain registry-denied candidates. It must also block embeddings, vector DB,
database, raw content and network attempts in the ranking layer.

## Evidence Extraction Contract

The provider-free evidence extraction milestone now has executable contracts in
`src/modules/agents/rag-clinical/evidence-extractor.ts`. It defines how ranked
and citable metadata becomes structured `RagClinicalEvidenceItem` records for
the RAG clinical agent.

The extractor may use only normalized source metadata and ranking signals. It
must not read article bodies, guideline bodies, user documents, images, audio,
exams, provider payloads or raw clinical prompts. Findings must be labeled as
metadata-only and must not claim that article text was clinically interpreted.

The extractor must block LLM calls, raw content use, final clinical answer
generation and autonomous prescription. Discovery-only sources may be tracked
for search refinement, but must not become evidence items or citations.

## Pipeline Dry Run Contract

The provider-free pipeline dry-run milestone now has executable contracts in
`src/modules/agents/rag-clinical/pipeline.ts`. It defines how safe local RAG
contracts are composed before any external provider is connected.

The pipeline may compose only metadata lookup, retrieval ranking, evidence
extraction and RAG clinical packaging. It must stop by stage when metadata,
ranking, extraction or source policy blocks the flow. It must preserve explicit
statuses for citable evidence, discovery-only context and no available source.

The pipeline must not call PubMed, PMC, NLM, OpenAI, embeddings, vector DB,
database, storage, WhatsApp, Mercado Pago, paid providers, LLMs or network. It
must not read article bodies, generate final clinical answer text, produce a
diagnosis or prescribe autonomously.

## Pipeline Safe Handoff Projection Contract

The provider-free pipeline safe handoff milestone now has executable contracts
in `src/modules/agents/rag-clinical/pipeline-handoff.ts`. It defines the only
safe shape that future Coordinator, Admin, Audit and Support surfaces may
consume from the pipeline.

The projection may expose statuses, counts, booleans, stage names, block codes,
source-family ids and tenant-scoped hashes. It must not expose question text,
metadata lookup values, matched query terms, excerpts, findings, citation
labels, source references, block messages, required action text, raw content,
provider payloads, article bodies or secrets.

The projection must block handoff if a forged or unsafe pipeline result reports
non-provider-free execution, an external provider call or final clinical answer
generation.

## Pipeline Admin Readiness Projection Contract

The provider-free admin readiness milestone now has executable contracts in
`src/modules/agents/rag-clinical/pipeline-admin-readiness.ts`. It defines what
a future admin/readiness UI may consume from the scientific RAG pipeline before
any endpoint, database, provider or real clinical data is connected.

The projection may expose display status, readiness level, cards, stage rows,
counts, severities, source-family ids and tenant-scoped request hashes. It may
show degraded readiness when the provider-free pipeline is safely blocked by a
policy.

The projection must block display when the handoff is not allowed, unsafe
runtime is detected, an external API/provider call is detected, final clinical
answer generation is detected, the surface is not admin, raw content flags are
present or provider payload flags are present.

It must not expose question text, metadata lookup values, matched query terms,
excerpts, findings, citation labels, source references, block messages,
required action text, raw content, provider payloads, article bodies or
secrets.

## Static Admin UI Fixture Contract

The provider-free static UI milestone now has a fixture panel in
`src/app/components/RagAdminReadinessPanel.tsx` rendered by `src/app/admin/page.tsx`.
It makes the RAG readiness shape visible for demo and sales review without
connecting an endpoint or provider.

The panel may show synthetic readiness badges, stage rows, cards, counts,
guardrail flags and source-family ids. It must be typed by
`RagClinicalPipelineAdminReadinessProjection` and must keep all display data
synthetic.

The panel also exposes `SCIENTIFIC_RAG_SOURCES_UI_V1`, a static list of the
source families planned for the scientific RAG layer: PubMed/MEDLINE, PubMed
Central, NLM Veterinary Science Search, WSAVA Guidelines, AAHA Guidelines,
Veterinary Guidelines And Consensus and Peer-Reviewed Veterinary Journals.
This list is source registry provider-free and must not imply real ingestion,
embedding, vector search, full-text availability or clinical approval.

The panel must not fetch data, call provider code, read a database, read
storage, show question text, metadata lookup values, matched query terms,
excerpts, findings, citation labels, source references, block messages,
required action text, raw content, provider payloads, article bodies, secrets
or real clinical data.

## Evidence Strength Contract

Allowed labels:

- `strong`;
- `moderate`;
- `weak`;
- `insufficient`;
- `context_only`.

The runtime must downgrade confidence when source recency, species match,
study design, review status or direct applicability is weak.

## Citation Requirement

When RAG uses scientific, guideline, medication, field-case or user-document
content, the response package must include citation/provenance metadata.

If no reliable source exists, the response must say evidence is unavailable or
insufficient and must not invent a citation.

## Prohibited Sources

The ingestion process must reject:

- unsourced blogs and SEO content;
- social posts, forums and anonymous advice;
- vendor marketing without independent references;
- AI-generated pages without primary sources;
- user uploads promoted as scientific evidence;
- WhatsApp conversation history promoted as scientific evidence;
- field cases promoted as consensus;
- predatory or unverified journals;
- human-only evidence used directly for animals without limitation;
- unsafe medication or delayed-emergency guidance;
- paid or licensed content without approval.

## Ingestion Flow

1. Discover candidate sources through approved source families.
2. Normalize metadata into the source registry.
3. Run prohibited-source and license checks.
4. Assign evidence strength and clinical topic.
5. Queue manual review for guidelines, consensus and uncertain journals.
6. Snapshot approved source content with immutable hash.
7. Chunk approved text with section, species and topic metadata.
8. Generate embeddings only after provider and budget approval.
9. Store vectors in pgvector/Supabase Vector for MVP.
10. Retrieve only approved sources and pass all answers through Compliance.

## Security And LGPD

- Source ingestion must not use real tutor, animal, WhatsApp or patient data.
- User uploads remain tenant-scoped context and cannot become public scientific
  evidence.
- Audit logs must store metadata and reason codes only.
- No raw clinical prompt, full source body, document body, audio, image or exam
  body may be logged.
- Cross-tenant retrieval is always blocked.

## Out Of Scope

- Real PubMed/PMC API calls.
- Full-text corpus download.
- Paid provider usage.
- OpenAI calls.
- Embedding generation.
- Vector DB writes.
- Real medication database ingestion.
- Production clinical approval.

## Done Criteria

- Whitelist document exists and separates all required source families.
- Source registry evaluator exists and blocks unapproved families, missing
  citation metadata, discovery-only promotion, raw full text, external provider
  calls and embedding approval before budget gate.
- Expected source JSON exists and is no-dependency.
- Static check validates required families, prohibited sources, evidence labels
  and no-provider boundaries.
- Unit tests cover source registry allow/block behavior.
- Unit tests cover metadata adapter profile, lookup and provider-free block
  behavior.
- Unit tests cover retrieval ranking, discovery-only handling and provider-free
  block behavior.
- Unit tests cover evidence extraction, RAG clinical packaging and provider-free
  block behavior.
- Unit tests cover pipeline dry-run assembly and provider-free block behavior.
- Unit tests cover pipeline safe handoff projection and unsafe-runtime block
  behavior.
- Unit tests cover pipeline admin readiness projection and unsafe display block
  behavior.
- Static UI checks cover the RAG admin readiness fixture and safety markers.
- Acceptance spec exists.
- Operation thread report exists.
- No secrets, real patient data, provider calls or paid services are used.
