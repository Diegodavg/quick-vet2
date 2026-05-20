# Post-Phase 8 Report - RAG Safe Projection

Data: 2026-05-20

## Objetivo

Criar uma projecao segura para `RagClinicalCoordinatorPackage` antes de
qualquer superficie de admin, suporte, auditoria, exportacao ou observabilidade
consumir source policy, citations, retrieval ou evidence internos.

## Threads e agentes

- RAG Safe Projection Explorer: mapeou IDs, referencias, citations, excerpts,
  findings, query terms e campos internos de risco.
- Docs/Test Explorer: mapeou ADRs, scorecard, task threads, reports, reviews e
  lacunas de teste.
- Main thread Builder/Tester: implementou a projecao segura, reforcou testes e
  atualizou documentacao.

## Entrega

- `RagClinicalCoordinatorPackage` continua interno e rico para o fluxo
  RAG -> Coordenador AI -> Compliance.
- `projectRagClinicalCoordinatorPackageForSafeSurface` gera uma saida segura
  para `admin`, `support`, `audit`, `export` e `coordinator_boundary`.
- A projecao expoe apenas status, contagens, outcome da policy, hashes
  tenant-scoped, codigos de blocks/warnings, severidade, source type, bucket,
  evidence strength e flags booleanas.
- A projecao remove `sourceId`, `documentId`, `evidenceId`, `citationId`,
  `SourceReference`, labels de citacao, titulos, URLs, citation strings, query
  terms, pergunta, excerpts, findings, prompts, chunks e documento do usuario.
- Quando nao existe `organizationId` confiavel, a projecao omite hashes e nao
  usa IDs crus como fallback.

## Arquivos principais

- `src/modules/agents/rag-clinical/types.ts`
- `src/modules/agents/rag-clinical/rag-clinical-agent.ts`
- `src/modules/agents/rag-clinical/index.ts`
- `tests/unit/rag-clinical-policy.test.ts`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/operations/task-threads.md`
- `docs/operations/execution-log.md`
- `docs/operations/test-readiness-scorecard.md`

## Validacao

- `npm run test:unit` - passou com 202 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou apos limpar o cache gerado `.next`, que havia
  falhado inicialmente com erro local de readlink em arquivo gerado.

## Limites

- Nenhum PubMed, revista real, LLM, embeddings, vector DB, banco, endpoint,
  audit store, storage, observability sink, dado real ou segredo foi conectado.
- Salt material atual continua placeholder provider-free para contrato/teste,
  nao segredo de producao.
- A projecao segura nao substitui validacao clinica, source policy, compliance
  nem sintese final pelo Coordenador AI.

## Riscos restantes

- Repository/endpoint adapters ainda nao existem; quando existirem, devem usar
  a projecao segura como unica porta para admin/support/audit/export.
- Salt production-ready, rotacao e armazenamento seguro ainda precisam de ADR.
- Ranking real de retrieval e ingestao de revistas cientificas dependem de
  design de adapters, vector DB e fontes aprovadas.

## Proximo passo recomendado

Preparar ADR de salt production-ready e depois contratos de adapters falsos
para audit/admin/support/export, mantendo providers reais bloqueados ate haver
credenciais, revisao legal/clinica e decisao de sub-processadores.
