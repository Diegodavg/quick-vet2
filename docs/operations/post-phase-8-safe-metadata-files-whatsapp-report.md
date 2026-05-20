# Post-Phase 8 Safe Metadata Files/WhatsApp Adoption Report

Date: 2026-05-20
Owner: main-coordination-thread
Status: provider-free code, test and documentation milestone.

## Objective

Migrar os safe logs de files e WhatsApp para perfis centrais de safe metadata,
reduzindo drift antes de qualquer storage real, WhatsApp real, webhook real,
provider SDK, audit store, observability sink, banco, fila, LLM, embeddings,
vector DB ou dado real.

## Scope Completed

Esta rodada:

- adicionou `metadataRedacted` aos safe logs de file upload/intake;
- adicionou `metadataRedacted` aos safe logs de file access/download/delete;
- adicionou `metadataRedacted` aos safe logs de WhatsApp ingestion;
- adicionou `metadataRedacted` aos safe logs de webhook security;
- criou helpers publicos `createFileUploadSafeMetadata`,
  `createFileAccessSafeMetadata`, `createWhatsAppIngestionSafeMetadata` e
  `createWhatsAppWebhookSafeMetadata`;
- preservou os safe logs existentes como contratos publicos;
- reforcou testes para URL, token, raw content, filename, base64, object key,
  payload, phone, headers e signature-like values;
- registrou ADR, execution log, task thread, scorecard, acceptance e este
  relatorio.

## Boundaries Preserved

Esta rodada nao criou:

- storage real;
- bucket, object key real, signed URL, download URL ou arquivo real;
- WhatsApp real;
- webhook real;
- provider SDK;
- audit store;
- observability sink;
- banco, fila ou cache real;
- LLM, embeddings ou vector DB;
- Mercado Pago;
- dados reais de tutor, animal, profissional, mensagem, audio, imagem, PDF,
  laudo, exame, arquivo, auditoria ou pagamento;
- segredo, token, verify token, signature secret, cookie, private key ou signed
  URL.

## Contract Delta

| Area | Provider-free decision | Future alignment needed |
| --- | --- | --- |
| Files intake metadata | Upload safe log recebe `metadataRedacted` com flags, codigos, midia/MIME, tamanho e futuro storage contract. | Definir hash tenant-scoped para file ids antes de storage real. |
| Files access metadata | Access safe log recebe `metadataRedacted` com action, outcome, lifecycle, tenant flags, reason count e futuro temporary URL contract. | Integrar repository/endpoint apenas depois de ADR de storage e audit persistence. |
| WhatsApp ingestion metadata | Ingestion safe log recebe `metadataRedacted` com provider, event type, flags de ids, conteudo, midia, status, gate states e warning count. | Definir hash tenant-scoped para provider ids e idempotency keys antes de webhook real. |
| WhatsApp webhook metadata | Webhook security safe log recebe `metadataRedacted` com provider, metodo, accepted e contagens de headers/query keys. | Validar assinatura real somente depois de credenciais e secret management aprovados. |
| Public API | Safe logs existentes foram preservados; `metadataRedacted` e helpers foram adicionados. | Futura persistencia deve preferir `metadataRedacted` e nao os logs estruturais completos. |

## Verification

Validacao final desta rodada passou antes do commit:

- `npm run test:unit` passou com 182 testes;
- `npm run check:post-phase-1` passou;
- `npm run typecheck` passou;
- `npm run lint` passou;
- `npm run check` passou;
- `npm run build` passou.

Observacao: `npm run check` manteve apenas avisos nao bloqueantes ja conhecidos
de tooling opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.

## Risks

- Provider ids, idempotency keys e file ids ainda nao usam hash/salt
  tenant-scoped; o slice usa presenca/contadores para evitar exposicao.
- Safe logs legados continuam existindo para compatibilidade; persistencia
  futura deve escolher `metadataRedacted`.
- RAG clinico e AI Coordinator ja migraram para perfis centrais em marco
  posterior; FarmacoVet/agentes especialistas e admin projection ainda precisam
  migrar.
- Se futuros campos forem adicionados em files/WhatsApp sem atualizar perfil e
  testes, eles serao removidos por fail-closed.

## Next Steps

1. Migrar FarmacoVet, triagem, diagnostico e compliance para o helper central.
2. Migrar admin projections restantes para helper central quando o contrato de
   leitura/persistencia for consolidado.
3. Definir hash escopado por tenant para provider ids, file ids, source ids e
   idempotency keys antes de providers reais.
4. Manter storage, WhatsApp, audit store, observability, LLM, embeddings e vector
   DB fora de escopo ate credenciais, ADRs e revisoes LGPD/clinicas.
