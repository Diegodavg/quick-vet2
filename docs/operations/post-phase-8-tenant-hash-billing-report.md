# Post-Phase 8 Report - Tenant Hash in Billing Safe Metadata

Data: 2026-05-20

## Objetivo

Aplicar hashes tenant-scoped nas superficies seguras de billing/trial e do
contrato provider-free de Mercado Pago antes de qualquer checkout, webhook,
SDK/API, banco, fila ou provider real.

## Threads e agentes

- Billing Explorer: mapeou providerEventId, idempotencyKey,
  last_provider_event_id, converted_by_provider_event_id e metadata segura.
- Test/Docs Explorer: mapeou testes, cenarios estaticos, checkers e docs que
  precisavam refletir a troca para hashes.
- Main thread Builder/Tester: implementou hashes em billing safe metadata,
  reforcou testes e atualizou documentacao.

## Entrega

- `billing_event_safe` nao permite mais `provider_event_id`,
  `last_provider_event_id` ou `converted_by_provider_event_id` crus.
- Metadata segura de billing usa `provider_event_id_hash`,
  `idempotency_key_hash`, `last_provider_event_id_hash` e
  `converted_by_provider_event_id_hash`.
- `BillingProviderEvent`, `BillingWebhookEnvelope` e idempotency continuam com
  ids crus como contrato interno nao persistivel para deduplicacao e
  reconciliacao.
- O contrato provider-free de Mercado Pago gera hash quando existe
  `organizationId`.
- Cenários F6/F7 passam a tratar provider event em log/audit como hash.

## Arquivos principais

- `src/modules/billing/billing-policy.ts`
- `src/modules/billing/mercado-pago-contracts.ts`
- `src/modules/billing/index.ts`
- `tests/unit/trial-billing-policy.test.ts`
- `tests/static/phase-6-billing-mercado-pago-scenarios.json`
- `tests/static/phase-7-admin-audit-scenarios.json`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/architecture/security-test-matrix.md`
- `docs/operations/task-threads.md`
- `docs/operations/execution-log.md`
- `docs/operations/test-readiness-scorecard.md`

## Validacao

- `npm run test:unit` - passou com 198 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhum checkout, webhook real, Mercado Pago SDK/API, banco, fila, rede, dado
  real ou segredo foi conectado.
- Salt material atual e placeholder provider-free para contrato/teste, nao
  segredo de producao.
- `providerEventId` e `idempotencyKey` continuam no contrato interno e no schema
  planejado; nao devem ser copiados para logs/admin/support/export sem hash.

## Riscos restantes

- Salt production-ready, rotacao e armazenamento seguro precisam de ADR antes
  de Mercado Pago real.
- Banco/idempotency store real ainda nao existe; duplicidade segue testada por
  contrato em memoria.
- Support ticket e projecoes seguras de RAG source policy/citations continuam
  como hardening futuro.

## Proximo passo recomendado

Criar hash tenant-scoped para support ticket references e depois uma projecao
segura de RAG source policy/citations antes de admin/support/export duravel.
