# Post-Phase 8 Report - Safe Repository And Endpoint Contracts

Data: 2026-05-20

## Objetivo

Criar uma fronteira provider-free para impedir que futuros repositories,
endpoints, queues, suporte, exportacao ou observabilidade aceitem pacotes
internos ricos, payload cru ou flags de runtime real.

## Threads e agentes

- Repository/Endpoint Explorer: mapeou superficies seguras existentes em admin,
  audit/audit read, files, billing, WhatsApp e RAG.
- Docs/Acceptance Explorer: mapeou ADR, arquitetura, persistence, specs,
  scorecard, report e review a atualizar.
- Main thread Builder/Tester: implementou o contrato, testes e documentacao.

## Entrega

- Novo modulo `safe-surface-contract` em core.
- `evaluateSafeSurfaceContract` exige tenant e correlation id.
- Consumers diferenciam `safeForRepository` e `safeForEndpoint`.
- O contrato nunca retorna nem persiste payload inspecionado.
- Payload cru, texto clinico, provider payload, prompt, URL, segredo, pagamento,
  IDs crus de RAG, dados cross-tenant e flags provider/DB/storage/queue/export
  falham fechado.
- Testes aceitam superficies seguras de dashboard e audit read, e negam payload
  cru/RAG-like, tenant ausente, correlation ausente e flags inseguras.

## Arquivos principais

- `src/modules/core/safe-surface-contract.ts`
- `tests/unit/safe-surface-contract.test.ts`
- `specs/features/safe-repository-endpoint-contracts.md`
- `specs/acceptance/safe-repository-endpoint-contracts-acceptance.md`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/architecture/persistence-readiness.md`
- `docs/architecture/audit-event-policy.md`
- `docs/operations/test-readiness-scorecard.md`

## Validacao

- `npm run test:unit` - passou com 215 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhum endpoint real, repository real, Prisma Client, banco, storage, fila,
  provider, suporte real, exportacao real, observabilidade, dado real ou segredo
  foi conectado.
- O contrato ainda e generico por payload inspecionado; proximos slices devem
  adicionar DTOs tipados por superficie antes de qualquer runtime real.

## Riscos restantes

- Deny-list generica nao substitui tipos por superficie.
- Futuros adapters devem checar `safeForRepository` ou `safeForEndpoint`, nao
  apenas `allowed=true`.
- Salt provider real e persistencia real ainda dependem de decisoes futuras.

## Proximo passo recomendado

Criar adapters falsos tipados para repository/endpoint que aceitem somente
decisoes permitidas deste contrato, ainda sem banco, rota HTTP, Prisma Client,
provider ou dado real.
