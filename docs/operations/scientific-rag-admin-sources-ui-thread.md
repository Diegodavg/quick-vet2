# Scientific RAG Admin Sources UI Thread

SCIENTIFIC_RAG_ADMIN_SOURCES_UI_THREAD_V1

Data: 2026-05-25
Trilha: L1.8 - Fontes cientificas visiveis no admin
Worker: RAG UI Worker
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Expor no admin a lista provider-free das familias de fontes cientificas
planejadas para o RAG veterinario. A tela deve responder de forma objetiva
quais bases serao usadas sem fingir que ingestao real, embeddings, vector DB ou
aprovacao clinica final ja existem.

## Agentes designados

| Subtrilha | Agente responsavel | Entrega |
| --- | --- | --- |
| L1.8-A | RAG Worker | Lista visual `SCIENTIFIC_RAG_SOURCES_UI_V1` no painel admin |
| L1.8-B | Clinical Safety Reviewer | Separar fonte cientifica, discovery-only e aprovacao clinica |
| L1.8-C | Security Reviewer | Evitar source text, query, payload ou dado real na UI |
| L1.8-D | Tester | Reforcar checks `check-ui-contracts` e `check-scientific-rag-sources` |
| L1.8-E | Docs Writer | Registrar thread e limites provider-free |

## Fontes exibidas

- PubMed/MEDLINE.
- PubMed Central.
- NLM Veterinary Science Search.
- WSAVA Guidelines.
- AAHA Guidelines.
- Veterinary Guidelines And Consensus.
- Peer-Reviewed Veterinary Journals.

## Regras da UI

- Mostrar somente familia de fonte, papel e status.
- Manter `NLM Veterinary Science Search` como discovery-only.
- Informar que a lista e source registry provider-free.
- Nao mostrar artigo, trecho, pergunta, achado, citacao textual, payload,
  documento de usuario ou dado clinico.
- Nao fazer fetch, provider call, banco, storage, embedding ou vector search.
- Nao afirmar que a base cientifica esta indexada em producao.

## Validacao

`scripts/check-ui-contracts.mjs` e `scripts/check-scientific-rag-sources.mjs`
validam o marcador `SCIENTIFIC_RAG_SOURCES_UI_V1` e as sete familias
cientificas exigidas.

## Fora de escopo

Esta trilha nao conecta PubMed, PMC, NLM, OpenAI, embeddings, pgvector,
Supabase Vector, Qdrant, Pinecone, banco, storage, WhatsApp ou qualquer fonte
real.
