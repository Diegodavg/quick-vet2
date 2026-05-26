# Scientific RAG Retrieval Ranking Thread

Status: provider-free milestone completed.
Date: 2026-05-25.
Owner: Main Codex thread.

## Objective

Create the first retrieval ranking contract for QuickVet Pro scientific RAG
without connecting PubMed, PubMed Central, NLM, publishers, OpenAI, embeddings,
vector databases, storage, database, WhatsApp, Mercado Pago or any paid
provider.

This milestone ranks metadata candidates already approved by the source
registry and metadata adapter. It does not search live sources, download
articles, create embeddings, write vectors, store documents or generate final
clinical answers.

## Agent Assignment

| Track | Agent | Result |
| --- | --- | --- |
| Ranking Architect | Main thread | Defined ranking request, result, block, candidate and reason contracts. |
| Ranking Builder | Main thread | Added provider-free ranking over metadata adapter results. |
| Ranking Tester | Main thread | Added unit coverage for ready, discovery-only and blocked ranking flows. |
| Docs/Specs | Main thread | Updated operational threads and RAG ingestion specs. |
| Reviewer/Tester | Main thread | Ran unit, typecheck and lint validation. |

## Implemented Contract

The ranker now:

- accepts only metadata adapter results;
- ranks approved registry entries by source-family priority, evidence strength,
  query-term matches, recency and citable status;
- returns `retrievalResults` only for citable candidates with normalized
  references;
- keeps NLM veterinary discovery candidates as `discovery_only`;
- returns no raw source body, snippet, provider payload, patient data or secret;
- declares no embeddings, vector DB, database, network or provider calls.

## Safety Rules

The ranker blocks:

- metadata results that are not ready;
- metadata results not marked provider-free;
- metadata results that called network, paid APIs, returned full text or logged
  raw provider payloads;
- registry-denied candidates;
- embedding attempts;
- vector database attempts;
- database attempts;
- raw content attempts;
- network attempts.

## Files Changed

- `src/modules/agents/rag-clinical/types.ts`;
- `src/modules/agents/rag-clinical/retrieval-ranker.ts`;
- `src/modules/agents/rag-clinical/index.ts`;
- `tests/unit/rag-clinical-retrieval-ranker.test.ts`;
- `docs/operations/task-threads.md`;
- `docs/operations/scientific-rag-retrieval-ranking-thread.md`;
- `docs/operations/scientific-rag-metadata-adapter-thread.md`;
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

- unit tests passed with 536 tests;
- typecheck passed;
- lint passed;
- scientific RAG source check passed.

## Remaining Blockers

- No live PubMed/PMC/NLM network lookup exists yet.
- No source snapshots or full-text ingestion exist yet.
- No embeddings or vector DB writes exist yet.
- No legal/license approval has been recorded for production full-text use.
- No clinical approval has been recorded for production source usage.
- No final clinical answer generation uses live RAG yet.

## Next Step

The next no-cost milestone was completed by
`docs/operations/scientific-rag-evidence-extraction-thread.md`.

After that, the next safe milestone is a provider-free RAG pipeline assembly
contract that still avoids network, LLM, article bodies, embeddings, database,
vector DB, provider calls and final clinical answer text.
