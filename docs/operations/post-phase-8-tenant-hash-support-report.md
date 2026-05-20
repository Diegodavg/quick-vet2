# Post-Phase 8 Report - Tenant Hash in Support Metadata

Data: 2026-05-20

## Objetivo

Aplicar hashes tenant-scoped nas referencias tecnicas de ticket de suporte nas
superficies seguras de admin, suporte e audit read antes de qualquer ferramenta
de suporte real, endpoint, banco, audit store ou observability provider.

## Threads e agentes

- Support/Admin Explorer: mapeou `ticketId`, grants de suporte,
  `auditSafeMetadata`, `metadataRedacted` e allow-lists de admin/audit.
- RAG Projection Explorer: mapeou IDs internos de RAG que ainda precisam de
  projecao segura dedicada antes de aparecerem em admin/support/export.
- Main thread Builder/Tester: implementou `supportTicketIdHash`, reforcou testes
  e atualizou documentacao.

## Entrega

- `supportTicketId` permanece apenas como contrato interno/transiente de
  justificativa de suporte.
- `auditSafeMetadata` e `metadataRedacted` passam a aceitar
  `supportTicketIdHash`.
- Tickets tecnicos recebem `qvhash_v1_support_ticket_*` quando existe tenant
  confiavel.
- Valores inseguros que parecem texto clinico, payload, URL, token ou valor
  livre ficam como `supportTicketIdPresent` sem hash duravel e sem vazamento do
  texto bruto.
- Audit read preserva `supportTicketIdHash` persistido e remove
  `supportTicketId` cru na reprojecao de metadata.

## Arquivos principais

- `src/modules/admin/admin-policy.ts`
- `src/modules/admin/index.ts`
- `src/modules/audit/audit-policy.ts`
- `src/modules/audit/types.ts`
- `src/modules/core/governance-safe-metadata.ts`
- `tests/unit/admin-audit-policy.test.ts`
- `tests/unit/audit-read-policy.test.ts`
- `tests/unit/tenant-scoped-hash.test.ts`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/operations/task-threads.md`
- `docs/operations/execution-log.md`
- `docs/operations/test-readiness-scorecard.md`

## Validacao

- `npm run test:unit` - passou com 200 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhuma ferramenta de suporte real, endpoint, banco, audit store, storage,
  observability sink, WhatsApp, Mercado Pago, LLM, embeddings, vector DB, dado
  real ou segredo foi conectado.
- Salt material atual e placeholder provider-free para contrato/teste, nao
  segredo de producao.
- RAG source policy/citations ainda podem conter IDs crus em contratos internos
  usados para validacao e sintese, mas nao devem ir para admin/support/export
  sem uma projecao segura dedicada.

## Riscos restantes

- Salt production-ready, rotacao e armazenamento seguro precisam de ADR antes de
  qualquer endpoint/provider real.
- Support grants reais ainda precisam de casos de wrong-tenant, closed-grant,
  expiry e aprovacao integrados ao futuro audit store.
- RAG source policy/citations precisam de uma projecao segura para superficies
  de admin, suporte, exportacao e auditoria duravel.

## Proximo passo recomendado

Criar uma projecao segura de RAG source policy/citations para uso externo ao
coordenador antes de qualquer admin/support/export duravel ou RAG real com
revistas cientificas.
