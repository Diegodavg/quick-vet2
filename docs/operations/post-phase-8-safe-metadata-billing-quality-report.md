# Post-Phase 8 Safe Metadata Billing/Quality Adoption Report

Date: 2026-05-20
Owner: main-coordination-thread
Status: provider-free code, test and documentation milestone.

## Objective

Migrar billing e quality para o helper central de safe metadata, reduzindo drift
entre redaction helpers locais antes de qualquer Mercado Pago real,
observability sink, audit store, suporte real, export real, provider SDK, banco,
storage, fila, LLM, embeddings, vector DB ou dado real.

## Scope Completed

Esta rodada:

- manteve as funcoes publicas `createBillingAuditSafeMetadata`,
  `mergeBillingAuditSafeMetadata`, `createQualityAuditSafeMetadata` e
  `mergeQualityAuditSafeMetadata`;
- criou o perfil `billing_event_safe` dentro de `billing-policy`;
- criou o perfil `quality_gate_safe` dentro de `quality-gate`;
- removeu redaction local duplicada de billing e quality;
- reaproveitou `createSafeMetadata` e `mergeSafeMetadata`;
- reforcou testes para URL e bearer token dentro de chaves permitidas;
- registrou ADR, execution log, task thread, scorecard e este relatorio.

## Boundaries Preserved

Esta rodada nao criou:

- checkout real;
- webhook real;
- Mercado Pago SDK/API call;
- observability sink;
- audit store;
- banco, fila ou storage real;
- WhatsApp real;
- LLM, embeddings ou vector DB;
- provider SDK;
- dados reais de pagamento, tutor, animal, profissional, mensagem, prompt,
  arquivo, laudo, exame ou auditoria;
- segredo, access token, webhook secret, cookie, private key ou signed URL.

## Contract Delta

| Area | Provider-free decision | Future alignment needed |
| --- | --- | --- |
| Billing metadata | Billing passa por allow-list central e redige valores inseguros. | Adicionar hash tenant-scoped para provider event ids antes de webhook real. |
| Quality metadata | Quality passa por allow-list central e redige tokens/URLs em campos permitidos. | Adicionar testes para transcripts/model output quando houver eval harness real. |
| Public API | Funcoes publicas existentes foram preservadas. | Migrar tipos para unions de keys quando os perfis estabilizarem. |
| Provider boundary | Nenhum provider, rede, storage, banco ou fila foi conectado. | Mercado Pago sandbox so depois de secret management e webhook signature reais. |

## Verification

Validacao final desta rodada passou antes do commit:

- `npm run test:unit` passou com 178 testes;
- `npm run check:post-phase-1` passou;
- `npm run typecheck` passou;
- `npm run lint` passou;
- `npm run check` passou;
- `npm run build` passou.

## Risks

- Provider event id ainda e string segura no contrato atual; antes de webhook
  real, o projeto deve definir hash/salt tenant-scoped.
- RAG clinico e AI Coordinator ja migraram para perfis centrais em marco
  posterior; FarmacoVet/agentes especialistas, admin projections,
  support/export e futuras leituras persistidas ainda precisam migrar.
- Se futuros campos forem adicionados em billing/quality sem atualizar perfil e
  testes, eles serao removidos por fail-closed.

## Next Steps

1. Migrar FarmacoVet/agentes especialistas para `ai_agent_safe`.
2. Migrar admin projections, support/export e leituras persistidas restantes
   para perfis centrais.
3. Definir hash escopado por tenant para provider ids, file ids e message ids
   antes de providers reais.
