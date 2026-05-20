# Post-Phase 8 Report - Tenant Hash in WhatsApp and Files

Data: 2026-05-20

## Objetivo

Aplicar hashes tenant-scoped em referencias tecnicas de WhatsApp e arquivos
antes de qualquer provider, banco, storage ou audit store real.

## Threads e agentes

- WhatsApp/Files Explorer: mapeou ids crus em safe log de WhatsApp e storage
  reference de files.
- Admin/RAG/Billing Explorer: mapeou proximas superficies de ids crus para
  rodadas futuras.
- Main thread Builder/Tester: implementou o slice de WhatsApp/files, testes e
  documentacao.

## Entrega

- `WhatsAppAuditSafeLogSummary` nao retorna mais `idempotencyKey`,
  `providerEventId` ou `providerMessageId` crus.
- Safe log de WhatsApp retorna hashes tenant-scoped para idempotency, provider
  event e provider message quando existe `organizationId`.
- `FileUploadFutureStorageReference` nao retorna mais `uploadId` ou `objectKey`
  crus.
- File upload/access retorna hashes tenant-scoped para file/upload reference e
  storage object.
- Testes de WhatsApp e files confirmam que safe logs/storage reference nao
  carregam os valores crus.

## Arquivos principais

- `src/modules/core/tenant-scoped-hash.ts`
- `src/modules/whatsapp/types.ts`
- `src/modules/whatsapp/inbound-normalizer.ts`
- `src/modules/files/types.ts`
- `src/modules/files/file-upload-policy.ts`
- `tests/unit/whatsapp-contracts.test.ts`
- `tests/unit/whatsapp-evolution-contracts.test.ts`
- `tests/unit/file-upload-policy.test.ts`
- `tests/unit/file-access-policy.test.ts`

## Validacao

- `npm run test:unit` - passou com 196 testes.
- `npm run check:post-phase-1` - passou.
- `npm run typecheck` - passou.
- `npm run lint` - passou.
- `npm run check` - passou com avisos nao bloqueantes ja conhecidos de tooling
  opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.
- `npm run build` - passou.

## Limites

- Nenhum storage provider, WhatsApp real, banco, endpoint, fila, audit store,
  Mercado Pago, LLM, embeddings, vector DB, dado real ou segredo foi conectado.
- Salt material atual e placeholder provider-free para contrato/teste, nao
  segredo de producao.
- Evento normalizado de WhatsApp ainda mantem ids crus como contrato interno de
  ingestao/idempotencia; a superficie segura e o safe log nao devem persistir
  esses ids.

## Riscos restantes

- RAG ainda possui `requestId`, `sourceId`, `documentId` e `evidenceId` crus em
  contratos de policy/citation.
- Billing ainda possui idempotency/provider event ids crus em contratos de
  pagamento.
- Support ainda aceita `ticketId` cru no input interno, embora metadata segura
  registre somente presenca.

## Proximo passo recomendado

Aplicar o mesmo padrao em RAG e billing, com prioridade para RAG porque a base
cientifica e os documentos de usuario podem misturar referencias publicas e
privadas.
