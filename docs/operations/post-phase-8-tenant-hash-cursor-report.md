# Post-Phase 8 Report - Tenant Hash and Audit Cursor

Data: 2026-05-20

## Objetivo

Adicionar contratos provider-free para mascarar referencias tecnicas por tenant
e impedir que audit read aceite cursor malformado ou reutilizado fora do mesmo
contexto.

## Threads e agentes

- Cursor/Audit Explorer: mapeou riscos de cursor em audit read.
- Hash Policy Explorer: mapeou superficies que precisam de hash tenant-scoped.
- Main thread Builder/Tester: implementou helper, contratos, testes e docs.

## Entrega

- `tenant-scoped-hash` cria hashes HMAC-SHA256 escopados por tenant, kind e
  salt version.
- O helper falha fechado sem tenant, kind, salt, referencia ou com referencia
  insegura.
- Audit read agora possui cursor `audit_read_cursor_v1` vinculado a tenant,
  ator, correlation id, filtros, projection e order.
- Cursor malformado ou context-mismatched falha antes de query/projection.
- Cursor valido retorna somente hash `qvhash_v1_audit_cursor_*`.
- Metadata segura recebeu estado minimizado do cursor sem cursor bruto.

## Arquivos principais

- `src/modules/core/tenant-scoped-hash.ts`
- `src/modules/core/governance-safe-metadata.ts`
- `src/modules/audit/audit-read-policy.ts`
- `src/modules/audit/types.ts`
- `src/modules/audit/index.ts`
- `tests/unit/tenant-scoped-hash.test.ts`
- `tests/unit/audit-read-policy.test.ts`
- `docs/architecture/decisions.md`
- `docs/architecture/safe-metadata-redaction.md`
- `docs/architecture/audit-event-policy.md`
- `specs/acceptance/phase-7-acceptance.md`

## Validacao

- `npm run test:unit` - passou com 196 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhum banco, audit store, endpoint, suporte real, export real, storage,
  observability sink, WhatsApp, Mercado Pago, LLM, embeddings, vector DB, dado
  real ou segredo foi conectado.
- Salt material atual e placeholder provider-free para contrato/teste, nao
  segredo de producao.
- Adocao em WhatsApp/file/RAG/support/billing references fica para proximos
  marcos.

## Riscos restantes

- Definir armazenamento e rotacao de salt antes de endpoint real.
- Aplicar hashes tenant-scoped em ids tecnicos dos demais modulos.
- Adicionar testes de integracao quando audit repository/database existirem.
- Garantir que futuros cursores sejam assinados/rotacionaveis antes de
  exposicao publica.

## Proximo passo recomendado

Adotar o helper tenant-scoped nas superficies com maior risco de persistencia de
ids crus: WhatsApp provider message/event ids, file ids/object keys, support
ticket references e RAG source/document references.
