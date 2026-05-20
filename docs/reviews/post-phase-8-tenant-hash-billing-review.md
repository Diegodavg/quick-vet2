# Review - Tenant Hash in Billing Safe Metadata

Data: 2026-05-20

## Resultado

Sem achados bloqueantes no escopo provider-free atual.

## O que foi revisado

- Metadata segura de billing nao aceita mais provider event ids crus.
- Idempotency decision, reducer de assinatura, conversao de trial e contrato
  Mercado Pago provider-free usam hashes tenant-scoped quando existe tenant.
- Idempotencia interna continua usando `idempotencyKey` cru apenas no contrato
  interno, sem persistir esse valor na metadata segura.
- Cenários estaticos F6/F7 deixam de listar `providerEventId` como campo de
  log/audit permitido.

## Evidencias

- `npm run test:unit` passou com 198 testes.
- `npm run check:post-phase-1` passou.
- `npm run typecheck` passou.
- `npm run lint` passou.
- `npm run check` passou.
- `npm run build` passou.

## Riscos nao bloqueantes

- O schema planejado ainda tem `providerEventId` operacional unico; isso e
  aceitavel para idempotencia futura, mas views/logs devem usar hash.
- Salt provider-free ainda nao representa segredo de producao.
- Mercado Pago real, webhooks, banco e filas continuam fora de escopo.

## Recomendacao

Prosseguir com support ticket hash e projecao segura de RAG source
policy/citations antes de expor dados em admin, suporte, export ou audit store
real.
