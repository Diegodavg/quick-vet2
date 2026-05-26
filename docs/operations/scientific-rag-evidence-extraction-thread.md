# Scientific RAG Evidence Extraction Thread

Status: provider-free milestone completed.
Date: 2026-05-25.
Owner: Main Codex thread.

## Objective

Create the first evidence extraction contract for QuickVet Pro scientific RAG
without connecting PubMed, PubMed Central, NLM, publishers, OpenAI, embeddings,
vector databases, storage, database, WhatsApp, Mercado Pago or any paid
provider.

This milestone converts ranked, citable metadata into structured evidence
items for the RAG clinical agent. It does not read article bodies, download
guidelines, call an LLM, create embeddings, write vectors, store documents or
generate final clinical answers.

## Agent Assignment

| Track | Agent | Result |
| --- | --- | --- |
| Evidence Architect | Main thread | Defined extraction request, result, block, trace and note contracts. |
| Evidence Builder | Main thread | Added metadata-only provider-free evidence extraction. |
| Evidence Tester | Main thread | Added unit coverage for ready, discovery-only and blocked extraction flows. |
| Docs/Specs | Main thread | Updated operational threads and RAG ingestion specs. |
| Reviewer/Tester | Main thread | Ran unit, typecheck and lint validation. |

## Implemented Contract

The extractor now:

- accepts only retrieval ranking results;
- creates `RagClinicalEvidenceItem` records only from citable retrieval
  candidates;
- marks findings as metadata-only;
- records traces showing no raw content and no clinical claim extraction;
- skips discovery-only sources;
- feeds retrieval plus evidence into the existing RAG clinical agent package;
- declares no LLM, raw content, final clinical answer, autonomous prescription
  or external provider calls.

## Safety Rules

The extractor blocks:

- ranking results that are not ready;
- ranking results not marked provider-free;
- ranking results that called embeddings, vector DB, database or network;
- ranking results that returned raw content;
- LLM attempts;
- raw content attempts;
- final clinical answer generation attempts;
- autonomous prescription attempts.

Every generated evidence item requires citation and veterinarian validation.
It may support source selection and coordinator synthesis, but it cannot be
used as a definitive diagnosis, prescription or standalone clinical answer.

## Files Changed

- `src/modules/agents/rag-clinical/types.ts`;
- `src/modules/agents/rag-clinical/evidence-extractor.ts`;
- `src/modules/agents/rag-clinical/index.ts`;
- `tests/unit/rag-clinical-evidence-extractor.test.ts`;
- `docs/operations/task-threads.md`;
- `docs/operations/scientific-rag-evidence-extraction-thread.md`;
- `docs/operations/scientific-rag-retrieval-ranking-thread.md`;
- `specs/features/scientific-rag-ingestion.md`;
- `specs/acceptance/scientific-rag-ingestion-acceptance.md`;
- `scripts/check-scientific-rag-sources.mjs`.

## Validation

Executed:

- `scripts/run-unit-tests.mjs`;
- `tsc --noEmit`;
- `eslint . --max-warnings=0`;
- `scripts/check-scientific-rag-sources.mjs`.

Result:

- unit tests passed with 541 tests;
- typecheck passed;
- lint passed;
- scientific RAG source check passed.

## Remaining Blockers

- No live PubMed/PMC/NLM network lookup exists yet.
- No article, guideline or full-text body extraction exists yet.
- No LLM-powered evidence extraction exists yet.
- No embeddings or vector DB writes exist yet.
- No legal/license approval has been recorded for production full-text use.
- No clinical approval has been recorded for production source usage.
- No final clinical answer generation uses live RAG yet.

## Next Step

Completed by `docs/operations/scientific-rag-pipeline-dry-run-thread.md`.

The next no-cost milestone is a provider-free coordinator handoff projection
for the RAG pipeline package. It should expose only safe status, evidence
counts, citation metadata presence, source-family summaries and block reasons
to future UI/admin surfaces, still without network, LLM, article bodies,
embeddings, database, vector DB, provider calls, final clinical answer text or
raw clinical data.
