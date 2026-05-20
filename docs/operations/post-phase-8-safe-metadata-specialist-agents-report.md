# Post-Phase 8 Safe Metadata Specialist Agents Adoption Report

Date: 2026-05-20
Owner: main-coordination-thread
Status: provider-free code, test and documentation milestone.

## Objective

Migrar FarmacoVet, triagem, diagnostico e compliance para `ai_agent_safe`,
garantindo que futura persistencia/auditoria use metadados minimizados em vez
dos safe logs estruturais completos.

## Scope Completed

Esta rodada:

- criou `src/modules/core/ai-agent-safe-metadata.ts`;
- reutilizou o helper em AI Coordinator;
- adicionou `metadataRedacted` a `PharmacovetSafeLog`;
- adicionou `metadataRedacted` a `TriageSafeLog`;
- adicionou `metadataRedacted` a `DiagnosticSafeLog`;
- adicionou `metadataRedacted` a `ComplianceSafeLog`;
- preservou os campos legados dos safe logs;
- adicionou teste unitario direto para o agente de diagnostico;
- reforcou testes de FarmacoVet, triagem e compliance contra vazamento de texto
  clinico, field names, dose/protocolo, final draft, model output e tool trace;
- registrou ADR, execution log, task thread, scorecard, acceptance e este
  relatorio.

## Boundaries Preserved

Esta rodada nao criou:

- LLM, OpenAI, embeddings, vector DB ou RAG real;
- base medicamentosa real;
- banco, storage, fila, cache ou observability sink;
- WhatsApp, Mercado Pago ou provider SDK;
- endpoint real, worker real, prompt real ou resposta clinica final;
- dado real de tutor, animal, profissional, organizacao, exame, mensagem,
  medicamento, artigo, pagamento ou auditoria;
- segredo, token, URL assinada, chave privada ou credencial.

## Contract Delta

| Area | Provider-free decision | Future alignment needed |
| --- | --- | --- |
| Shared AI metadata | `ai_agent_safe` agora e helper compartilhado para Coordenador e agentes. | Evitar novos allow-lists locais para safe logs de IA. |
| FarmacoVet | Safe log recebe outcome, response mode, contagens, codigos primarios, source status e provider-free flags em `metadataRedacted`. | Definir hash tenant-scoped e fonte medicamentosa curada antes de base real. |
| Triage | Safe log recebe classification, risk metadata, question count e immediate-referral flag. | Ampliar variantes clinicas e typo/coloquialismos. |
| Diagnosis | Safe log recebe outcome, missing-context count e hypothesis placeholder metadata. | Manter sem diagnostico definitivo antes de qualquer LLM/RAG. |
| Compliance | Safe log recebe violation/request/risk/field counts e effective mode. | Futura persistencia deve ignorar arrays legados e usar `metadataRedacted`. |

## Verification

Validacao completa desta rodada passou antes do commit:

- `npm run test:unit` passou com 187 testes;
- `npm run check:post-phase-1` passou;
- `npm run typecheck` passou;
- `npm run lint` passou;
- `npm run check` passou;
- `npm run build` passou.

Observacao: `npm run check` manteve apenas avisos nao bloqueantes ja conhecidos
de tooling opcional (`pnpm`/`yarn`) e referencias documentais sensiveis.

## Risks

- Safe logs legados ainda carregam arrays e campos estruturais para
  compatibilidade; futura persistencia deve escolher `metadataRedacted`.
- Admin projection, support/export e persisted audit read ainda precisam de
  adocao central dedicada.
- Hash/salt tenant-scoped ainda nao foi definido para source ids, provider ids,
  file ids e idempotency keys.
- FarmacoVet ainda nao usa base medicamentosa real; qualquer base futura exige
  fonte licenciada/curada, versionamento, revisao clinica e testes proprios.

## Next Steps

1. Migrar admin projection, support/export e persisted audit read para perfis
   centrais.
2. Definir hash escopado por tenant para source ids, provider ids, file ids e
   idempotency keys antes de providers reais.
3. Planejar adapters fake/provider-free para scientific retrieval ranking e
   medication source readiness.
4. Manter LLM, embeddings, vector DB, storage, WhatsApp, Mercado Pago, base
   medicamentosa e dados reais fora de escopo ate credenciais, ADRs e revisoes
   LGPD/clinicas.
