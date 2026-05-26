# Scientific RAG Source Registry Thread

Status: provider-free milestone completed.
Date: 2026-05-25.
Owner: Main Codex thread.

## Objective

Create the first executable source registry contract for QuickVet Pro scientific
RAG without connecting PubMed, PubMed Central, publishers, OpenAI, embeddings,
vector databases, storage, database, WhatsApp, Mercado Pago or any paid
provider.

This milestone turns the source whitelist into code-level gates. It does not
index articles and does not make live RAG available.

## Agent Assignment

| Track | Agent | Result |
| --- | --- | --- |
| Registry Builder | Main thread | Added source family policies and entry evaluator. |
| Registry Tester | Main thread | Added unit coverage for allowed and blocked registry cases. |
| Docs/Specs | Main thread | Updated operational task threads and RAG ingestion specs. |
| Reviewer/Tester | Main thread | Ran unit, typecheck and lint validation. |

## Implemented Contract

The registry now models:

- approved source families from the scientific whitelist;
- citation-source versus discovery-only use;
- required citation metadata;
- review status;
- license status;
- tenant visibility;
- provider-free external-call flags;
- full-text and embedding stop gates.

Allowed source families:

- `pubmed_medline`;
- `pubmed_central`;
- `nlm_veterinary_science_search`;
- `wsava_guidelines`;
- `aaha_guidelines`;
- `veterinary_guidelines_consensus`;
- `peer_reviewed_veterinary_journals`.

## Safety Rules

The registry blocks:

- source families outside the whitelist;
- missing source id;
- missing citation metadata;
- response source type mismatch;
- discovery-only sources promoted to citation/full-text/embedding;
- sources not approved for metadata retrieval;
- full-text use without license/public guideline approval;
- embedding approval before explicit provider and budget gate;
- raw full text in provider-free registry entries;
- external provider calls;
- user documents promoted as scientific evidence.

## Files Changed

- `src/modules/agents/rag-clinical/types.ts`;
- `src/modules/agents/rag-clinical/source-registry.ts`;
- `src/modules/agents/rag-clinical/index.ts`;
- `tests/unit/rag-clinical-source-registry.test.ts`;
- `docs/operations/task-threads.md`;
- `docs/operations/scientific-rag-source-registry-thread.md`;
- `specs/features/scientific-rag-ingestion.md`;
- `specs/acceptance/scientific-rag-ingestion-acceptance.md`.

## Validation

Executed:

- `scripts/run-unit-tests.mjs`;
- `tsc --noEmit`;
- `eslint . --max-warnings=0`.

Result:

- unit tests passed with 524 tests;
- typecheck passed;
- lint passed.

## Remaining Blockers

- No live PubMed/PMC adapter exists yet.
- No source snapshots or full-text ingestion exist yet.
- No embeddings or vector DB writes exist yet.
- No legal/license approval has been recorded for production full-text use.
- No clinical approval has been recorded for production source usage.

## Next Step

The next no-cost milestone was completed by
`docs/operations/scientific-rag-metadata-adapter-thread.md`.

After that, the next safe milestone is a provider-free scientific retrieval
ranking contract that still avoids real network calls, embeddings, database,
vector DB, article bodies and clinical final answers.
