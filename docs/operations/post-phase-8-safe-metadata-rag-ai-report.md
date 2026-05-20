# Post-Phase 8 Safe Metadata RAG/AI Adoption Report

Date: 2026-05-20
Owner: main-coordination-thread
Status: provider-free code, test and documentation milestone.

## Objective

Migrar RAG clinico e AI Coordinator para perfis centrais de metadata segura,
preservando contratos publicos e garantindo que evidencias cientificas, fontes,
citacoes, prompts, chunks, texto clinico e documentos privados nao entrem em
logs persistiveis antes de qualquer provider real.

## Scope Completed

Esta rodada:

- adicionou `metadataRedacted` ao `RagClinicalSafeLog`;
- adicionou helper publico `createRagClinicalSafeMetadata`;
- adicionou `metadataRedacted` ao `CoordinatorAuditSafeMetadata`;
- adicionou helper publico `createAiCoordinatorSafeMetadata`;
- preservou os campos estruturais existentes de RAG e Coordenador AI;
- reforcou testes unitarios contra URL, prompt, raw clinical text, final draft,
  model output, tool trace, dose/protocol text, query text, sanitized excerpt,
  chunk, prompt injection text, source URL e document id privado;
- registrou ADR, execution log, task thread, scorecard, acceptance e este
  relatorio.

## Boundaries Preserved

Esta rodada nao criou:

- PubMed real, PubMed Central real, revista cientifica real ou crawler;
- LLM, OpenAI, embeddings, vector DB ou RAG real;
- banco, storage, fila, cache ou observability sink;
- WhatsApp, Mercado Pago ou provider SDK;
- leitura de documentos, PDFs, laudos, imagens, audios ou historico real;
- dado real de tutor, animal, profissional, organizacao, exame, mensagem,
  prompt, artigo, citacao, pagamento ou auditoria;
- segredo, token, URL assinada, chave privada ou credencial.

## Contract Delta

| Area | Provider-free decision | Future alignment needed |
| --- | --- | --- |
| RAG clinical metadata | Safe log recebe `metadataRedacted` com status, retrieval status, source/evidence/citation counts, source policy outcome e bucket counts. | Definir hash tenant-scoped para source ids e document ids antes de retrieval real. |
| AI Coordinator metadata | Audit-safe metadata recebe `metadataRedacted` com canal, tipo, contagens, intencao, risco, rota, agentes, disclaimers, source families e estado. | Migrar triagem, diagnostico, compliance e FarmacoVet para `ai_agent_safe`. |
| Public API | Campos legados foram preservados; `metadataRedacted` foi adicionado. | Futura persistencia deve preferir `metadataRedacted` e nao objetos estruturais completos. |
| Scientific RAG boundary | Literatura cientifica continua base primaria documentada, mas sem connector real nesta rodada. | PubMed/revistas reais so depois de adapters, licencas, vetting clinico e politica de citacao aprovados. |

## Verification

Validacao completa desta rodada passou antes do commit:

- `npm run test:unit` passou com 184 testes;
- `npm run check:post-phase-1` passou;
- `npm run typecheck` passou;
- `npm run lint` passou;
- `npm run check` passou;
- `npm run build` passou.

Observacao: `npm run check` manteve apenas avisos nao bloqueantes ja conhecidos
de tooling opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.

## Risks

- Source ids, document ids e future provider ids ainda nao usam hash/salt
  tenant-scoped; o slice usa contadores e status para evitar exposicao.
- RAG ainda nao consulta revistas reais; a prioridade por literatura cientifica
  permanece contrato/documentacao ate adapters reais serem aprovados.
- Safe logs legados continuam existindo para compatibilidade; persistencia
  futura deve escolher `metadataRedacted`.
- FarmacoVet, triagem, diagnostico e compliance ainda precisam de
  `metadataRedacted` proprio para fechar o perfil `ai_agent_safe` nos agentes.
- Admin projection, support/export e persisted audit read ainda precisam de
  adocao dedicada.

## Next Steps

1. Migrar FarmacoVet, triagem, diagnostico e compliance para `ai_agent_safe`.
2. Definir hash escopado por tenant para source ids, document ids, provider ids,
   file ids e idempotency keys antes de providers reais.
3. Criar adapters fake/provider-free para ranking de retrieval cientifico antes
   de conectar PubMed, PubMed Central ou revistas reais.
4. Manter LLM, embeddings, vector DB, storage, WhatsApp, Mercado Pago e dados
   reais fora de escopo ate credenciais, ADRs e revisoes LGPD/clinicas.
