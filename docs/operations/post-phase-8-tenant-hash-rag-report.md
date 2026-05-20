# Post-Phase 8 Report - Tenant Hash in RAG Safe Logs

Data: 2026-05-20

## Objetivo

Preparar o RAG clinico para usar revistas cientificas e bases indexadas sem
persistir request/source/document/evidence ids crus em safe logs ou metadata
segura.

## Threads e agentes

- RAG Explorer: mapeou requestId, sourceId, documentId, evidenceId,
  source-policy, citations e testes RAG sem editar arquivos.
- Billing Explorer: mapeou providerEventId, idempotencyKey e derivados em
  billing como proxima superficie de hardening.
- Main thread Builder/Tester: implementou hashes no RAG safe log, reforcou
  testes e atualizou documentacao.

## Entrega

- `RagClinicalSafeLog` nao retorna mais `requestId` cru.
- Safe log RAG retorna `requestIdHash`, `sourceIdHashes`, `documentIdHashes` e
  `evidenceIdHashes` quando existe `organizationId`.
- `metadataRedacted` usa `requestIdHash` e contagens de hashes, sem IDs crus.
- Teste unitario garante que safe log RAG nao contem request id, source id,
  evidence id, excerpt ou conteudo clinico cru.
- ADR, task thread, scorecard e execution log registram que source
  policy/citations internas ainda precisam de projecao segura antes de
  admin/support/export.

## Arquivos principais

- `src/modules/core/tenant-scoped-hash.ts`
- `src/modules/agents/rag-clinical/types.ts`
- `src/modules/agents/rag-clinical/rag-clinical-agent.ts`
- `tests/unit/rag-clinical-policy.test.ts`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/operations/task-threads.md`
- `docs/operations/execution-log.md`
- `docs/operations/test-readiness-scorecard.md`

## Validacao

- `npm run test:unit` - passou com 196 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhum PubMed, revista real, LLM, embeddings, vector DB, banco, endpoint,
  audit store, observability sink, Mercado Pago, dado real ou segredo foi
  conectado.
- Salt material atual e placeholder provider-free para contrato/teste, nao
  segredo de producao.
- Contratos internos de RAG ainda mantem ids crus para validacao de fontes,
  citacoes e sintese pelo Coordenador AI; essas estruturas nao sao superficies
  seguras para logs/admin/support/export sem projecao dedicada.

## Riscos restantes

- `sourcePolicy` e `citations` ainda podem conter source/document/evidence ids
  crus em contratos internos.
- Billing ainda possui provider event/idempotency ids crus em metadata segura e
  deve ser o proximo marco antes de Mercado Pago real.
- Salt production-ready, rotacao e gestao de segredo precisam de ADR antes de
  endpoint ou persistencia real.

## Proximo passo recomendado

Aplicar hash tenant-scoped em billing (`providerEventId`, `idempotencyKey`,
`last_provider_event_id`, `converted_by_provider_event_id`) antes de configurar
Mercado Pago real.
