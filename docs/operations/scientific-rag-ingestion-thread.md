# Scientific RAG Ingestion Thread

Thread: L1 - RAG cientifico vendavel.
Owner agent: scientific-rag worker.
Status: completed for source policy and ingestion plan; real ingestion blocked
until provider, budget, legal and clinical approvals.

## Objective

Define the first safe, sellable scientific RAG source layer for QuickVet Pro
without connecting APIs, downloading real documents, calling paid providers,
creating embeddings or writing to a vector database.

## Scope Completed

- Created an initial scientific whitelist split by source family.
- Separated PubMed/MEDLINE, PubMed Central, NLM Veterinary Science Search,
  WSAVA, AAHA, guidelines/consensus and peer-reviewed veterinary journals.
- Defined prohibited sources and source downgrade rules.
- Defined citation metadata, evidence strength labels and evidence roles.
- Defined ingestion milestones for source registry, curation, chunking,
  embeddings and pgvector/Supabase Vector.
- Added acceptance criteria and a no-dependency static check.
- Added a static admin source-family UI marker `SCIENTIFIC_RAG_SOURCES_UI_V1`
  so the product can show which scientific sources are planned without
  implying real ingestion.

## Agent Assignment

- Architect: validates source-family taxonomy, vector metadata and provider
  gates.
- Clinical-safety reviewer: validates evidence strength, clinical limitations,
  citation requirements and emergency/prescription boundaries.
- Security reviewer: validates LGPD, tenant isolation, raw-content logging
  blocks and source poisoning risks.
- Builder: later implements source registry, ingestion adapters and vector
  storage after approvals.
- Tester: owns static checks, retrieval truth tests, forbidden-source tests and
  citation drift tests.
- Docs-writer: keeps product, onboarding and commercial language honest about
  what is live versus planned.

## Decisions

- Source registry comes before embeddings.
- PubMed/MEDLINE metadata is preferred over blind publisher scraping.
- PMC full text is allowed only after license and article-quality checks.
- WSAVA and AAHA are first-class guideline sources.
- NLM Veterinary Science Search is a discovery aid, not a direct clinical
  citation source.
- Journal inclusion is not enough; article-level quality is mandatory.
- pgvector/Supabase Vector remains the MVP vector option.

## Stop Points

Stop and ask for approval before:

- using a paid API or provider;
- accepting publisher/license terms;
- downloading or storing full-text corpora;
- creating paid embeddings;
- ingesting copyrighted content beyond allowed metadata/full-text rights;
- using real patient, tutor, clinic or WhatsApp data;
- representing the source index as clinically approved for production.

## Safety Notes

- Do not log raw clinical prompts or source text.
- Do not cite unreviewed user uploads as scientific evidence.
- Do not use field reports as consensus.
- Do not let RAG override triage emergency rules.
- Do not emit medication dose or prescription text outside FarmacoVet and
  Compliance gates.

## Validation Run

Planned validation command:

```powershell
node scripts/check-scientific-rag-sources.mjs
```

The check is no-dependency and must not call network, providers, database,
storage, queues, OpenAI, PubMed, PMC, Mercado Pago or WhatsApp.

## Files Changed

- `docs/architecture/scientific-rag-source-whitelist.md`
- `docs/operations/scientific-rag-ingestion-thread.md`
- `specs/features/scientific-rag-ingestion.md`
- `specs/acceptance/scientific-rag-ingestion-acceptance.md`
- `tests/static/scientific-rag-source-whitelist-expected.json`
- `scripts/check-scientific-rag-sources.mjs`
- `src/app/components/RagAdminReadinessPanel.tsx`
- `docs/operations/scientific-rag-admin-sources-ui-thread.md`

## Next Steps

1. Review whitelist with clinical reviewer.
2. Add source registry schema in a future implementation thread.
3. Add no-cost PubMed metadata adapter after provider/rate-limit review.
4. Add manual guideline curation queue for WSAVA/AAHA.
5. Implement embeddings only after budget approval and provider choice.
6. Add retrieval evaluation cases before WhatsApp production responses use RAG.
7. Keep admin UI clear that sources are provider-free until ingestion exists.
