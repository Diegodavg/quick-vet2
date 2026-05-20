# Post-Phase 8 Report - Tenant Hash Salt Readiness

Data: 2026-05-20

## Objetivo

Criar um gate provider-free para impedir que salt material placeholder usado em
contratos/testes de hashes tenant-scoped seja confundido com readiness de
producao.

## Threads e agentes

- Salt Map Explorer: mapeou salts hardcoded, saltVersion e testes existentes em
  WhatsApp, files, audit read, admin/support, billing, RAG e core.
- Docs/Security Explorer: mapeou ADRs, scorecard, acceptance, reports e reviews
  que ja tratavam salt production-ready como pendencia.
- Main thread Builder/Tester: implementou o contrato, testes e documentacao.

## Entrega

- Novo modulo `tenant-scoped-hash-readiness` avalia readiness de salt por
  purpose e ambiente.
- Placeholder provider-free e permitido fora de producao apenas com
  `productionReady=false`.
- Producao falha fechado para placeholder, salt ausente, salt curto, manager
  desconhecido, rotacao ausente e rotacao vencida.
- A decisao nunca serializa `saltMaterial` bruto.
- O contrato segue provider-free: nao le secret manager, `.env`, banco, rede,
  storage, fila, provider, LLM, embeddings ou vector DB.

## Arquivos principais

- `src/modules/core/tenant-scoped-hash-readiness.ts`
- `tests/unit/tenant-scoped-hash-readiness.test.ts`
- `docs/architecture/salt-readiness.md`
- `specs/acceptance/salt-readiness-acceptance.md`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/architecture/secret-scanning-policy.md`
- `docs/architecture/phase-8-production-hardening.md`
- `docs/operations/task-threads.md`
- `docs/operations/execution-log.md`
- `docs/operations/test-readiness-scorecard.md`

## Validacao

- `npm run test:unit` - passou com 209 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhum secret manager real foi escolhido ou conectado.
- Nenhum valor real de salt, `.env`, credencial, banco, endpoint, storage,
  provider, WhatsApp, Mercado Pago, LLM, embeddings, vector DB ou dado real foi
  introduzido.
- Os placeholders atuais continuam nos modulos como contrato provider-free; o
  proximo passo e trocar runtime futuro para um salt provider boundary.

## Riscos restantes

- Salt provider real ainda precisa de ADR final, dono, secret source, rotacao,
  rollback e plano de dual-read/dual-write para referencias duraveis.
- O schema Prisma de planejamento ainda lista alguns campos crus de provider e
  storage que devem ser revisados antes de persistencia real.
- `createTenantScopedFingerprint` continua util para contratos estruturados, mas
  precisa de allow-list por kind antes de aceitar payloads reais em producao.

## Proximo passo recomendado

Criar contratos falsos de repository/endpoint que consumam apenas superficies
seguras e exigir salt provider boundary antes de qualquer provider real,
auditoria persistida, suporte, exportacao ou observabilidade.
