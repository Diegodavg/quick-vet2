# Scientific RAG Metadata Adapter Thread

Status: provider-free milestone completed.
Date: 2026-05-25.
Owner: Main Codex thread.

## Objective

Create the first metadata adapter contract for Quick Vet 2 scientific RAG
without connecting PubMed, PubMed Central, NLM, publishers, OpenAI, embeddings,
vector databases, storage, database, WhatsApp, Mercado Pago or any paid
provider.

This milestone defines how future metadata lookup must be shaped. It does not
call PubMed or PMC, does not index articles, does not download full text and
does not make live RAG available.

## Agent Assignment

| Track | Agent | Result |
| --- | --- | --- |
| Metadata Architect | Main thread | Defined provider profiles, lookup kinds and request/response gates. |
| Adapter Builder | Main thread | Added provider-free fake adapter using synthetic metadata fixtures only. |
| Adapter Tester | Main thread | Added unit coverage for approved, blocked and mismatched requests. |
| Docs/Specs | Main thread | Updated operational threads and RAG ingestion specs. |
| Reviewer/Tester | Main thread | Ran unit, typecheck and lint validation. |

## Implemented Contract

The adapter now models three metadata profiles:

- `pubmed_metadata`: PubMed/MEDLINE and peer-reviewed veterinary journal
  metadata through `pmid`, `doi` or sanitized `query`.
- `pubmed_central_metadata`: PubMed Central metadata through `pmcid`, `doi` or
  sanitized `query`.
- `nlm_veterinary_discovery`: NLM veterinary discovery metadata through
  sanitized `query` only.

All profiles are provider-free and declare:

- network disabled;
- paid API disabled;
- full text disabled;
- raw provider result logging disabled;
- no external provider calls.

## Safety Rules

The adapter blocks:

- request provider/profile mismatch;
- lookup kind not supported by the selected profile;
- network-enabled requests;
- paid API attempts;
- full-text requests;
- raw provider payload logging;
- empty lookup values;
- source families not supported by the selected profile;
- candidates blocked by the scientific source registry.

The adapter returns source registry entries and registry decisions only from
synthetic fixtures. It never returns raw provider payloads, article bodies,
clinical text, real patient data or secrets.

## Files Changed

- `src/modules/agents/rag-clinical/types.ts`;
- `src/modules/agents/rag-clinical/metadata-adapter.ts`;
- `src/modules/agents/rag-clinical/index.ts`;
- `tests/unit/rag-clinical-metadata-adapter.test.ts`;
- `docs/operations/task-threads.md`;
- `docs/operations/scientific-rag-metadata-adapter-thread.md`;
- `specs/features/scientific-rag-ingestion.md`;
- `specs/acceptance/scientific-rag-ingestion-acceptance.md`.

## Validation

Executed:

- `scripts/run-unit-tests.mjs`;
- `tsc --noEmit`;
- `eslint . --max-warnings=0`.

Result:

- unit tests passed with 531 tests;
- typecheck passed;
- lint passed.

## Remaining Blockers

- No live PubMed/PMC/NLM network adapter exists yet.
- No source snapshots or full-text ingestion exist yet.
- No embeddings or vector DB writes exist yet.
- No legal/license approval has been recorded for production full-text use.
- No clinical approval has been recorded for production source usage.

## Next Step

The next no-cost milestone is a provider-free scientific retrieval ranking
contract. It should define how registry-approved metadata candidates become
ranked evidence candidates for the RAG clinical agent, still without real
network calls, embeddings, database, vector DB, article bodies or clinical
final answers.
