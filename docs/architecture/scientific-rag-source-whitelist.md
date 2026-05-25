# Scientific RAG Source Whitelist

Status: planned ingestion, no real index yet.

## Purpose

This document defines the initial scientific source whitelist for the Quick Vet
2 clinical RAG layer. It is a controlled source policy, not a live ingestion
record. No paid API, external provider, embedding job, vector database write or
real document download is enabled by this artifact.

The RAG layer must support veterinarians and authorized clinic teams with
evidence-based assistance. It must never present itself as a definitive
diagnosis engine, autonomous prescriber or substitute for in-person veterinary
care.

## Evidence Priority

1. Official veterinary guidelines and consensus statements.
2. MEDLINE-indexed veterinary journals and reviews.
3. PubMed records from peer-reviewed veterinary or biomedical journals.
4. PubMed Central full-text articles, when license and reuse are allowed.
5. Professional veterinary organization resources used as supporting context.
6. Medication databases and official labels, handled by FarmacoVet policy.
7. User documents, exams and case notes, only as case context.
8. Field cases, only as practical low-evidence context.
9. Model inference, only when clearly labeled and never used as a citation.

## Allowed Source Families

### PubMed/MEDLINE

- Family id: `pubmed_medline`.
- Official source: https://www.nlm.nih.gov/medline/medline_home.html
- Scope: citations and abstracts for journal articles in life sciences, with
  MEDLINE as the preferred indexed subset.
- Initial use: search and metadata retrieval for veterinary literature.
- Evidence strength: high when the item is a guideline, systematic review,
  consensus, randomized/controlled study or strong observational study;
  moderate/low according to design and relevance.
- Required citation fields: title, authors when available, journal, year,
  PMID, DOI when available, source family and retrieval date.
- Notes: MEDLINE is the preferred subset because it has NLM indexing and journal
  selection review. PubMed-only records are allowed but must be flagged as lower
  certainty until journal status and article quality are checked.

### PubMed Central

- Family id: `pubmed_central`.
- Official source: https://pmc.ncbi.nlm.nih.gov/about/userguide/
- Scope: full-text biomedical and life sciences journal literature archived by
  NIH/NLM.
- Initial use: full-text retrieval only after license, article status and
  source quality are checked.
- Evidence strength: inherits the article design and journal quality; full-text
  availability alone does not make evidence strong.
- Required citation fields: title, authors, journal, year, PMID/PMCID, DOI when
  available, license/access note, source family and retrieval date.
- Notes: PMC includes journal-level deposits and individual articles. The
  ingestion pipeline must not assume all PMC content is equally strong.

### NLM Veterinary Science Search

- Family id: `nlm_veterinary_science_search`.
- Official source: https://www.nlm.nih.gov/services/queries/veterinarymed.html
- Scope: NLM veterinary science search strategy and veterinary information
  resources.
- Initial use: query design, seed search strategy and discovery of veterinary
  journal literature.
- Evidence strength: discovery aid only; each retrieved article must be
  evaluated under PubMed/MEDLINE or PMC rules.
- Required citation fields: not cited as direct clinical evidence unless a
  specific downstream source is cited.
- Notes: this is a source-discovery family, not a standalone clinical evidence
  citation.

### WSAVA Guidelines

- Family id: `wsava_guidelines`.
- Official source: https://wsava.org/Global-Guidelines/
- Scope: global guidelines for companion animal veterinary practice.
- Initial use: high-priority guidance for supported small-animal domains such
  as vaccination, nutrition, pain, welfare, dentistry and related topics.
- Evidence strength: high for topics directly covered by a current guideline;
  moderate when extrapolated to narrower cases.
- Required citation fields: guideline title, organization, year or version when
  available, URL, topic, source family and retrieval date.
- Notes: guideline text must be checked for current version, target species and
  applicability before answer generation.

### AAHA Guidelines

- Family id: `aaha_guidelines`.
- Official source: https://www.aaha.org/for-veterinary-professionals/aaha-guidelines/
- Scope: small-animal practice guidelines including referral, fluid therapy,
  dermatology, endocrinology, senior care, vaccination, antimicrobial
  stewardship, pain management, telehealth, anesthesia, behavior, diabetes and
  other domains.
- Initial use: high-priority guidance for companion animal practice and clinic
  workflows.
- Evidence strength: high for directly covered guideline topics; moderate when
  used as operational or adjacent support.
- Required citation fields: guideline title, organization, year, URL, topic,
  source family and retrieval date.
- Notes: AAHA/AAFP/AVMA joint guidelines must preserve all organizations in
  citation metadata.

### Veterinary Guidelines And Consensus

- Family id: `veterinary_guidelines_consensus`.
- Initial candidate organizations: AVMA, AAFP, ACVIM, ACVECC, ACVS, AAVMC,
  ABVT, ACVCP, FDA Center for Veterinary Medicine and equivalent official
  veterinary specialty bodies.
- Scope: official guidelines, consensus statements, position statements,
  medication safety statements and specialty practice standards.
- Initial use: add sources only after manual review of issuer authority,
  publication date, species scope and conflict with WSAVA/AAHA.
- Evidence strength: high for current consensus/guideline documents from
  recognized bodies; moderate for position statements; low for educational
  pages without methods or references.
- Required citation fields: title, issuing organization, year/version, URL,
  topic, source family and retrieval date.

### Peer-Reviewed Veterinary Journals

- Family id: `peer_reviewed_veterinary_journals`.
- Initial candidates:
  - Journal of Veterinary Internal Medicine, NLM ID `8708660`, MEDLINE indexed.
  - Frontiers in Veterinary Science, NLM ID `101666658`, PubMed/PMC present but
    not currently MEDLINE indexed.
- Scope: peer-reviewed veterinary journals, prioritized by NLM Catalog status,
  MEDLINE indexing, society ownership, editorial standards and article quality.
- Initial use: article-level ingestion from PubMed/MEDLINE/PMC metadata, not
  blind bulk scraping from publisher pages.
- Evidence strength: determined by article design, journal index status,
  recency, species relevance and directness to the clinical question.
- Required citation fields: title, authors, journal, year, PMID/PMCID/DOI when
  available, article type, source family and retrieval date.
- Notes: journal inclusion is not enough. Each article must pass quality,
  relevance, duplicate and safety checks.

## Prohibited Sources

The scientific RAG index must reject:

- unsourced blog posts, SEO content and content farms;
- social media posts, forum comments and anonymous advice;
- vendor marketing pages without independent references;
- AI-generated summaries without retrievable primary sources;
- copied material with unclear copyright or licensing;
- uploaded user documents promoted as scientific evidence;
- raw WhatsApp history promoted as scientific evidence;
- field cases promoted as consensus;
- predatory or suspicious journals without NLM/PubMed/PMC verification;
- non-veterinary human-only evidence used directly for animals without explicit
  species limitation;
- sources that instruct autonomous prescription, unsafe dosing or delayed
  emergency referral;
- any source requiring paid access, paid API use or license acceptance before
  explicit approval.

## Citation Policy

Every RAG-supported clinical answer must include source provenance in the
internal response package. User-facing responses must cite sources when the
answer uses scientific, guideline, medication, field-case or user-document
material.

Minimum citation metadata:

- source family;
- source title;
- organization or journal;
- year or version when available;
- URL or stable identifier;
- PMID, PMCID or DOI when available;
- retrieval date;
- evidence strength;
- evidence role: scientific evidence, medication database, user document, field
  case or model inference.

If no reliable source is available, the answer must say that reliable evidence
was not found and must not invent a citation.

## Evidence Strength Labels

- `strong`: current guideline/consensus, systematic review, high-quality
  controlled study or strong directly relevant evidence.
- `moderate`: peer-reviewed article with relevant but indirect, limited or
  narrower evidence.
- `weak`: case report, case series, field case, older evidence, indirect species
  extrapolation or non-systematic expert material.
- `insufficient`: no reliable source, conflicting evidence or source outside
  veterinary applicability.
- `context_only`: user document, clinic document, conversation history or
  operational note.

The system must display caution when evidence is moderate, weak, insufficient or
context-only.

## Ingestion Plan

1. Build a source registry with `sourceFamily`, `sourceId`, URL, license note,
   evidence label, citation fields and review status.
2. Add no-cost discovery adapters for PubMed metadata and PMC OA/allowed
   full-text metadata only after provider and rate-limit review.
3. Add a manual curation queue for WSAVA, AAHA and specialty guidelines.
4. Normalize citations and store source snapshots with immutable hash and
   retrieval date.
5. Chunk only approved text with article/guideline section metadata.
6. Generate embeddings only after explicit provider approval and budget gate.
7. Store vectors in pgvector/Supabase Vector for MVP, scoped by source family,
   species, topic, organization visibility and source status.
8. Add retrieval tests for citation truth, tenant isolation, stale-source
   handling and forbidden-source rejection.

## Vector DB Notes

MVP recommendation remains pgvector/Supabase Vector because it stays near the
PostgreSQL data model and reduces operational complexity. Revisit Qdrant or
Pinecone only if retrieval volume, filter complexity or latency becomes a real
production blocker.

Required vector metadata:

- `source_family`;
- `source_id`;
- `citation_id`;
- `species`;
- `clinical_topic`;
- `evidence_strength`;
- `article_type`;
- `publication_year`;
- `review_status`;
- `license_status`;
- `tenant_visibility`;
- `content_hash`;
- `retrieved_at`.

## Runtime Gates Before Production

- No RAG answer may cite a source absent from the source registry.
- No chunk may be embedded unless the source is approved.
- No user-uploaded document may be marked as scientific evidence.
- No cross-tenant document retrieval is allowed.
- No autonomous medication prescription is allowed.
- No raw source text, patient details, tutor details, audio, image or exam body
  may be logged.
- Every RAG answer must pass Compliance and Safety before delivery.

## References Used To Define This Whitelist

- NLM MEDLINE: https://www.nlm.nih.gov/medline/medline_home.html
- PMC User Guide: https://pmc.ncbi.nlm.nih.gov/about/userguide/
- NLM Veterinary Science Search: https://www.nlm.nih.gov/services/queries/veterinarymed.html
- WSAVA Global Guidelines: https://wsava.org/Global-Guidelines/
- AAHA Guidelines: https://www.aaha.org/for-veterinary-professionals/aaha-guidelines/
- NLM Catalog, Journal of Veterinary Internal Medicine: https://www.ncbi.nlm.nih.gov/nlmcatalog/8708660
- NLM Catalog, Frontiers in Veterinary Science: https://www.ncbi.nlm.nih.gov/nlmcatalog/101666658
