# Task Threads

Este documento registra a divisao de trabalho para execucao com Codex e agentes especializados.

## Rodada 71 - Scientific RAG Journal Intake Packet

Objetivo: criar pacote provider-free de intake para revistas veterinarias e
artigos, separando whitelist de fonte, artigo aprovado, licenca, citacao,
evidencia e gate de embeddings.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| RAG Source Architect | Main thread | Definir contrato `SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1`. | `src/modules/agents/rag-clinical/types.ts`, `src/modules/agents/rag-clinical/source-registry.ts` |
| RAG Admin UI Builder | Main thread | Exibir intake em `RagAdminReadinessPanel`. | `src/app/components/RagAdminReadinessPanel.tsx` |
| Clinical/Security Reviewer | Main thread | Bloquear fonte fraca como evidencia forte, texto completo restrito, dado real, segredo e prescricao autonoma. | `docs/operations/scientific-rag-journal-intake-thread.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Static Tester | Main thread | Amarrar markers, unit tests e checks scientific RAG. | `scripts/check-ui-contracts.mjs`, `scripts/check-scientific-rag-sources.mjs`, `tests/unit/rag-clinical-source-registry.test.ts` |
| Coordinator | Main thread | Validar, verificar navegador e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Criar `SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1`.
- Exibir `SCIENTIFIC_RAG_JOURNAL_INTAKE_UI_V1`.
- Manter `productionRagLive = false`.
- Manter `externalProviderCallsAllowed = false`.
- Manter `rawFullTextAllowed = false`.
- Manter `embeddingAllowed = false`.

## Rodada 70 - Commercial Beta Expansion Approval Packet

Objetivo: criar gate de aprovacao manual para qualquer expansao apos revisao do
piloto, sem liberar lote novo, provider, cobranca, dados reais, producao
clinica ou venda publica.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Expansion Architect | Main thread | Definir contrato entre revisao do piloto e expansao. | `src/modules/commercial/types.ts`, `src/modules/commercial/commercial-readiness.ts` |
| Expansion UI Builder | Main thread | Exibir aprovacao de expansao em `/sales`. | `src/app/components/BetaExpansionApprovalPanel.tsx`, `src/app/sales/page.tsx` |
| Billing/Provider Reviewer | Main thread | Bloquear Mercado Pago, WhatsApp amplo, OpenAI, storage, banco, fila e RAG sem aprovacao. | `docs/operations/beta-expansion-approval-thread.md` |
| Clinical/Security Reviewer | Main thread | Bloquear tutor direto, dado real, prescricao, diagnostico definitivo e risco LGPD. | `specs/acceptance/beta-launch-acceptance.md` |
| Static Tester | Main thread | Amarrar marcadores em UI e sales runtime checks. | `scripts/check-ui-contracts.mjs`, `tests/static/sales-mvp-runtime-expected.json`, `tests/unit/commercial-readiness.test.ts` |
| Coordinator | Main thread | Validar, verificar navegador e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Criar `COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1`.
- Exibir `BETA_EXPANSION_APPROVAL_UI_V1`.
- Liberar pedido de aprovacao somente quando a revisao do piloto estiver pronta.
- Manter `automaticExpansionAllowed = false`.
- Manter `productionClinicalTrafficAllowed = false`.
- Manter `realProviderActivationAllowed = false`.
- Manter `publicSubscriptionSaleAllowed = false`.

## Rodada 69 - Commercial Beta Pilot Review Packet

Objetivo: revisar manualmente o resultado do primeiro uso controlado antes de
conversao, cobranca automatica, ampliacao de escopo ou venda publica.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Review Architect | Main thread | Definir contrato de revisao depois do primeiro uso controlado. | `src/modules/commercial/types.ts`, `src/modules/commercial/commercial-readiness.ts` |
| Review UI Builder | Main thread | Exibir revisao manual em `/sales`. | `src/app/components/BetaPilotReviewPanel.tsx`, `src/app/sales/page.tsx` |
| Clinical/Security Reviewer | Main thread | Bloquear conversao automatica, tutor direto, dado real, provider, prescricao e diagnostico definitivo. | `docs/operations/beta-pilot-review-thread.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Static Tester | Main thread | Amarrar marcadores em UI e sales runtime checks. | `scripts/check-ui-contracts.mjs`, `tests/static/sales-mvp-runtime-expected.json`, `tests/unit/commercial-readiness.test.ts` |
| Coordinator | Main thread | Validar, verificar navegador e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Criar `COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1`.
- Exibir `BETA_PILOT_REVIEW_UI_V1`.
- Liberar revisao somente quando o primeiro uso controlado estiver pronto.
- Manter `automaticConversionAllowed = false`.
- Manter assinatura publica, checkout, provider, WhatsApp amplo, RAG live,
  dados reais, diagnostico definitivo, prescricao autonoma e tutor direto
  bloqueados.

## Rodada 68 - Commercial Beta Assisted Activation Packet

Objetivo: criar gate composto para primeiro uso controlado do piloto beta,
consumindo convite, ativacao e handoff, sem liberar producao clinica, tutor
direto, checkout, provider, dado real ou cliente real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Activation Architect | Main thread | Definir contrato composto entre convite, ativacao e handoff. | `src/modules/commercial/types.ts`, `src/modules/commercial/commercial-readiness.ts` |
| Activation UI Builder | Main thread | Exibir ativacao assistida em `/sales`. | `src/app/components/BetaAssistedActivationPanel.tsx`, `src/app/sales/page.tsx` |
| Clinical/Security Reviewer | Main thread | Bloquear tutor direto, prescricao, diagnostico, dado real, provider e segredo. | `docs/operations/beta-assisted-activation-thread.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Static Tester | Main thread | Amarrar marcadores em UI e sales runtime checks. | `scripts/check-ui-contracts.mjs`, `tests/static/sales-mvp-runtime-expected.json`, `tests/unit/commercial-readiness.test.ts` |
| Coordinator | Main thread | Validar, verificar navegador e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Criar `COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1`.
- Exibir `BETA_ASSISTED_ACTIVATION_UI_V1`.
- Liberar somente `ready_for_controlled_first_use` quando convite, ativacao e
  handoff estiverem prontos.
- Manter `clinicalProductionTrafficAllowed = false`.
- Bloquear producao clinica ampla, tutor direto, checkout, provider, RAG live,
  diagnostico definitivo, prescricao autonoma, dados reais e segredos.

## Rodada 67 - Commercial Beta Invite Packet

Objetivo: transformar o fechamento manual do beta em convite manual controlado,
sem ativar cliente real, sem primeiro uso automatico, sem checkout, sem
provider e sem dado real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Invite Architect | Main thread | Definir contrato entre fechamento, ativacao e handoff. | `src/modules/commercial/types.ts`, `src/modules/commercial/commercial-readiness.ts` |
| Invite UI Builder | Main thread | Exibir convite beta em `/sales`. | `src/app/components/BetaInvitePanel.tsx`, `src/app/sales/page.tsx` |
| Clinical/Security Reviewer | Main thread | Bloquear tutor direto, promessa clinica, dados reais, pagamento e provider. | `docs/operations/beta-invite-packet-thread.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Static Tester | Main thread | Amarrar marcadores em UI e sales runtime checks. | `scripts/check-ui-contracts.mjs`, `tests/static/sales-mvp-runtime-expected.json`, `tests/unit/commercial-readiness.test.ts` |
| Coordinator | Main thread | Validar, verificar navegador e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Criar `COMMERCIAL_BETA_INVITE_PACKET_V1`.
- Exibir `BETA_INVITE_UI_V1`.
- Permitir convite manual somente depois do fechamento manual pronto.
- Deixar claro que convite nao libera primeiro uso: ativacao e handoff seguem
  obrigatorios.
- Bloquear dados pessoais, clinicos, financeiros, segredos, acesso direto ao
  tutor e claims de provider/producao.
- Nao criar formulario, CRM, banco, provider, checkout, WhatsApp real, IA, RAG,
  dado real, segredo ou cliente real.

## Rodada 66 - Public Closed Beta CTA

Objetivo: adicionar na landing uma secao publica de solicitacao de beta fechado,
sem formulario real, sem checkout publico e sem captura de dado sensivel,
mantendo a venda como processo manual assistido.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Landing CTA Builder | Main thread | Criar secao `BETA_REQUEST_UI_V1` e linkar na landing. | `src/app/components/BetaRequestSection.tsx`, `src/app/components/Phase2LandingSections.tsx`, `src/app/page.tsx` |
| Commercial Reviewer | Main thread | Garantir copy de beta fechado, equipe designada e tutor fora do acesso direto. | `docs/operations/beta-go-to-market-runbook.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Static Tester | Main thread | Amarrar marcadores em checks UI e beta launch. | `scripts/check-ui-contracts.mjs`, `tests/static/beta-launch-readiness-expected.json` |
| Coordinator | Main thread | Validar, verificar navegador e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Exibir "Solicitar beta fechado".
- Marcar `MUST_BE_MANUAL`.
- Declarar sem formulario real, sem checkout publico e pagamento manual
  aprovado antes de cobrar.
- Reforcar uso por equipe designada e tutor final fora do acesso direto.
- Nao criar formulario, lead capture, banco, provider, checkout, WhatsApp real,
  IA, RAG, dado real ou segredo.

## Rodada 65 - Pilot Activation UI Checklist

Objetivo: transformar o runbook manual de onboarding de cliente piloto em um
checklist visivel em `/sales`, para apoiar venda beta sem provider pago e sem
dados reais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Pilot UI Builder | Main thread | Criar checklist visual de ativacao piloto e sinais de pausa. | `src/app/components/PilotActivationChecklist.tsx`, `src/app/sales/page.tsx` |
| Contract Tester | Main thread | Amarrar marcadores em UI e sales runtime checks. | `scripts/check-ui-contracts.mjs`, `tests/static/sales-mvp-runtime-expected.json` |
| Docs/Specs | Main thread | Atualizar runbook, specs, aceite e trilha operacional. | `docs/operations/pilot-activation-ui-thread.md`, `docs/operations/customer-pilot-onboarding-runbook.md`, `specs/**` |
| Coordinator | Main thread | Validar, verificar visualmente e commitar. | checks, browser, status e commit |

Escopo desta rodada:

- Exibir `PILOT_ACTIVATION_UI_V1`.
- Listar qualificacao, responsavel, perfis, termos, privacidade, aviso clinico,
  plano beta, WhatsApp/simulador, primeiro teste assistido e revisao.
- Mostrar sinais para Pausar cliente piloto.
- Nao criar formularios com dados reais, checkout, provider, banco, storage,
  fila, IA, RAG, WhatsApp real, dado real ou segredo.

## Rodada 64 - Sales Readiness UI

Objetivo: criar a tela `/sales` para responder, de forma testavel e honesta,
o que pode ser vendido agora e o que segue bloqueado, consumindo somente o
snapshot comercial provider-free existente e sem checkout, provider, banco,
auth real, WhatsApp real, IA, dado real ou segredo.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Sales UI Builder | Main thread | Criar pagina de prontidao comercial com beta fechado, bloqueios e gates. | `src/app/sales/page.tsx`, `src/app/components/AppShell.tsx` |
| Auth Registry Keeper | Main thread | Registrar a nova rota protegida e manter drift check consistente. | `src/modules/auth/auth-route-registry.ts`, `tests/static/auth-route-registry-expected.json`, `tests/unit/auth-route-registry.test.ts` |
| Static Contract Tester | Main thread | Amarrar marcadores da UI nos checks provider-free. | `scripts/check-ui-contracts.mjs`, `tests/static/sales-mvp-runtime-expected.json` |
| Docs/Specs | Main thread | Registrar contrato de tela comercial e aceite. | `docs/operations/sales-readiness-ui-thread.md`, `specs/features/sales-mvp-runtime.md`, `specs/acceptance/sales-mvp-runtime-acceptance.md` |
| Coordinator | Main thread | Validar, verificar visualmente e commit verde. | checks, browser, status e commit |

Escopo desta rodada:

- Mostrar `canSellClosedBeta` como beta fechado manual.
- Mostrar venda publica automatica bloqueada.
- Explicar que tutor nao recebe acesso direto ao WhatsApp da IA no modelo
  inicial.
- Mostrar Mercado Pago `not_connected`, sem checkout real.
- Listar gates e proximas acoes sem custo.
- Nao criar cobranca, provider, rota API nova, banco, storage, fila, IA, RAG,
  dado real ou segredo.

## Rodada 63 - RAG Admin Readiness Static UI Fixture

Objetivo: criar uma fixture visual estatica no Admin para a readiness do RAG,
consumindo somente shape sintetico tipado pela projecao segura e sem endpoint,
banco, storage, rede, provider, LLM, vector DB, WhatsApp, Mercado Pago, dado
clinico real ou segredo.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| UI Explorer | Main thread | Mapear admin page, componentes existentes e checks UI. | leitura em `src/app/**`, `scripts/check-ui-contracts.mjs` |
| UI Builder | Main thread | Criar painel estatico RAG admin readiness com fixture sintetica e flags de seguranca. | `src/app/components/RagAdminReadinessPanel.tsx`, `src/app/admin/page.tsx` |
| UI Tester | Main thread | Reforcar checks UI e validar sem provider/runtime. | `scripts/check-ui-contracts.mjs` |
| Docs/Specs | Main thread | Registrar trilha operacional, feature spec e aceite da fixture UI. | `docs/operations/scientific-rag-admin-readiness-ui-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, verificar visualmente, fazer commit e manter parada antes de custo, credenciais e producao. | checks, browser, status e commit |

Escopo desta rodada:

- Renderizar status, cards, etapas, contagens, guardrails e familia de fonte.
- Usar apenas fixture sintetica local tipada por
  `RagClinicalPipelineAdminReadinessProjection`.
- Exibir explicitamente que nao ha pergunta, lookup, achado, referencia bruta,
  payload de provider, API externa ou dado real.
- Nao criar API route, server action, repository, banco, storage, rede, LLM,
  vector DB, WhatsApp, Mercado Pago, dado real ou segredo.

## Rodada 62 - RAG Admin Readiness Surface Contract

Objetivo: criar um contrato provider-free para a futura tela/admin readiness do
RAG, consumindo somente a projecao segura de handoff e expondo cards, estagios,
contagens, severidades e codigos seguros sem nenhum dado clinico, provedor ou
acao executavel.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Admin Readiness Architect | Main thread | Definir status, nivel de readiness, cards e linhas de estagio permitidos. | `src/modules/agents/rag-clinical/types.ts` |
| Admin Readiness Builder | Main thread | Criar projector provider-free para futura UI/admin do RAG. | `src/modules/agents/rag-clinical/pipeline-admin-readiness.ts`, `src/modules/agents/rag-clinical/index.ts` |
| Admin Readiness Tester | Main thread | Cobrir ready, degraded, discovery-only e handoff inseguro/forjado. | `tests/unit/rag-clinical-pipeline-admin-readiness.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional, feature spec e aceite da readiness admin. | `docs/operations/scientific-rag-admin-readiness-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter parada antes de custo, credenciais e producao. | checks, status e commit |

Escopo desta rodada:

- Consumir somente `RagClinicalPipelineSafeHandoffProjection`.
- Gerar cards de pipeline, evidencia, cobertura de fontes e safety gates.
- Gerar linhas de estagio para metadata, ranking, extraction e RAG package.
- Permitir display degradado quando o pipeline bloqueia por politica segura.
- Bloquear display quando o handoff vier de superficie errada, runtime
  inseguro, API externa, resposta clinica final, raw content ou provider
  payload.
- Nao criar pagina, endpoint, banco, storage, rede, LLM, vector DB, WhatsApp,
  Mercado Pago, dado real ou segredo.

## Rodada 61 - RAG Pipeline Safe Handoff Projection

Objetivo: criar uma projecao provider-free e segura do pipeline RAG para
Coordenador, Admin, Auditoria e Suporte, expondo apenas status, contagens,
codigos, hashes tenant-scoped e familias de fonte, sem texto clinico cru,
pergunta, achado, citacao textual, artigo, payload de provedor ou acao
executavel.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Handoff Architect | Main thread | Definir contrato de handoff seguro, status, blocos e sinais por etapa. | `src/modules/agents/rag-clinical/types.ts` |
| Handoff Builder | Main thread | Criar projector seguro para resultado completo do pipeline RAG. | `src/modules/agents/rag-clinical/pipeline-handoff.ts`, `src/modules/agents/rag-clinical/index.ts` |
| Handoff Tester | Main thread | Cobrir ready, metadata block, discovery-only e pipeline forjado com runtime inseguro. | `tests/unit/rag-clinical-pipeline-handoff.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional, feature spec e aceite do handoff seguro. | `docs/operations/scientific-rag-pipeline-handoff-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter parada antes de custo, credenciais e producao. | checks, status e commit |

Escopo desta rodada:

- Projetar resultado do pipeline com enums, contagens, codigos e hashes.
- Incluir status de metadata, ranking, extraction e package.
- Bloquear handoff quando resultado forjado indicar provider, API externa ou
  resposta clinica final.
- Reutilizar a projecao segura do package RAG quando ela existir.
- Nao expor pergunta, lookup value, termos, excerpt, finding, label de citacao,
  source reference, mensagens de bloco ou textos de acao.
- Nao criar endpoint, tela, banco, storage, rede, LLM, vector DB, WhatsApp,
  Mercado Pago, dado real ou segredo.

## Rodada 60 - RAG Pipeline Dry Run Provider-Free

Objetivo: criar o contrato provider-free que compoe adaptador de metadados,
ranking de recuperacao, extracao de evidencias e pacote do RAG clinical agent
em uma unica trilha dry-run, ainda sem rede, LLM, artigo real, embeddings,
vector DB, banco, storage, WhatsApp, Mercado Pago, resposta clinica final ou
prescricao.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Pipeline Architect | Main thread | Definir contrato de request, status por etapa, blocos e resultado coordenavel. | `src/modules/agents/rag-clinical/types.ts` |
| Pipeline Builder | Main thread | Compor metadata adapter, retrieval ranker, evidence extractor e RAG package. | `src/modules/agents/rag-clinical/pipeline.ts`, `src/modules/agents/rag-clinical/index.ts` |
| Pipeline Tester | Main thread | Cobrir happy path, discovery-only, no-sources e bloqueios por politica. | `tests/unit/rag-clinical-pipeline.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional, feature spec e aceite do pipeline dry-run. | `docs/operations/scientific-rag-pipeline-dry-run-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter parada antes de custo, credenciais e producao. | checks, status e commit |

Escopo desta rodada:

- Executar a cadeia local apenas com fixtures sinteticas e contratos aprovados.
- Interromper por etapa quando metadata, ranking, extraction ou source policy
  bloquear o fluxo.
- Entregar um pacote seguro para Coordenador e Compliance quando houver
  evidencias metadata-only citaveis.
- Preservar status explicitos para discovery-only e ausencia de fontes.
- Registrar que nenhuma chamada real a PubMed, PMC, NLM, OpenAI, embeddings,
  vector DB, banco, storage, rede, WhatsApp, Mercado Pago ou LLM foi feita.
- Nao gerar resposta clinica final, diagnostico definitivo ou prescricao
  autonoma.

## Rodada 59 - RAG Evidence Extraction Provider-Free

Objetivo: criar o contrato provider-free que transforma resultados cientificos
ranqueados em `evidenceItems` estruturados para o RAG clinical agent, ainda sem
LLM, artigo real, full text, embeddings, vector DB, banco, storage, rede,
resposta clinica final ou prescricao.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Evidence Architect | Main thread | Definir contrato de extracao, status, blocos, traces e limites clinicos. | `src/modules/agents/rag-clinical/types.ts` |
| Evidence Builder | Main thread | Criar extrator provider-free metadata-only sobre resultados ranqueados. | `src/modules/agents/rag-clinical/evidence-extractor.ts`, `src/modules/agents/rag-clinical/index.ts` |
| Evidence Tester | Main thread | Cobrir fluxo metadata -> ranking -> evidence -> RAG package e bloqueios de LLM/raw/final/prescricao. | `tests/unit/rag-clinical-evidence-extractor.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional e aceite da extracao de evidencias. | `docs/operations/scientific-rag-evidence-extraction-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter parada antes de custo, credenciais e producao. | checks, status e commit |

Escopo desta rodada:

- Gerar `evidenceItems` apenas a partir de `retrievalResults` citaveis.
- Usar somente metadados normalizados, nunca corpo de artigo, guideline,
  documento, imagem, audio, exame ou prompt clinico.
- Marcar findings como metadata-only e sem claim clinico extraido.
- Bloquear LLM, raw content, resposta clinica final e prescricao autonoma.
- Bloquear ranking que tenha chamado embeddings, vector DB, banco, rede ou
  retornado raw content.
- Manter discovery-only fora de evidence/citacao.
- Permitir que o RAG clinical agent empacote retrieval + evidence para
  Coordenador e Compliance, sem resposta final.

## Rodada 58 - RAG Retrieval Ranking Provider-Free

Objetivo: criar o contrato provider-free que transforma metadados cientificos
aprovados em candidatos ordenados de recuperacao, ainda sem embeddings, vector
DB, banco, storage, rede, artigo real, snippet real ou resposta clinica final.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Ranking Architect | Main thread | Definir contrato de entrada/saida, status, blocos e scores explicaveis. | `src/modules/agents/rag-clinical/types.ts` |
| Ranking Builder | Main thread | Criar ranker provider-free sobre resultados do metadata adapter. | `src/modules/agents/rag-clinical/retrieval-ranker.ts`, `src/modules/agents/rag-clinical/index.ts` |
| Ranking Tester | Main thread | Cobrir ranking positivo, discovery-only, bloqueios de provider e proibicoes de embedding/vector DB/banco/rede/raw content. | `tests/unit/rag-clinical-retrieval-ranker.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional e aceite do ranking cientifico. | `docs/operations/scientific-rag-retrieval-ranking-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter parada antes de custo, credenciais e producao. | checks, status e commit |

Escopo desta rodada:

- Rankear apenas resultados `ready` ou `empty` do metadata adapter.
- Revalidar que metadados sao provider-free e nao chamaram rede, API paga,
  full text ou raw logging.
- Bloquear embedding, vector DB, database, network e raw content nessa camada.
- Ordenar candidatos por familia de fonte, forca de evidencia, match de termos,
  recencia e capacidade de citacao.
- Manter NLM discovery-only fora de `retrievalResults`.
- Entregar `retrievalResults` seguros para o RAG clinical agent, sem excerpt,
  artigo, provider payload, dado clinico real ou segredo.

## Rodada 57 - RAG Metadata Adapter Provider-Free

Objetivo: criar o contrato de adaptador de metadados PubMed/PMC/NLM em modo
provider-free, usando apenas fixtures sinteticas e o source registry aprovado,
sem rede, API paga, full text, embeddings, banco, storage ou artigo real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Metadata Architect | Main thread | Definir perfis PubMed, PMC e NLM discovery e limites de request/response. | `src/modules/agents/rag-clinical/types.ts` |
| Adapter Builder | Main thread | Criar fake adapter provider-free que filtra fixtures e revalida o source registry. | `src/modules/agents/rag-clinical/metadata-adapter.ts`, `src/modules/agents/rag-clinical/index.ts` |
| Adapter Tester | Main thread | Cobrir perfis, happy path, bloqueios de provider, full text, raw logging, registry e mismatch. | `tests/unit/rag-clinical-metadata-adapter.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional e aceite do adaptador de metadados. | `docs/operations/scientific-rag-metadata-adapter-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter parada antes de custo, credenciais e producao. | checks, status e commit |

Escopo desta rodada:

- Declarar perfis `pubmed_metadata`, `pubmed_central_metadata` e
  `nlm_veterinary_discovery`.
- Aceitar somente `pmid`, `pmcid`, `doi` ou `query` conforme o perfil.
- Exigir rede, API paga, full text e raw logging desativados.
- Filtrar apenas fixtures sinteticas aprovadas pelo source registry.
- Bloquear provider/profile mismatch, lookup kind incompativel, source family
  incompativel, candidato bloqueado pelo registry e tentativas de provider real.
- Nenhum PubMed, PMC, NLM, OpenAI, embedding, vector DB, banco, storage, rede,
  WhatsApp, Mercado Pago, artigo real, dado clinico real ou segredo e usado.

## Rodada 56 - RAG Scientific Source Registry

Objetivo: transformar a whitelist cientifica em um contrato provider-free de
source registry, ainda sem PubMed ao vivo, embeddings, vector DB, storage, banco
ou artigo real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Registry Builder | Main thread | Criar politicas e avaliador provider-free para familias cientificas permitidas. | `src/modules/agents/rag-clinical/source-registry.ts`, `src/modules/agents/rag-clinical/types.ts` |
| Registry Tester | Main thread | Cobrir fonte aprovada, metadados faltantes, discovery-only, user document como ciencia, full-text/licenca e bloqueio de provider. | `tests/unit/rag-clinical-source-registry.test.ts` |
| Docs/Specs | Main thread | Registrar trilha operacional e aceite do source registry. | `docs/operations/scientific-rag-source-registry-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md` |
| Coordinator | Main thread | Validar, fazer commit e manter bloqueios de custo/credencial/producao. | checks, status e commit |

Escopo desta rodada:

- Registrar familias: PubMed/MEDLINE, PubMed Central, NLM Veterinary Science
  Search, WSAVA, AAHA, guidelines/consensos e journals veterinarios revisados.
- Permitir somente metadados aprovados e citacao normalizada em modo
  provider-free.
- Manter NLM Veterinary Science Search como discovery-only.
- Bloquear user documents promovidos a ciencia, full text sem licenca,
  embeddings antes de budget gate, provider calls e raw full text.
- Nenhum PubMed, PMC, OpenAI, embedding, vector DB, banco, storage, rede,
  WhatsApp, Mercado Pago, artigo real, dado clinico real ou segredo e usado.

## Rodada 55 - Launch A-Z para venda

Objetivo: enquanto a verificacao do numero na Meta esta bloqueada por limite de
tentativas, preparar tudo que nao depende do usuario, custo, credenciais,
aprovacao juridica/clinica ou trafego real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| L0 | Explorer/Gauss | Auditoria A-Z do que falta para produto vendavel. | Somente leitura |
| L1 | RAG Worker/Mencius | Whitelist cientifica, plano de ingestao e criterios do RAG. | `docs/architecture/scientific-rag-source-whitelist.md`, `docs/operations/scientific-rag-ingestion-thread.md`, `specs/features/scientific-rag-ingestion.md`, `specs/acceptance/scientific-rag-ingestion-acceptance.md`, `tests/static/scientific-rag-source-whitelist-expected.json`, `scripts/check-scientific-rag-sources.mjs` |
| L1.8 | RAG UI Worker/Curie | Lista visual das familias cientificas no admin sem ingestao real. | `src/app/components/RagAdminReadinessPanel.tsx`, `docs/operations/scientific-rag-admin-sources-ui-thread.md`, `scripts/check-ui-contracts.mjs`, `scripts/check-scientific-rag-sources.mjs` |
| L2 | Runtime Worker/Raman | Runtime vendavel provider-free para beta manual, trial e billing-only. | `docs/operations/sales-mvp-runtime-thread.md`, `specs/features/sales-mvp-runtime.md`, `specs/acceptance/sales-mvp-runtime-acceptance.md`, `tests/static/sales-mvp-runtime-expected.json`, `scripts/check-sales-mvp-runtime.mjs` |
| L3 | Launch Worker/Harvey | Checklist de launch, beta go-to-market, onboarding de piloto e aceite. | `docs/operations/launch-blocker-checklist.md`, `docs/operations/beta-go-to-market-runbook.md`, `docs/operations/customer-pilot-onboarding-runbook.md`, `specs/acceptance/beta-launch-acceptance.md`, `tests/static/beta-launch-readiness-expected.json`, `scripts/check-beta-launch-readiness.mjs` |
| L4 | Coordinator/Main | Plano mestre, integracao, validacao, deploy, commits e automacao de continuidade. | `docs/operations/a-to-z-launch-execution-plan.md`, `docs/operations/task-threads.md`, checks, relatorios e commits |
| L5 | Billing UI Worker/Noether | Tela de billing manual para beta pago sem provider, checkout ou captura de pagamento. | `src/app/components/ManualBetaBillingPanel.tsx`, `src/app/billing/page.tsx`, `docs/operations/manual-beta-billing-ui-thread.md`, `scripts/check-ui-contracts.mjs` |
| L6 | Release Checker/Turing | Check local do pacote `netlify-public` antes de deploy externo. | `scripts/check-netlify-public-release.mjs`, `tests/static/netlify-public-release-expected.json`, `docs/operations/netlify-public-release-check-thread.md` |

### Regras desta rodada

- Executar por padrao tudo que for local, sem custo e provider-free.
- Nao repetir tentativa de SMS da Meta ate a janela de bloqueio esfriar.
- Nao conectar Mercado Pago, OpenAI, banco, storage, auth pago ou dominio pago
  sem parada explicita.
- Nao usar dados clinicos reais nem prometer aprovacao juridica/clinica.
- Cada trilha deve terminar com validacao possivel, arquivos alterados e riscos.

## Rodada 1 - Fundacao executavel

Objetivo: transformar a fundacao documental em um esqueleto tecnico e operacional, sem integrar APIs reais nem implementar funcionalidades completas.

## Rodada Atual - Realinhamento de Produto: Primeiro Atendimento

Objetivo: corrigir o posicionamento do produto para o fluxo real de uso: tutor chega
presencialmente, liga ou manda mensagem para a clinica; atendente ou medico veterinario
consulta a IA especializada pelo WhatsApp contratado; a IA responde para a equipe; a
equipe orienta triagem, coleta dados, encaminha presencialmente ou escala para veterinario.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| P1 | Explorer/Beauvoir | Auditar textos desalinhados com a proposta correta. | Read-only em `src/app/**`, `docs/**`, `specs/**` |
| P2 | Docs/Ptolemy | Criar fluxo oficial de primeiro atendimento e trilhas de tarefas. | `docs/product/first-attendance-flow.md`, `docs/operations/first-attendance-task-trails.md` |
| P3 | Tester/Sartre | Criar guardrail estatico para impedir regressao de posicionamento. | `tests/static/first-attendance-positioning-expected.json`, `scripts/check-first-attendance-positioning.mjs`, `package.json` |
| P4 | Coordinator/Main | Ajustar UI, docs antigas, specs, prompt OpenAI e integrar check na suite global. | `src/app/**`, `docs/**`, `specs/**`, `scripts/check-static-suite.mjs` |

### Criterio de aceite desta rodada

- UI usa "apoio ao primeiro atendimento" como narrativa central.
- WhatsApp da IA e descrito como canal contratado/plano pago usado pela equipe da clinica.
- Tutor final nao aparece como usuario direto da IA.
- Atendente/veterinario/equipe aparecem como usuarios internos que consultam a IA.
- Trial de 7 dias ou 30 mensagens bloqueia novas consultas depois do limite.
- Respostas continuam com limites clinicos, sem diagnostico definitivo e sem prescricao autonoma.
- `npm run check:first-attendance-positioning` fica conectado a `npm run check`.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| T1 | Architect/Planner | Quebrar fases em tarefas implementaveis, dependencias e criterios. | `docs/product/implementation-roadmap.md`, `docs/architecture/module-contracts.md`, `docs/architecture/phase-1-task-breakdown.md` |
| T2 | Frontend Builder | Criar app shell Next.js/Tailwind nao funcional para landing e telas basicas. | `src/app/**`, configs Next/Tailwind/TS |
| T3 | Backend Contracts Builder | Criar contratos TypeScript e politicas puras de dominio. | `src/modules/core/**`, `specs/features/module-contracts.md` |
| T4 | Tester/Clinical Safety | Criar matrizes de teste, planos e casos de seguranca clinica. | `tests/**` planos e casos |
| T5 | Security + Compliance Reviewer | Criar threat model, retencao, risco clinico e criterios LGPD. | `docs/architecture/threat-model.md`, `docs/architecture/data-retention-policy.md`, `docs/clinical/clinical-risk-register.md`, `specs/acceptance/security-compliance-acceptance.md` |
| Coordinator | Main thread | Integrar, revisar, ajustar package/configs, rodar verificacoes e relatar. | Arquivos de coordenacao e ajustes transversais |

## Regra de execucao

- Cada thread trabalha em area separada.
- Nenhuma thread deve reverter alteracoes de outra.
- O coordenador revisa e integra no final.
- Produto real, APIs externas, IA, Mercado Pago e WhatsApp real continuam fora de escopo nesta rodada.

## Ordem recomendada apos a rodada

1. Revisar documentos de tarefas e contratos.
2. Escolher Auth e provider WhatsApp para MVP.
3. Implementar auth/organizacoes.
4. Implementar onboarding e trial.
5. Ligar dashboard aos dados reais.
6. Integrar WhatsApp em sandbox.

## Rodada 2 - Fase 1.1 Auth e Organizacoes

Objetivo: iniciar a primeira feature real em formato skeleton, ainda sem provider externo, banco ou API.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.1-A | Architect/Planner | Plano executavel de auth/orgs e avaliacao de provider. | `docs/operations/phase-1-1-execution.md`, `docs/architecture/auth-provider-evaluation.md`, `specs/features/organizations.md`, `specs/acceptance/organizations-acceptance.md` |
| F1.1-B | Backend Domain Builder | Contratos e politicas puras de auth, organizacoes, usuarios e validacao. | `src/modules/auth/**`, `src/modules/organizations/**`, `src/modules/users/**` |
| F1.1-C | Frontend Builder | Telas estaticas de dashboard, onboarding e admin alinhadas a auth/org readiness. | `src/app/components/ProgressList.tsx`, `src/app/components/DataTable.tsx`, paginas selecionadas |
| F1.1-D | Tester | Planos de teste para auth, organizacoes, perfis e isolamento. | `tests/unit/**`, `tests/integration/**`, `tests/e2e/**` selecionados |
| F1.1-E | Security Reviewer | Checklist de seguranca, isolamento tenant e aceite de auth. | `docs/architecture/auth-security-checklist.md`, `docs/architecture/tenant-isolation-policy.md`, `specs/acceptance/auth-security-acceptance.md` |
| Coordinator | Main thread | Inicializar Git, registrar execucao, integrar e verificar. | `docs/operations/**`, verificacoes e ajustes pequenos |

## Rodada 3 - Fase 1.2 Adapter Local e Persistencia

Objetivo: criar uma base executavel sem dependencias externas para evoluir auth/organizacoes antes de conectar provider real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.2-A | Architect/Planner | Planejar adapter local, checks sem dependencias e readiness de persistencia. | `docs/operations/phase-1-2-execution.md`, `docs/architecture/local-auth-adapter.md`, `docs/architecture/persistence-readiness.md`, `specs/features/local-auth-adapter.md` |
| F1.2-B | Backend Auth Adapter Builder | Criar interfaces e adapter local/mock de auth. | `src/modules/auth/provider-adapter.ts`, `src/modules/auth/local-auth-adapter.ts`, `src/modules/auth/dev-session-fixtures.ts`, `src/modules/auth/index.ts` |
| F1.2-C | Persistence Planner | Criar schema Prisma preliminar e documentar modelo de dados. | `prisma/schema.prisma`, `docs/architecture/data-model.md`, `specs/features/persistence.md`, `specs/acceptance/persistence-acceptance.md` |
| F1.2-D | Verification/Tester | Criar checagens sem dependencias e cenarios de dominio. | `scripts/check-source-contracts.mjs`, `tests/domain-scenarios/**`, planos selecionados |
| F1.2-E | Frontend + Security Docs | Atualizar readiness visual e documentar limites de seguranca do adapter local. | `src/app/components/AuthReadinessPanel.tsx`, paginas selecionadas, docs/specs selecionados |
| Coordinator | Main thread | Registrar rodada, integrar scripts e rodar verificacoes possiveis. | `docs/operations/**`, `package.json`, verificacoes |

## Rodada 4 - Fase 1.3 Checks, Revisoes e Setup

Objetivo: reforcar verificacoes sem dependencias, revisar contratos criados e preparar o ambiente para commit, install e testes reais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.3-A | Environment/Git Planner | Documentar setup local, identidade Git, install, checks, build e primeiro commit. | `docs/operations/phase-1-3-execution.md`, `docs/operations/environment-setup.md`, `docs/operations/git-first-commit.md` |
| F1.3-B | Verification Builder | Criar checks estaticos sem dependencias para Prisma e UI. | `scripts/check-prisma-schema.mjs`, `scripts/check-ui-contracts.mjs`, `tests/static/**` |
| F1.3-C | Backend Domain Reviewer | Revisar adapter local e criterios/testes antes de Clerk real. | `docs/reviews/f1-3-auth-adapter-review.md`, `tests/unit/auth-adapter-executable-roadmap.md`, `specs/acceptance/auth-adapter-contract-acceptance.md` |
| F1.3-D | Persistence Reviewer | Revisar schema Prisma e criterios de validacao futura. | `docs/reviews/f1-3-prisma-schema-review.md`, `tests/integration/prisma-validation-roadmap.md`, `specs/acceptance/prisma-schema-contract-acceptance.md` |
| F1.3-E | Frontend QA Reviewer | Revisar app shell, rotas, responsividade e aceitacao visual. | `docs/reviews/f1-3-frontend-static-review.md`, `tests/e2e/frontend-readiness-roadmap.md`, `specs/acceptance/frontend-static-acceptance.md` |
| Coordinator | Main thread | Registrar rodada, integrar `package.json`, rodar checks e relatar. | `docs/operations/**`, `package.json`, verificacoes |

## Rodada 5 - Fase 1.4 Hardening

Objetivo: fechar riscos detectados nas revisoes antes de qualquer integracao real de auth, banco ou IA.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.4-A | Planner/Handoff | Plano de hardening e handoff para testes executaveis. | `docs/operations/phase-1-4-execution.md`, `docs/operations/test-execution-handoff.md`, `docs/architecture/auth-hardening-plan.md` |
| F1.4-B | Backend Hardening Builder | Guardrail de producao para adapter local/mock. | `src/modules/auth/local-auth-guard.ts`, `src/modules/auth/local-auth-adapter.ts`, `src/modules/auth/index.ts`, `specs/acceptance/local-auth-production-guard-acceptance.md` |
| F1.4-C | Static Checks Builder | Check estatico de auth guard e runner agregado. | `scripts/check-auth-guard.mjs`, `scripts/check-static-suite.mjs`, `tests/static/**` |
| F1.4-D | Persistence Risk Builder | Invariantes de auditoria e consumo de trial. | `docs/architecture/audit-event-policy.md`, `docs/architecture/trial-consumption-invariants.md`, `specs/acceptance/audit-trial-invariants-acceptance.md` |
| F1.4-E | Clinical/Security Reviewer | Limites clinicos por perfil/role e casos de boundary. | `docs/reviews/f1-4-security-clinical-review.md`, `tests/clinical-safety/auth-profile-boundary-cases.md`, `specs/acceptance/clinical-access-boundary-acceptance.md` |
| Coordinator | Main thread | Registrar rodada, integrar checks e rodar verificacoes. | `docs/operations/**`, `package.json`, verificacoes |

## Rodada 6 - Fase 1.5 Clinical Access Policy

Objetivo: transformar limites clinicos por perfil/role em policy pura, testavel e verificavel antes de qualquer agente de IA responder clinicamente.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.5-A | Clinical Access Planner | Plano, arquitetura e spec da policy de acesso clinico. | `docs/operations/phase-1-5-execution.md`, `docs/architecture/clinical-access-policy.md`, `specs/features/clinical-access-policy.md` |
| F1.5-B | Backend Clinical Access Builder | Contratos e helpers puros de clinical access. | `src/modules/clinical-access/**` |
| F1.5-C | Static Checks Builder | Check estatico e cenarios de clinical access. | `scripts/check-clinical-access.mjs`, `tests/static/clinical-access-scenarios.json`, `tests/static/checks-manifest.json` |
| F1.5-D | Clinical Safety Tester | Planos de teste e aceite clinico da policy. | `tests/clinical-safety/clinical-access-policy-cases.md`, `tests/unit/clinical-access-policy.test-plan.md`, `specs/acceptance/clinical-access-policy-acceptance.md` |
| F1.5-E | Frontend/Docs Integrator | Matriz visual estatica de perfis/limites. | `src/app/components/ClinicalAccessMatrix.tsx`, `src/app/admin/page.tsx`, docs/specs selecionados |
| Coordinator | Main thread | Registrar rodada, integrar checks e rodar suite. | `docs/operations/**`, `package.json`, verificacoes |

## Rodada 7 - Fase 1.6 Domain Scenario Runner

Objetivo: validar cenarios JSON de dominio com Node puro, sem depender de `npm`, `tsc` ou importacao de modulos TypeScript.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.6-A | Scenario Runner Planner | Plano, arquitetura e spec do runner sem dependencias. | `docs/operations/phase-1-6-execution.md`, `docs/architecture/no-dependency-scenario-runner.md`, `specs/features/domain-scenario-runner.md` |
| F1.6-B | Scenario Runner Builder | Scripts Node para validar cenarios JSON. | `scripts/run-domain-scenarios.mjs`, `scripts/check-domain-scenarios.mjs`, `tests/domain-scenarios/README.md` |
| F1.6-C | Clinical Scenario Expander | Cenários adicionais de clinical access e emergencia. | `tests/domain-scenarios/clinical-access-executable-scenarios.json`, `tests/clinical-safety/emergency-referral-scenarios.md`, `specs/acceptance/domain-scenario-runner-acceptance.md` |
| F1.6-D | Auth Scenario Expander | Cenarios de auth guard, tenant isolation e sessoes. | `tests/domain-scenarios/auth-guard-executable-scenarios.json`, `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`, `specs/acceptance/domain-auth-tenant-scenarios-acceptance.md` |
| F1.6-E | QA/Docs Integrator | Manifest, scorecard e revisao de riscos/limites. | `docs/reviews/f1-6-scenario-runner-review.md`, `tests/static/checks-manifest.json`, `docs/operations/test-readiness-scorecard.md` |
| Coordinator | Main thread | Registrar rodada, integrar package e rodar checks. | `docs/operations/**`, `package.json`, verificacoes |

## Rodada 8 - Fase 1.7 Traceability Governance

Objetivo: ligar specs, acceptance, riscos, cenarios, planos de teste e modulos donos antes de avancar para implementacao real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.7-A | Architect/Planner | Plano e spec de governanca de rastreabilidade. | `docs/operations/phase-1-7-execution.md`, `specs/features/traceability-governance.md` |
| F1.7-B | Traceability Builder | Matriz JSON e checker sem dependencias. | `tests/traceability/feature-traceability.json`, `scripts/check-traceability.mjs` |
| F1.7-C | Clinical Safety Reviewer | Matriz clinica e plano de teste de seguranca clinica. | `docs/clinical/clinical-safety-traceability.md`, `tests/clinical-safety/clinical-safety-traceability.test-plan.md` |
| F1.7-D | Security Reviewer | Matriz LGPD/auditoria/tenant/billing trial e plano de integracao. | `docs/architecture/security-test-matrix.md`, `tests/integration/security-tenant-audit.test-plan.md` |
| F1.7-E | Reviewer/Tester Integrator | Revisao da suite estatica e manifest. | `docs/reviews/f1-7-traceability-review.md`, `tests/static/checks-manifest.json` |
| Coordinator | Main thread | Integrar checker na suite, registrar rodada e rodar validacoes. | `docs/operations/**`, `package.json`, `scripts/check-static-suite.mjs`, verificacoes |

## Rodada 9 - Fase 1.8 Tooling Readiness

Objetivo: diagnosticar bloqueios do ambiente local e preparar a ponte para testes executaveis reais sem instalar dependencias nem conectar providers.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.8-A | Architect/Planner | Plano e spec de tooling readiness e testes runtime futuros. | `docs/operations/phase-1-8-execution.md`, `specs/features/tooling-and-runtime-tests.md` |
| F1.8-B | Tooling Builder | Script de diagnostico sem dependencias e expectativas do ambiente. | `scripts/check-tooling-readiness.mjs`, `tests/static/tooling-readiness-expected.json` |
| F1.8-C | Tester | Roadmap de conversao das matrizes em testes executaveis. | `tests/runtime/README.md`, `tests/runtime/executable-test-roadmap.md` |
| F1.8-D | Security/Release Reviewer | Runbooks de setup local e primeiro commit seguro. | `docs/operations/local-tooling-runbook.md`, `docs/operations/first-commit-checklist.md` |
| F1.8-E | Reviewer/Integrator | Revisao do encaixe do tooling readiness na suite. | `docs/reviews/f1-8-tooling-readiness-review.md`, `tests/static/checks-manifest.json` |
| Coordinator | Main thread | Integrar diagnostico em modo nao estrito, registrar rodada e rodar validacoes. | `docs/operations/**`, `package.json`, `scripts/check-static-suite.mjs`, verificacoes |

## Rodada 10 - Fase 1.9 Pre-Commit Readiness

Objetivo: preparar o primeiro checkpoint Git com diagnostico seguro, sem criar commit e sem configurar identidade pelo usuario.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.9-A | Architect/Planner | Plano e spec de pre-commit readiness. | `docs/operations/phase-1-9-execution.md`, `specs/features/precommit-readiness.md` |
| F1.9-B | Tooling/Security Builder | Script de readiness para primeiro commit e expectativas. | `scripts/check-first-commit-readiness.mjs`, `tests/static/first-commit-readiness-expected.json` |
| F1.9-C | Security Reviewer | Politica e plano de scan de segredos/dados sensiveis. | `docs/architecture/secret-scanning-policy.md`, `tests/security/first-commit-secret-scan.test-plan.md` |
| F1.9-D | Tester | Contrato do futuro harness runtime. | `tests/runtime/test-harness-contract.md`, `specs/acceptance/runtime-test-harness-acceptance.md` |
| F1.9-E | Reviewer/Integrator | Revisao do encaixe do first-commit readiness na suite. | `docs/reviews/f1-9-first-commit-readiness-review.md`, `tests/static/checks-manifest.json` |
| Coordinator | Main thread | Integrar diagnostico em modo nao estrito, registrar rodada e rodar validacoes. | `docs/operations/**`, `package.json`, `scripts/check-static-suite.mjs`, verificacoes |

## Rodada 11 - Fase 1.10 Commit Candidate Review Pack

Objetivo: preparar um pacote manual de decisao para primeiro commit, sem fazer staging, commit ou configuracao de identidade Git.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F1.10-A | Architect/Planner | Plano e spec do commit candidate review pack. | `docs/operations/phase-1-10-execution.md`, `specs/features/commit-candidate-review.md` |
| F1.10-B | Security Reviewer | Revisao dos marcadores sensiveis atuais. | `docs/operations/sensitive-marker-review.md` |
| F1.10-C | Tooling Builder | Relatorio manual de candidato a commit. | `scripts/report-commit-candidate.mjs`, `tests/static/commit-candidate-report-expected.json` |
| F1.10-D | Tester/Release Acceptance | Criterios de aceitacao e plano de teste do pacote. | `specs/acceptance/commit-candidate-review-acceptance.md`, `tests/static/commit-candidate-review.test-plan.md` |
| F1.10-E | Reviewer/Integrator | Revisao e decisao de manter o report manual-only. | `docs/reviews/f1-10-commit-candidate-review.md`, `tests/static/checks-manifest.json` |
| Coordinator | Main thread | Adicionar comandos manuais, registrar rodada e rodar validacoes. | `docs/operations/**`, `package.json`, verificacoes |

## Rodada 12 - Fase 2 Landing, Onboarding, Validacao e Trial

Objetivo: implementar a primeira camada visivel de produto e regras locais de onboarding/trial, ainda sem conectar WhatsApp, Mercado Pago, IA, banco real ou validadores oficiais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F2-A | Architect/Planner | Planejar escopo, specs, criterios e handoff da Fase 2. | `docs/operations/phase-2-execution.md`, `docs/operations/phase-2-report.md`, `specs/features/phase-2-landing-onboarding-trial.md`, `specs/acceptance/phase-2-acceptance.md` |
| F2-B | Frontend Builder | Construir landing comercial e onboarding local/interativo sem provider real. | `src/app/page.tsx`, `src/app/onboarding/page.tsx`, `src/app/components/Phase2LandingSections.tsx`, `src/app/components/Phase2OnboardingFlow.tsx`, `src/app/components/TrialStatusPanel.tsx` |
| F2-C | Backend Domain Builder | Fortalecer contratos puros de validacao de perfil, consentimentos e trial. | `src/modules/users/**`, `src/modules/core/**` |
| F2-D | Tester | Criar cenarios e checker no-dependency para landing, onboarding, perfil e trial. | `scripts/check-phase-2.mjs`, `tests/static/phase-2-onboarding-scenarios.json`, planos de teste selecionados |
| F2-E | Clinical/Security Reviewer | Revisar LGPD, limites clinicos, logs, consentimentos e dados sensiveis. | `docs/reviews/f2-clinical-security-review.md`, `docs/architecture/phase-2-lgpd-onboarding-risk.md`, `tests/clinical-safety/phase-2-onboarding-clinical-boundaries.md` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

## Rodada 13 - Fase 3 WhatsApp Ingestion Provider-Free

Objetivo: preparar contratos, tela de status, seguranca e testes de ingestao WhatsApp para texto, audio, imagem, PDF/documento e status, ainda sem API real, credenciais, banco, storage, IA/RAG ou Mercado Pago.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F3-A | Architect/Planner | Planejar lifecycle, specs, acceptance, ADR e handoff da Fase 3. | `docs/operations/phase-3-execution.md`, `docs/operations/phase-3-report.md`, `specs/features/phase-3-whatsapp-ingestion.md`, `specs/acceptance/phase-3-acceptance.md`, `docs/architecture/decisions.md` |
| F3-B | WhatsApp Backend Contracts Builder | Criar contratos provider-free de provider, normalizacao, seguranca de webhook, gates e idempotencia. | `src/modules/whatsapp/**` |
| F3-C | Tester | Criar cenarios e checker no-dependency para ingestion WhatsApp. | `scripts/check-phase-3.mjs`, `tests/static/phase-3-whatsapp-scenarios.json`, planos de teste selecionados |
| F3-D | Security/Compliance Reviewer | Revisar LGPD, assinatura, retries, rate limit, logs, midia sensivel e risco Evolution/Baileys. | `docs/reviews/f3-whatsapp-security-review.md`, `docs/architecture/phase-3-whatsapp-security.md`, `tests/security/phase-3-whatsapp-security.test-plan.md`, `tests/clinical-safety/phase-3-whatsapp-clinical-boundaries.md` |
| F3-E | Frontend Status Builder | Atualizar tela estatica de WhatsApp com readiness provider-free. | `src/app/whatsapp/page.tsx` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

## Rodada 14 - Fase 4 AI Coordinator e Agentes Basicos

Objetivo: criar o skeleton provider-free do Coordenador AI e dos agentes basicos de triagem, diagnostico-suporte e compliance, ainda sem LLM real, RAG, OpenAI, banco, filas reais, WhatsApp real ou Mercado Pago.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F4-A | Architect/Planner | Planejar lifecycle, contratos, specs, acceptance, ADR e handoff da Fase 4. | `docs/operations/phase-4-execution.md`, `docs/operations/phase-4-report.md`, `specs/features/phase-4-ai-coordinator-basic-agents.md`, `specs/acceptance/phase-4-acceptance.md`, `docs/architecture/decisions.md` |
| F4-B | AI Coordinator Contracts Builder | Criar contratos, classificador de risco deterministico e policy skeleton do coordenador. | `src/modules/ai-coordinator/**` |
| F4-C | Basic Agents Builder | Criar agentes deterministico/skeleton de triagem, diagnostico-suporte e compliance. | `src/modules/agents/triage/**`, `src/modules/agents/diagnosis/**`, `src/modules/agents/compliance/**` |
| F4-D | Tester | Criar cenarios e checker no-dependency para coordenador e agentes basicos. | `scripts/check-phase-4.mjs`, `tests/static/phase-4-ai-coordinator-scenarios.json`, planos de teste selecionados |
| F4-E | Clinical/Security Reviewer | Revisar emergencia, diagnostico, prescricao, perfis, LGPD/logs, tenant e ausencia de LLM real. | `docs/reviews/f4-ai-clinical-safety-review.md`, `docs/architecture/phase-4-ai-safety-and-compliance.md`, `tests/security/phase-4-ai-security.test-plan.md` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

## Rodada 15 - Fase 5 RAG Cientifico e FarmacoVet

Objetivo: criar contratos e governanca provider-free para RAG clinico e FarmacoVet, ainda sem OpenAI, PubMed, embeddings, vector DB, base medicamentosa real, banco, storage, filas, WhatsApp real ou Mercado Pago.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F5-A | Architect/Planner | Planejar lifecycle, specs, acceptance, relatorio e ADR da Fase 5. | `docs/operations/phase-5-execution.md`, `docs/operations/phase-5-report.md`, `specs/features/phase-5-rag-pharmacovet.md`, `specs/acceptance/phase-5-acceptance.md`, `docs/architecture/decisions.md` |
| F5-B | RAG Clinical Contracts Builder | Criar contratos provider-free de RAG, fonte, citacao, evidencia e tenant/document permission. | `src/modules/agents/rag-clinical/**` |
| F5-C | FarmacoVet Contracts Builder | Criar contratos provider-free de seguranca medicamentosa, perfis, toxicidade, interacoes e bloqueio de dose/prescricao. | `src/modules/agents/pharmacovet/**` |
| F5-D | Tester | Criar cenarios e planos de teste no-dependency para RAG/FarmacoVet. | `tests/static/phase-5-rag-pharmacovet-scenarios.json`, planos selecionados |
| F5-E | Clinical/Security Reviewer | Revisar citacoes falsas, tenant isolation, LGPD, user documents, evidencias fracas, intoxicacao e prescricao indevida. | `docs/reviews/f5-rag-pharmacovet-safety-review.md`, `docs/architecture/phase-5-rag-medication-safety.md`, `tests/security/phase-5-rag-medication-security.test-plan.md` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `scripts/check-phase-5.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

Escopo desta rodada:

- Preparar RAG clinico como pacote de evidencia para o Coordenador AI, nao como resposta final.
- Exigir citacao valida quando fonte cientifica, guideline, medicamento, caso pratico ou documento de usuario for usado.
- Bloquear citacao ausente, fonte nao autorizada e documento de outro tenant.
- Preparar FarmacoVet como pacote de seguranca medicamentosa, sem base real e sem dose/prescricao autonoma.
- Manter limites por perfil: veterinario com apoio tecnico cauteloso, estudante educacional, atendente triagem/escalonamento.
- Encaminhar intoxicacao e sinais graves para atendimento presencial imediato antes de qualquer explicacao medicamentosa.
- Manter o projeto sem providers reais, sem dados clinicos reais e sem resposta clinica final em producao.

## Rodada 16 - Fase 6 Billing, Trial e Mercado Pago

Objetivo: criar contratos e readiness provider-free para billing, trial e Mercado Pago futuro, ainda sem credenciais, checkout real, webhooks reais, cobranca, banco real, filas, WhatsApp real ou provider de pagamento.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F6-A | Architect/Planner | Planejar lifecycle, specs, acceptance, relatorio e ADR da Fase 6. | `docs/operations/phase-6-execution.md`, `docs/operations/phase-6-report.md`, `specs/features/phase-6-billing-mercado-pago.md`, `specs/acceptance/phase-6-acceptance.md`, `docs/architecture/decisions.md` |
| F6-B | Billing Contracts Builder | Criar contratos provider-free de planos, assinatura, trial, webhook envelope, idempotencia, acesso clinico e auditoria segura. | `src/modules/billing/**` |
| F6-C | Frontend Billing Readiness Builder | Atualizar tela local de billing/trial, bloqueio, consumo e readiness Mercado Pago sem checkout real. | `src/app/billing/page.tsx` |
| F6-D | Tester | Criar cenarios e checker no-dependency para billing/trial/Mercado Pago. | `scripts/check-phase-6.mjs`, `tests/static/phase-6-billing-mercado-pago-scenarios.json`, planos selecionados |
| F6-E | Security/Compliance Reviewer | Revisar logs financeiros, idempotencia, replay/webhook signature futura, acesso billing e fronteira clinica. | `docs/reviews/f6-billing-payment-security-review.md`, `docs/architecture/phase-6-billing-security.md`, `tests/clinical-safety/phase-6-billing-clinical-access-boundaries.md` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

Escopo desta rodada:

- Modelar trial de 7 dias ou 30 mensagens/interacoes relevantes, o que vencer primeiro.
- Bloquear novas interacoes clinicas quando trial ou assinatura nao permitem, preservando historico.
- Manter tela de billing acessivel mesmo com acesso clinico bloqueado.
- Preparar contratos Mercado Pago para assinatura recorrente futura sem SDK, API, credencial ou webhook real.
- Modelar idempotencia, duplicidade e eventos fora de ordem antes de qualquer provider real.
- Impedir logs com dados de pagamento, payload bruto, tokens, segredo de webhook, dados clinicos brutos ou documentos sensiveis.
- Manter emergencia e seguranca clinica separadas de cobranca: sinais graves continuam orientados para atendimento presencial imediato.

## Rodada 17 - Fase 7 Admin, Logs e Auditoria

Objetivo: preparar dashboard administrativo, logs, auditoria, gestao da clinica e suporte interno em modo provider-free, ainda sem banco real, auth provider, dados reais, observability provider, exportacao real ou console de suporte real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F7-A | Architect/Planner | Planejar lifecycle, specs, acceptance, relatorio e ADR da Fase 7. | `docs/operations/phase-7-execution.md`, `docs/operations/phase-7-report.md`, `specs/features/phase-7-admin-audit-dashboard.md`, `specs/acceptance/phase-7-acceptance.md`, `docs/architecture/decisions.md` |
| F7-B | Admin/Audit Contracts Builder | Criar contratos provider-free de permissoes admin, suporte interno, eventos de auditoria, redaction e tenant scope. | `src/modules/admin/**`, `src/modules/audit/**` |
| F7-C | Frontend Admin Readiness Builder | Atualizar tela local de admin com dashboard, auditoria, logs, billing, WhatsApp, arquivos e safety em fixtures fake. | `src/app/admin/page.tsx` |
| F7-D | Tester | Criar cenarios e checker no-dependency para admin/auditoria. | `scripts/check-phase-7.mjs`, `tests/static/phase-7-admin-audit-scenarios.json`, planos selecionados |
| F7-E | Security/LGPD Reviewer | Revisar tenant isolation, RBAC, suporte interno, exportacao futura, logs minimizados e fronteira clinica. | `docs/reviews/f7-admin-audit-security-review.md`, `docs/architecture/phase-7-admin-audit-security.md`, `tests/security/phase-7-admin-audit-security.test-plan.md` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

Escopo desta rodada:

- Preparar admin como painel operacional, nao como atalho clinico ou cross-tenant.
- Separar roles administrativas de perfis clinicos validados.
- Modelar audit logs append-only, tenant-scoped e com metadados minimizados.
- Exigir justificativa, escopo temporal e auditoria para suporte interno futuro.
- Impedir exibicao de conteudo clinico bruto, payloads de pagamento, prompts completos, midias, PDFs, tokens ou segredos em logs/admin.
- Modelar exportacao futura como bloqueada ate especificacao propria, redacao e revisao de seguranca.
- Manter o projeto sem banco real, auth provider, suporte real, observability provider, export real, Mercado Pago, WhatsApp, IA, storage ou dados reais.

## Rodada 18 - Fase 8 Seguranca Clinica, Qualidade e Hardening

Objetivo: preparar testes clinicos de seguranca, avaliacao de qualidade, hardening e readiness provider-free para producao, ainda sem release real, providers reais, IA real, banco real, observabilidade externa, rollback real ou dados reais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| F8-A | Architect/Planner | Planejar safety eval gates, specs, acceptance, relatorio e ADR da Fase 8. | `docs/operations/phase-8-execution.md`, `docs/operations/phase-8-report.md`, `specs/features/phase-8-clinical-safety-hardening.md`, `specs/acceptance/phase-8-acceptance.md`, `docs/architecture/decisions.md` |
| F8-B | Quality Contracts Builder | Criar contratos provider-free de quality gates, release readiness, red-team, LGPD/log hygiene, tenant isolation, provider readiness, rollback e incidente. | `src/modules/quality/**` |
| F8-C | Tester | Criar cenarios e checker no-dependency para safety, red-team, hardening e readiness. | `scripts/check-phase-8.mjs`, `tests/static/phase-8-quality-hardening-scenarios.json`, planos selecionados |
| F8-D | Security/Clinical Safety Reviewer | Revisar seguranca clinica, LGPD, producao, observabilidade, incident response, rollback, backups e bloqueios externos. | `docs/reviews/f8-clinical-safety-hardening-review.md`, `docs/architecture/phase-8-production-hardening.md`, `tests/security/phase-8-lgpd-production-security.test-plan.md` |
| Coordinator | Main thread | Integrar suite, manifest, registros operacionais, checks e commit. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json`, `docs/operations/**`, verificacoes |

Escopo desta rodada:

- Definir Fase 8 como gate de readiness, nao como aprovacao de producao real.
- Modelar safety eval gates para emergencia, diagnostico, prescricao, perfis, fontes, prompt injection, tenant isolation, LGPD/logs, billing, observabilidade, rollback e aprovacao externa.
- Criar modulo provider-free `quality` para decisoes deterministicas de release readiness.
- Criar cenarios no-dependency para emergencias, perfis, RAG sem citacao, logs sensiveis, billing/trial, provider readiness, rollback e aprovacao legal/clinica.
- Bloquear producao quando houver falhas criticas, dependencias externas nao aprovadas ou ausencia de aprovacao legal/DPO e clinica.
- Manter o projeto sem providers reais, credenciais, dados reais, observabilidade externa, release real, rollback real ou resposta clinica real.

## Rodada 19 - Pos-Fase 4 Testes Provider-Free Criticos

Objetivo: converter contratos ja criados de RAG, FarmacoVet e seguranca clinica
em testes unitarios executaveis, sem providers reais ou resposta clinica final.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Post-F4-A | RAG Clinical Tester | Cobrir source policy, citacao, tenant document permission, inferencia do modelo e pacote para coordenador. | `tests/unit/rag-clinical-policy.test.ts` |
| Post-F4-B | FarmacoVet Tester | Cobrir bloqueio de dose/prescricao, perfis, sinais de seguranca medicamentosa, intoxicacao e safe log. | `tests/unit/pharmacovet-policy.test.ts` |
| Post-F4-C | Clinical Safety Tester | Cobrir os 13 sinais de encaminhamento presencial imediato e caso baixo risco. | `tests/unit/clinical-safety-rules.test.ts` |
| Coordinator | Main thread | Integrar `tsconfig.unit.json`, revisar, validar, documentar e commitar. | `docs/operations/**`, `docs/reviews/**`, verificacoes |

Escopo desta rodada:

- Provar que as regras provider-free funcionam antes de qualquer RAG real,
  base medicamentosa real, LLM, PubMed, vector DB, banco, WhatsApp ou Mercado
  Pago.
- Manter toda resposta clinica final bloqueada para o Coordenador AI e
  Compliance futuros.

## Rodada 20 - Pos-Fase 5 Testes WhatsApp Evolution Middleware

Objetivo: reforcar contratos unitarios de WhatsApp para Evolution Cloud como
middleware controlado e Baileys como laboratorio, sem provider real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Post-F5-A | Evolution Cloud Tester | Cobrir normalizacao de texto, documento/PDF, status e warnings Baileys lab. | `tests/unit/whatsapp-evolution-contracts.test.ts` |
| Post-F5-B | WhatsApp Security/Provider Tester | Cobrir header contratual, safe log, rejeicao em producao e perfis de provider. | `tests/unit/whatsapp-security-provider.test.ts` |
| Coordinator | Main thread | Revisar, validar, documentar e commitar. | `docs/operations/**`, `docs/reviews/**`, verificacoes |

Escopo desta rodada:

- Manter Evolution Cloud como middleware nao aprovado para producao ate ADR e
  aceite formal de risco.
- Manter Baileys como `lab_only`.
- Nao conectar WhatsApp real, Evolution real, Baileys real, credenciais,
  storage, banco, filas, IA/RAG ou Mercado Pago.

## Rodada 21 - Pos-Fase 6 RAG Cientifico e Frases Clinicas

Objetivo: reforcar que o RAG clinico usa literatura cientifica como base
primaria e ampliar testes de reconhecimento deterministico de sinais graves.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Post-F6-A | Clinical Phrase Safety Tester | Cobrir variantes de frases criticas, acentos, caixa e multiplos sinais. | `tests/unit/clinical-safety-phrase-variants.test.ts` |
| Post-F6-B | RAG Evidence Edge Tester | Cobrir evidencia fraca, caso pratico, historico, user document e bucket mismatch. | `tests/unit/rag-clinical-evidence-edge.test.ts` |
| Coordinator | Main thread | Registrar politica de revistas cientificas, revisar, validar, documentar e commitar. | `docs/**`, `specs/**`, verificacoes |

Escopo desta rodada:

- Priorizar revistas cientificas, guidelines, consensos, revisoes e artigos
  indexados como base primaria do RAG.
- Bloquear promocao de caso pratico, documento interno ou historico para
  consenso cientifico.
- Manter tudo provider-free, sem RAG real, PubMed real, LLM, embeddings, vector
  DB, banco, storage, WhatsApp ou Mercado Pago.

## Rodada 22 - Pos-Fase 7 FarmacoVet Safety Hardening

Objetivo: reforcar FarmacoVet como pacote de seguranca medicamentosa
provider-free antes de qualquer base real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Post-F7-A | FarmacoVet High-Risk Context Tester | Cobrir gestacao/lactacao, comorbidade, toxicidade critica, overdose/reacao adversa e especie sensivel. | `tests/unit/pharmacovet-high-risk-contexts.test.ts` |
| Post-F7-B | FarmacoVet Profile And Source Boundary Tester | Cobrir contexto minimo, interaction check, limites por perfil e sourcePlan provider-free. | `tests/unit/pharmacovet-profile-source-boundary.test.ts` |
| Coordinator | Main thread | Atualizar politica/ADR, revisar, validar, documentar e commitar. | `docs/**`, `specs/**`, verificacoes |

Escopo desta rodada:

- Manter FarmacoVet sem base real e sem resposta final.
- Exigir fonte medicamentosa curada, versionada e aprovada antes de runtime.
- Bloquear dose, prescricao, via, intervalo, duracao, protocolo, antidoto,
  emese, descontaminacao e ajuste terapeutico autonomos.

## Rodada 23 - Pos-Fase 8 Files/Upload Provider-Free

Objetivo: fechar o primeiro marco provider-free do files/upload para PDFs,
imagens, audios e documentos clinicos, ainda sem storage real, OCR,
transcricao, analise clinica automatica, embeddings ou RAG de arquivo.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Post-F8-Files-A | Explorer | Mapear lacunas do modulo, specs, LGPD/logs e comandos de validacao. | leitura apenas |
| Post-F8-Files-B | Files Builder | Criar contratos TypeScript provider-free e testes unitarios de intake seguro. | `src/modules/files/**`, `tests/unit/file-upload-policy.test.ts` |
| Post-F8-Files-C | Docs/Security Reviewer | Atualizar retencao, seguranca/compliance, spec, aceite, revisao, relatorio e registros operacionais. | `docs/**`, `specs/**` |
| Coordinator | Main thread | Integrar contratos, alinhar docs, validar e commitar. | verificacoes e commit |

Escopo desta rodada:

- Consentimento e finalidade antes de tratamento sensivel.
- Segregacao por organizacao em todos os metadados e acessos futuros.
- Quarentena como estado padrao para arquivos clinicos.
- Safe logs sem conteudo, caption, URL, payload bruto, OCR, transcricao, prompt
  ou resposta clinica.
- Retencao e exclusao cobrindo derivados futuros.
- Contratos provider-free de aceite para intake seguro, quarentena/rejeicao,
  lifecycle inicial e safe log.
- Testes unitarios para PDF, texto, imagem, audio, mismatch, executavel, tipo
  desconhecido, consentimento ausente, tenant/user ausentes e safe log.
- Sem storage real, dados reais, providers, OCR, transcricao, analise clinica
  automatica ou RAG de arquivo.

## Rodada 24 - Pos-Fase 8 Files Access/Delete Provider-Free

Objetivo: criar o primeiro lifecycle provider-free de acesso, download e
exclusao de files depois do intake provider-free, sem storage real, URL real,
provider real ou manipular arquivos reais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Files-Access Builder | Builder | Criar contratos TypeScript e testes unitarios provider-free de access/download/delete. | `src/modules/files/**`, `tests/unit/file-access-policy.test.ts` |
| Files-Access Docs/Security | Docs/Security Reviewer | Atualizar politica, ADR, spec, acceptance, revisao, relatorio e registros. | `docs/**`, `specs/**` |
| Coordinator | Main thread | Integrar, alinhar docs, validar e commitar. | verificacoes e commit |

Escopo desta rodada:

- Acesso/download/exclusao ainda sao provider-free.
- URLs temporarias sao contrato futuro, sem URL real, sem path de storage e sem
  byte stream.
- Cross-tenant access/download/delete deve ser bloqueado antes de storage, fila,
  cache, RAG ou provider futuro.
- Exclusao futura deve remover arquivo bruto e derivados: previews, OCR,
  transcricoes, chunks, embeddings, caches, snapshots, jobs e referencias de RAG.
- Safe logs continuam minimizados e sem conteudo clinico, arquivo, URL, payload,
  prompt ou resposta.
- Contratos unitarios cobrem mesmo tenant, cross-tenant, ator/organizacao
  ausente, lifecycle bloqueado, URL temporaria futura, plano de exclusao e safe
  log.
- Sem storage real, arquivos reais, dados reais, provider real, URL real ou
  delecao real.

## Rodada 25 - Pos-Fase 8 Admin/Audit Provider-Free Hardening

Objetivo: endurecer contratos, testes e documentos/specs/operacoes do marco
admin/audit provider-free depois da Fase 8, sem providers, dados reais,
endpoints reais, suporte real ou exportacao real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Admin/Audit Builder | Builder | Criar contratos TypeScript provider-free e testes unitarios para dashboard, cross-tenant, suporte interno, autoridade clinica e export futuro. | `src/modules/admin/**`, `tests/unit/admin-audit-policy.test.ts` |
| Admin/Audit Docs Hardening | Docs/Security Reviewer | Documentar contratos provider-free de admin dashboard, audit read, support access, export futuro e logs minimizados. | `docs/architecture/phase-7-admin-audit-security.md`, `docs/architecture/audit-event-policy.md`, `docs/architecture/decisions.md`, `specs/features/phase-7-admin-audit-dashboard.md`, `specs/acceptance/phase-7-acceptance.md`, `docs/operations/post-phase-8-admin-audit-report.md`, `docs/reviews/post-phase-8-admin-audit-review.md`, `docs/operations/execution-log.md`, `docs/operations/task-threads.md`, `docs/operations/test-readiness-scorecard.md` |
| Coordinator | Main thread | Integrar, validar, atualizar relatorios e commitar. | verificacoes e commit |

Escopo desta rodada:

- Tenant scope server-side para dashboard admin e audit read.
- Support access com justificativa, tenant alvo, escopo, expiracao, autorizacao
  quando elevada e auditoria append-only.
- Export futuro redigido por padrao, como manifesto/contrato, sem provider,
  storage, URL temporaria, download URL, arquivo, byte stream ou job real.
- Operational logs e audit metadata por allow-list, reason code e correlation id.
- Separacao explicita entre admin operacional e autoridade clinica.
- Testes unitarios provider-free cobrem dashboard tenant-scoped, bloqueio
  cross-tenant, suporte interno, separacao clinica, export futuro e safe
  metadata.
- Nenhuma edicao em endpoints, UI, scripts de provider, providers ou dados
  reais.

## Rodada 26 - Audit Read Provider-Free Policy Milestone

Objetivo: criar contratos, testes e documentacao do proximo marco provider-free
de audit read para filtros tenant-safe, paginacao, projection redigida, suporte
interno wrong-scope/time-scope e limites de export, sem declarar endpoint real,
audit store real, storage real, suporte real, provider real ou dado real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Audit Read Builder/Tester | Builder | Criar contratos TypeScript provider-free e testes unitarios de filtros, paginacao, projection, suporte e export-like reads. | `src/modules/audit/**`, `tests/unit/audit-read-policy.test.ts` |
| Audit Read Docs/Security | Docs/Security Reviewer | Endurecer docs/specs/acceptance, scorecard, report e review do marco provider-free. | `docs/**`, `specs/**` |
| Coordinator | Main thread | Integrar threads, validar e commitar. | verificacoes e commit |

Escopo desta rodada:

- Tenant scope deve ser derivado server-side antes de filtros, projection ou
  paginacao.
- Filtros so podem reduzir o conjunto tenant-scoped e nao podem substituir
  `organization_id`.
- Paginacao deve ter default seguro, maximo de politica e cursor/offset preso a
  ator, tenant, filtros, sort e correlation context.
- Projection de audit read deve ser allow-list redigida, com falha fechada para
  familia de evento, metadata key ou redaction profile desconhecidos.
- Suporte interno com grant wrong-tenant, wrong-scope, expirado, fechado ou sem
  autorizacao exigida deve negar antes de planejar linhas.
- Suporte interno sem expiracao valida deve negar antes de projection.
- Audit read sem limite, janela total ou page walking excessivo deve ser tratado
  como tentativa de export e ficar no contrato futuro de manifesto redigido.
- Nenhuma edicao em endpoints, providers, audit store, suporte real, storage,
  export real ou dados reais.

## Rodada 27 - Safe Metadata Central Helper

Objetivo: documentar o helper central provider-free de redaction e allow-list
para metadados sensiveis antes de qualquer log, auditoria, admin, WhatsApp,
files, billing, RAG, qualidade, suporte, observabilidade ou export futuro.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Safe Metadata Security/Docs | Security/Docs | Criar arquitetura, ADR, aceite, scorecard, registro operacional e review de seguranca do helper central. | `docs/architecture/safe-metadata-redaction.md`, `docs/architecture/decisions.md`, `specs/acceptance/phase-7-acceptance.md`, `docs/operations/**`, `docs/reviews/post-phase-8-safe-metadata-review.md` |
| Safe Metadata Builder/Tester | Builder/Tester | Implementar helper provider-free, integrar auditoria e criar testes unitarios do primeiro slice. | `src/modules/core/safe-metadata.ts`, `src/modules/audit/audit-policy.ts`, `tests/unit/safe-metadata.test.ts`, `tests/unit/audit-policy.test.ts` |
| Coordinator | Main thread | Consolidar threads, rodar validacoes completas, atualizar relatorio e commitar. | verificacoes e commit |

Escopo desta rodada:

- Definir perfis de redaction/allow-list por contexto: logs, auditoria, admin
  projection, audit read, suporte, export futuro, WhatsApp, files, billing, RAG,
  AI/agents e quality.
- Proibir dados clinicos brutos, prompts, model output, tool traces, chunks RAG,
  embeddings, midias, PDFs, OCR/transcricao, filenames livres, URLs, paths,
  buckets, object keys, provider payloads, headers, signatures, tokens, cookies,
  secrets, dados de pagamento e detalhes cross-tenant.
- Manter o helper provider-free, deterministico e sem chamadas a rede, banco,
  storage, fila, provider, LLM, embeddings, vector DB, WhatsApp ou Mercado Pago.
- Exigir fail-closed para perfil desconhecido, key desconhecida, tenant-scoped
  event sem `organization_id`, correlation id ausente e tentativa de marcar dado
  bruto como seguro.
- Registrar criterio de pronto, riscos, proximos testes e resultado de
  validacao final pela thread principal.
- Manter o primeiro slice em helper central + auditoria; demais perfis seguem
  como adoção futura antes de providers reais.

## Rodada 28 - Safe Metadata Billing/Quality Adoption

Objetivo: migrar os helpers locais de metadados seguros de billing e quality
para o helper central provider-free, preservando contratos publicos e sem ligar
Mercado Pago real, observability sink, banco, fila, storage, LLM, embeddings,
vector DB ou dados reais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Billing/Quality Builder | Main thread | Migrar `billing-policy` e `quality-gate` para perfis centrais e manter funcoes publicas existentes. | `src/modules/billing/billing-policy.ts`, `src/modules/quality/quality-gate.ts` |
| Tester | Main thread | Reforcar testes unitarios de billing/quality para valores perigosos em chaves permitidas. | `tests/unit/trial-billing-policy.test.ts`, `tests/unit/quality-gate.test.ts` |
| Docs/Coordinator | Main thread | Atualizar ADR, safe metadata architecture, scorecard, execution log e relatorio do marco. | `docs/**` |

Escopo desta rodada:

- `billing_event_safe` cobre status, provider, provider event id, idempotencia,
  trial counters, outcome e flags de contrato.
- `quality_gate_safe` cobre release id, gate id, status, severity, blockers,
  dependencia externa, provider-free state e approval state.
- URLs, bearer tokens e valores com formato de assinatura continuam redigidos
  mesmo quando entram em chave permitida.
- Nenhuma chamada real a provider, banco, storage, fila, rede, observabilidade,
  Mercado Pago, WhatsApp, LLM, embeddings ou vector DB.

## Rodada 29 - Safe Metadata Files/WhatsApp Adoption

Objetivo: migrar os safe logs provider-free de files e WhatsApp para perfis
centrais de metadata segura, preservando os contratos publicos e sem ligar
storage real, WhatsApp real, webhook real, provider SDK, banco, fila,
observabilidade, LLM, embeddings, vector DB, dado real ou segredo.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Files Explorer | Explorer | Mapear safe logs de upload, access, download e delete sem editar arquivos. | leitura em `src/modules/files/**`, `tests/unit/file-*.test.ts` |
| WhatsApp Explorer | Explorer | Mapear safe logs de normalizacao e webhook security sem editar arquivos. | leitura em `src/modules/whatsapp/**`, `tests/unit/whatsapp*.test.ts` |
| Builder/Tester | Main thread | Adicionar `metadataRedacted` aos safe logs existentes e testes de redaction central. | `src/modules/files/**`, `src/modules/whatsapp/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, acceptance, scorecard, execution log e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `files_intake_safe` cobre flags de tenant/ator/upload, origem, midia, MIME,
  tamanho, sensibilidade, lifecycle, security scan, reason count e futuro
  storage contract.
- `files_access_safe` cobre action, outcome, lifecycle, sensibilidade,
  same/cross tenant flags, reason count, flags de objeto/URL/token/conteudo e
  futuro temporary URL contract.
- `whatsapp_ingestion_safe` cobre provider, event type, presenca de ids,
  presenca de tenant, timestamp recebido, flags/counts de conteudo, midia,
  status, gate states e warning count.
- Webhook security usa o mesmo perfil para provider, metodo, accepted, contagem
  de headers/query keys e tamanho do body, sem valores de header/query.
- Texto clinico, caption, phone, contact name, payload bruto, provider headers,
  signature values, verify token, URL, filename, object key, base64 e bytes
  continuam proibidos.
- Provider ids e file ids ainda nao viram hash persistivel; esta rodada usa
  presenca/contadores ate haver politica de hash/salt por tenant.

## Rodada 30 - Safe Metadata RAG/AI Adoption

Objetivo: migrar RAG clinico e AI Coordinator para perfis centrais de metadata
segura, preservando contratos publicos e mantendo fontes cientificas, chunks,
prompts, texto clinico e documentos privados fora de logs persistiveis.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| RAG/PharmacoVet Explorer | Explorer | Mapear source policy, RAG safe log, FarmacoVet e testes sem editar arquivos. | leitura em `src/modules/agents/rag-clinical/**`, `src/modules/agents/pharmacovet/**`, `tests/unit/rag-*`, `tests/unit/pharmacovet-*` |
| AI Coordinator Explorer | Explorer | Mapear Coordenador AI, triagem, diagnostico e compliance sem editar arquivos. | leitura em `src/modules/ai-coordinator/**`, `src/modules/agents/{triage,diagnosis,compliance}/**`, `tests/unit/ai-*`, `tests/unit/triage-*` |
| Builder/Tester | Main thread | Adicionar `metadataRedacted` ao RAG clinico e AI Coordinator e reforcar testes de redaction central. | `src/modules/agents/rag-clinical/**`, `src/modules/ai-coordinator/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, acceptance, scorecard, execution log e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `rag_source_safe` cobre status do pacote, status de retrieval, contagens de
  fontes/evidencias/citacoes, outcome da source policy e contagens por bucket.
- `ai_agent_safe` cobre decision metadata do Coordenador AI: canal, tipo,
  contagens, intencao, risco, rota, agentes planejados, disclaimers, familias de
  fonte e estado da decisao.
- Query text, termos de busca, sanitized excerpt, chunk, finding, source URL,
  document id, prompt injection text, raw clinical text, final draft, model
  output, tool trace e texto de dose/protocolo continuam proibidos.
- FarmacoVet, triagem, diagnostico, compliance, admin projection,
  support/export e audit read persistido ficam como proximos slices de adocao.
- Nenhum PubMed, revista real, LLM, embeddings, vector DB, banco, storage, fila,
  WhatsApp, Mercado Pago, observability sink, provider SDK, dado real ou segredo
  e conectado.

## Rodada 31 - Safe Metadata Specialist Agents Adoption

Objetivo: aplicar `ai_agent_safe` aos safe logs de FarmacoVet, triagem,
diagnostico e compliance, preservando contratos legados e preparando
persistencia/auditoria futura para usar somente metadados minimizados.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| FarmacoVet Explorer | Explorer | Mapear safe log, testes e docs de FarmacoVet sem editar arquivos. | leitura em `src/modules/agents/pharmacovet/**`, `tests/unit/pharmacovet-*` |
| Basic Agents Explorer | Explorer | Mapear triagem, diagnostico e compliance sem editar arquivos. | leitura em `src/modules/agents/{triage,diagnosis,compliance}/**`, `tests/unit/triage-compliance-agents.test.ts` |
| Builder/Tester | Main thread | Criar helper `ai_agent_safe`, adicionar `metadataRedacted` nos agentes e reforcar testes. | `src/modules/core/**`, `src/modules/agents/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, acceptance, scorecard, execution log e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `ai_agent_safe` cobre agent, outcome/mode/classification, contagens, codigos
  primarios, flags provider-free e disponibilidade de texto final.
- FarmacoVet expõe somente outcome, response mode, risco, safety flags, contexto,
  source status e flags provider-free em `metadataRedacted`.
- Triagem expõe classification, risk level, risk/counts, question count,
  immediate-referral flag e provider-free flags.
- Diagnostico expõe outcome, missing-context count, hypothesis count, placeholder
  code e provider-free flags.
- Compliance expõe outcome, effective mode, violation count, requested
  capability count, risk count, inspected field count e provider-free flags.
- Texto clinico bruto, sintomas, achados, comorbidades, medicamentos, dose,
  protocolo, prescricao, field names completos, final draft, prompt, model
  output e tool trace continuam proibidos.
- Nenhum LLM, RAG real, base medicamentosa real, banco, storage, fila, WhatsApp,
  Mercado Pago, observability sink, provider SDK, dado real ou segredo e
  conectado.

## Rodada 32 - Safe Metadata Admin/Support/Audit-Read Adoption

Objetivo: aplicar metadata segura central a admin projection, suporte interno,
export futuro e audit read persistido, mantendo tudo provider-free e sem criar
endpoint, audit store, suporte real, export real, storage, URL ou provider.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Admin/Audit Explorer | Explorer | Mapear contratos admin, audit read, suporte e export sem editar arquivos. | leitura em `src/modules/admin/**`, `src/modules/audit/**`, `tests/unit/admin-audit-policy.test.ts`, `tests/unit/audit-read-policy.test.ts` |
| Docs Explorer | Explorer | Mapear lacunas documentais de safe metadata, Phase 7 e acceptance sem editar arquivos. | leitura em `docs/**`, `specs/**` |
| Builder/Tester | Main thread | Criar `governance_surface_safe`, adicionar `metadataRedacted`, read-time projection e testes negativos. | `src/modules/core/**`, `src/modules/admin/**`, `src/modules/audit/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, acceptance, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `governance_surface_safe` cobre surface, action, permissao, outcome, reason
  code, tenant-safe ids, contagens, support grant status/scope count e flags
  provider-free.
- Dashboard/admin projection, support access, cross-tenant blocks e future
  export manifest recebem `metadataRedacted`.
- Audit read decision/projection recebe `metadataRedacted` com contagens de
  filtros, projection, page limit e page walking.
- `projectAuditReadRecord` reaplica redaction em metadata persistida antes de
  devolver linhas.
- Ticket de suporte livre nao e persistido em metadata; somente
  `supportTicketIdPresent` e permitido ate existir hash/salt tenant-scoped.
- Texto clinico, prompt, payload, pagamento, segredo, URL, signed URL, storage
  object, provider runtime, file path, export rows e dado real continuam
  proibidos.
- Nenhum banco, audit store, endpoint, suporte real, export real, storage,
  fila, observability sink, WhatsApp, Mercado Pago, LLM, embeddings, vector DB,
  dado real ou segredo e conectado.

## Rodada 33 - Tenant-Scoped Hash and Audit Cursor Contracts

Objetivo: reduzir risco de identificadores duraveis crus em logs/auditoria e
vincular cursores de audit read ao contexto exato de leitura antes de qualquer
endpoint, banco ou audit store real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Cursor/Audit Explorer | Explorer | Mapear riscos de cursor em audit read sem editar arquivos. | leitura em `src/modules/audit/**`, `tests/unit/audit-read-policy.test.ts`, `docs/architecture/audit-event-policy.md` |
| Hash Policy Explorer | Explorer | Mapear ids tecnicos que precisam de hash tenant-scoped sem editar arquivos. | leitura em `src/modules/**`, `tests/unit/**`, `docs/architecture/safe-metadata-redaction.md` |
| Builder/Tester | Main thread | Criar helper `tenant-scoped-hash`, vincular cursor ao contexto e reforcar testes. | `src/modules/core/**`, `src/modules/audit/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, acceptance, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Criar hash provider-free HMAC-SHA256 escopado por tenant, kind e salt version.
- Falhar fechado para referencia sem tenant, kind, salt, valor ou com sinais de
  URL, token, payload, texto clinico, conteudo de arquivo ou valor livre.
- Criar fingerprint interno para contratos estruturados determinicos.
- Criar cursor `audit_read_cursor_v1` vinculado a tenant, ator, correlation id,
  filtros, projection e order.
- Expor somente `qvhash_v1_audit_cursor_*` apos cursor valido.
- Adicionar metadata segura de cursor sem cursor bruto.
- Nenhum banco, endpoint, audit store, suporte real, export real, storage,
  observability sink, WhatsApp, Mercado Pago, LLM, embeddings, vector DB, dado
  real ou segredo e conectado.

## Rodada 34 - Tenant-Scoped Hash Adoption in WhatsApp and Files

Objetivo: aplicar a politica de hash tenant-scoped nas primeiras bordas de
entrada clinica/midia para reduzir persistencia acidental de ids tecnicos crus.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| WhatsApp/Files Explorer | Explorer | Mapear provider ids, idempotency key, upload id e object key crus sem editar arquivos. | leitura em `src/modules/whatsapp/**`, `src/modules/files/**`, `tests/unit/whatsapp-*`, `tests/unit/file-*` |
| Admin/RAG/Billing Explorer | Explorer | Mapear proximas superficies de ids crus sem editar arquivos. | leitura em `src/modules/admin/**`, `src/modules/agents/rag-clinical/**`, `src/modules/billing/**`, `tests/unit/**` |
| Builder/Tester | Main thread | Aplicar hashes em WhatsApp safe log e files storage/access contracts. | `src/modules/whatsapp/**`, `src/modules/files/**`, `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, scorecard, execution log, review e relatorio. | `docs/**` |

Escopo desta rodada:

- `WhatsAppAuditSafeLogSummary` deixa de expor idempotency/provider event/provider
  message ids crus.
- Safe log de WhatsApp expõe apenas `qvhash_v1_idempotency_*`,
  `qvhash_v1_provider_event_*` e `qvhash_v1_provider_message_*` quando ha tenant.
- Evento normalizado ainda mantem ids crus como contrato interno de ingestao,
  sem prometer persistencia segura.
- `FileUploadFutureStorageReference` deixa de expor upload id e object key crus.
- Storage/file access surfaces expõem somente hashes tenant-scoped e flags
  provider-free.
- RAG, billing e support ticket hashes ficam para a proxima rodada.
- Nenhum storage, WhatsApp real, banco, endpoint, fila, audit store, Mercado
  Pago, LLM, embeddings, vector DB, dado real ou segredo e conectado.

## Rodada 35 - Tenant-Scoped Hash Adoption in RAG Safe Logs

Objetivo: aplicar a politica de hash tenant-scoped ao safe log do RAG clinico
antes de conectar revistas cientificas, PubMed, embeddings, vector DB ou banco.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| RAG Explorer | Explorer | Mapear request/source/document/evidence ids crus em RAG sem editar arquivos. | leitura em `src/modules/agents/rag-clinical/**`, `tests/unit/rag-*` |
| Billing Explorer | Explorer | Mapear a proxima superficie de provider/idempotency ids crus sem editar arquivos. | leitura em `src/modules/billing/**`, `tests/unit/trial-billing-policy.test.ts`, `tests/static/**` |
| Builder/Tester | Main thread | Trocar safe log RAG para hashes tenant-scoped e reforcar testes de ausencia de ids crus. | `src/modules/agents/rag-clinical/**`, `src/modules/core/**`, `tests/unit/rag-clinical-policy.test.ts` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, scorecard, execution log, review e relatorio. | `docs/**` |

Escopo desta rodada:

- `RagClinicalSafeLog` expoe `requestIdHash`, `sourceIdHashes`,
  `documentIdHashes` e `evidenceIdHashes`.
- `metadataRedacted` expoe apenas hash/contagens de referencias RAG, sem IDs
  crus.
- Contratos internos de `retrieval`, `sourcePolicy`, `evidence` e `citations`
  ainda podem usar IDs crus para validacao de fonte e sintese pelo Coordenador
  AI, mas nao sao superficies persistiveis seguras.
- O proximo marco recomendado e aplicar hash tenant-scoped em billing
  (`providerEventId`, `idempotencyKey` e derivados) antes de Mercado Pago real.
- Nenhum PubMed, revista real, LLM, embeddings, vector DB, banco, endpoint,
  audit store, observability sink, Mercado Pago, dado real ou segredo e
  conectado.

## Rodada 36 - Tenant-Scoped Hash Adoption in Billing Safe Metadata

Objetivo: aplicar a politica de hash tenant-scoped nas superficies seguras de
billing antes de Mercado Pago real, preservando IDs crus apenas nos contratos
internos de idempotencia/reconciliacao.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Billing Explorer | Explorer | Mapear providerEventId/idempotencyKey e metadata segura em billing sem editar arquivos. | leitura em `src/modules/billing/**`, `prisma/schema.prisma`, `tests/unit/trial-billing-policy.test.ts` |
| Test/Docs Explorer | Explorer | Mapear testes, cenarios estaticos e docs que citam provider ids crus em superficies seguras. | leitura em `tests/**`, `scripts/**`, `docs/**`, `specs/**` |
| Builder/Tester | Main thread | Trocar metadata segura de billing para hashes tenant-scoped e reforcar testes. | `src/modules/billing/**`, `tests/unit/trial-billing-policy.test.ts`, `tests/static/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, scorecard, execution log, review e relatorio. | `docs/**` |

Escopo desta rodada:

- `billing_event_safe` passa a permitir `provider_event_id_hash`,
  `idempotency_key_hash`, `last_provider_event_id_hash` e
  `converted_by_provider_event_id_hash`.
- `provider_event_id`, `last_provider_event_id` e
  `converted_by_provider_event_id` deixam de ser chaves de metadata segura.
- `BillingProviderEvent`, `BillingWebhookEnvelope` e idempotency continuam com
  ids crus como contrato interno nao persistivel de log.
- O contrato provider-free de Mercado Pago gera hashes quando existe
  `organizationId`.
- Nenhum checkout, webhook real, Mercado Pago SDK/API, banco, fila, rede, dado
  real ou segredo e conectado.

## Rodada 37 - Tenant-Scoped Hash Adoption in Support References

Objetivo: aplicar a politica de hash tenant-scoped a tickets de suporte nas
superficies seguras de admin, suporte e audit read, sem conectar ferramenta de
suporte real, endpoint, audit store ou banco.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Support/Admin Explorer | Explorer | Mapear `ticketId`, grants de suporte e metadata segura sem editar arquivos. | leitura em `src/modules/admin/**`, `src/modules/audit/**`, `tests/unit/admin-audit-policy.test.ts`, `tests/unit/audit-read-policy.test.ts` |
| RAG Projection Explorer | Explorer | Mapear IDs internos de RAG que ainda precisam de projecao segura dedicada, sem editar arquivos. | leitura em `src/modules/agents/rag-clinical/**`, `tests/unit/rag-*` |
| Builder/Tester | Main thread | Aplicar hash em `supportTicketIdHash`, preservar presence-only quando ticket parece texto inseguro e reforcar testes. | `src/modules/admin/**`, `src/modules/audit/**`, `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, safe metadata, scorecard, execution log, review e relatorio. | `docs/**` |

Escopo desta rodada:

- `supportTicketId` permanece contrato interno/transiente da justificativa de
  suporte.
- `auditSafeMetadata` e `metadataRedacted` expoem somente
  `supportTicketIdPresent` e `supportTicketIdHash` quando existe tenant
  confiavel e ticket tecnico.
- Ticket com aparencia de texto clinico, URL, token, payload ou valor livre nao
  recebe hash duravel e nao vaza em metadata.
- Audit read preserva `supportTicketIdHash` persistido e remove
  `supportTicketId` cru ao reprojetar metadata.
- RAG source policy/citations internas ficam fora do slice e exigem projecao
  segura propria antes de admin/support/export.
- Nenhuma ferramenta de suporte, banco, audit store, endpoint, storage,
  observability sink, WhatsApp, Mercado Pago, LLM, embeddings, vector DB, dado
  real ou segredo e conectado.

## Rodada 38 - RAG Safe Projection For Source Policy And Citations

Objetivo: criar uma projecao segura para `RagClinicalCoordinatorPackage` antes
de qualquer admin, suporte, exportacao, auditoria duravel ou observabilidade
consumir `sourcePolicy`, `citations`, `retrieval` ou `evidence` internos.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| RAG Safe Projection Explorer | Explorer | Mapear IDs, referencias, excerpts, findings e citations internas sem editar arquivos. | leitura em `src/modules/agents/rag-clinical/**`, `tests/unit/rag-*` |
| Docs/Test Explorer | Explorer | Mapear docs, scorecard, reports, reviews e acceptance afetados, sem editar arquivos. | leitura em `docs/**`, `specs/**`, `tests/**` |
| Builder/Tester | Main thread | Criar tipos e funcao de projecao segura, reforcar testes de ausencia de vazamento e escopo por tenant. | `src/modules/agents/rag-clinical/**`, `tests/unit/rag-clinical-policy.test.ts` |
| Docs/Coordinator | Main thread | Atualizar ADR, safe metadata, scorecard, execution log, review e relatorio. | `docs/**` |

Escopo desta rodada:

- `RagClinicalCoordinatorPackage` continua interno e rico para validacao pelo
  Coordenador AI e Compliance.
- `projectRagClinicalCoordinatorPackageForSafeSurface` cria saida para
  `admin`, `support`, `audit`, `export` e `coordinator_boundary`.
- A projecao expoe apenas status, contagens, policy outcome, hashes
  tenant-scoped, codigos de block/warning, severidade, source type, bucket,
  evidence strength e flags booleanas.
- A projecao nao expoe `sourceId`, `documentId`, `evidenceId`, `citationId`,
  `SourceReference`, label, titulo, URL, citation string, matched query terms,
  pergunta, excerpt, finding, prompt, chunk, texto clinico ou documento do
  usuario.
- Sem `organizationId` confiavel, a projecao omite hashes e nao cai para IDs
  crus.
- Nenhum PubMed, revista real, LLM, embeddings, vector DB, banco, endpoint,
  audit store, storage, observability sink, dado real ou segredo e conectado.

## Rodada 39 - Tenant Hash Salt Readiness

Objetivo: transformar o risco de salt placeholder hardcoded em um gate
provider-free testavel antes de qualquer endpoint, repository, provider,
auditoria, suporte, observabilidade ou RAG real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Salt Map Explorer | Explorer | Mapear salts, saltVersion e placeholders em runtime/testes sem editar arquivos. | leitura em `src/modules/**`, `tests/unit/**`, `prisma/schema.prisma` |
| Docs/Security Explorer | Explorer | Mapear ADRs, scorecard, acceptance e reports que ja citavam salt production-ready. | leitura em `docs/**`, `specs/**` |
| Builder/Tester | Main thread | Criar contrato `tenant-scoped-hash-readiness` e testes provider-free. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, acceptance, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Permitir salts placeholder somente fora de producao e sempre com
  `productionReady=false`.
- Negar producao quando salt for provider-free, placeholder, contract/test,
  ausente, curto, sem manager confiavel, sem rotacao ou com rotacao vencida.
- Garantir que decisoes de readiness nunca serializem salt material bruto.
- Manter o marco sem secret manager real, `.env`, banco, endpoint, storage,
  fila, provider, LLM, embeddings, vector DB, dado real ou segredo.

## Rodada 40 - Safe Repository And Endpoint Surface Contracts

Objetivo: criar um gate provider-free para garantir que futuros repositories,
endpoints, queues, suporte, exportacao e observabilidade consumam apenas
superficies seguras, nao pacotes internos ricos ou payloads crus.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Repository/Endpoint Explorer | Explorer | Mapear superficies seguras existentes e pontos de encaixe sem editar arquivos. | leitura em `src/modules/**`, `tests/unit/**` |
| Docs/Acceptance Explorer | Explorer | Mapear ADR, specs, scorecard, reports e riscos documentais. | leitura em `docs/**`, `specs/**` |
| Builder/Tester | Main thread | Criar `safe-surface-contract` e testes provider-free. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, arquitetura, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Exigir `organizationId` e `correlationId` antes de aceitar payload para
  repository/endpoint.
- Diferenciar `safeForRepository` e `safeForEndpoint`.
- Deny-list runtime para payload cru, prompt, provider payload, URL, segredo,
  pagamento, IDs crus de RAG, cross-tenant e flags provider/DB/storage/queue/
  export.
- Nao criar endpoint real, repository real, Prisma Client, banco, storage, fila,
  provider, observabilidade, dado real ou segredo.

## Rodada 41 - Safe Surface Fake Adapters

Objetivo: criar adapters fake e provider-free para future repository/endpoint,
consumindo somente decisoes aprovadas pelo safe surface gate e sem executar
rota, repository, provider, banco, storage, fila ou retorno real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Technical Reviewer | Explorer | Revisar contratos e risco de regressao sem editar arquivos. | leitura em `src/modules/core/safe-surface-adapters.ts`, `src/modules/core/safe-surface-contract.ts`, `tests/unit/safe-surface-adapters.test.ts` |
| Clinical/Security Reviewer | Explorer | Revisar LGPD, payload sensivel, logs seguros e limites provider-free sem editar arquivos. | leitura em `src/modules/core/**`, `tests/unit/safe-surface-adapters.test.ts` |
| Builder/Tester | Main thread | Criar `safe-surface-adapters` e testes de adapter, consumer, operacao e ausencia de payload. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `fake_repository` aceita somente decisoes com `safeForRepository=true`.
- `fake_endpoint` aceita somente decisoes com `safeForEndpoint=true`.
- Operacoes de repository e endpoint sao segregadas e operacao incompativel
  falha fechada com `deny_wrong_operation`.
- O adapter nunca aceita, retorna, persiste ou executa payload.
- A saida contem apenas plano, flags provider-free, motivos, acoes exigidas e
  `metadataRedacted`.
- Nenhum endpoint real, repository real, Prisma Client, banco, storage, fila,
  provider, observabilidade, suporte, exportacao, dado real ou segredo e
  conectado.

## Rodada 42 - Safe Surface DTO Schemas

Objetivo: criar schemas DTO provider-free por safe surface antes de qualquer
repository/endpoint real, reduzindo dependencia de inspeccao generica por
marcadores e impedindo troca acidental entre superficies.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| DTO Explorer | Explorer | Mapear superficies seguras, payloads positivos existentes e menor primeiro slice. | leitura em `src/modules/core/**`, `src/modules/admin/**`, `src/modules/audit/**`, `src/modules/agents/rag-clinical/**`, `tests/unit/**` |
| Clinical/Security Reviewer | Explorer | Definir criterios LGPD/clinicos para DTOs e testes negativos. | leitura em `src/modules/**`, `tests/unit/**`, `docs/**` |
| Builder/Tester | Main thread | Criar `safe-surface-dtos` e testes provider-free. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Criar schema para `admin_dashboard_snapshot`, `audit_read_query`,
  `future_export_manifest` e `rag_safe_surface_projection`.
- Exigir `organizationId` e `correlationId` antes de aceitar DTO.
- Bloquear superficies sem schema com `deny_unsupported_surface`.
- Bloquear chaves top-level fora da allow-list da superficie.
- Bloquear chaves aninhadas e valores com sinais de conteudo clinico bruto,
  provider payload, prompt, URL, segredo, pagamento ou source/reference cru.
- Bloquear flags runtime verdadeiras em qualquer profundidade.
- Nao criar endpoint real, repository real, Prisma Client, banco, storage, fila,
  provider, observabilidade, suporte, exportacao, dado real ou segredo.

## Rodada 43 - Safe Surface DTO Schemas Slice 2

Objetivo: liberar o segundo conjunto de DTOs provider-free para superficies com
alto risco operacional - billing, files, WhatsApp e admin support - antes de
qualquer porta in-memory, repository, endpoint, provider ou observabilidade
real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| DTO Explorer | Explorer | Mapear campos seguros, required keys e testes obrigatorios para billing/files/WhatsApp/support. | leitura em `src/modules/**`, `tests/unit/**`, `specs/**` |
| LGPD/Clinical Reviewer | Explorer | Revisar riscos de tenant leak, pagamento, arquivo clinico, WhatsApp e suporte. | leitura em `src/modules/**`, `docs/**`, `tests/unit/**` |
| Builder/Tester | Main thread | Estender `safe-surface-dtos` e testes negativos/positivos. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Criar schemas para `billing_safe_metadata`, `files_safe_metadata`,
  `whatsapp_safe_metadata` e `admin_support_access`.
- Aceitar somente counts, booleans, enum codes, status/outcome, presence flags
  e hashes tenant-scoped.
- Manter obrigatorios `organizationId`, `correlationId`, flags provider-free e
  `metadataRedacted`.
- Bloquear dados crus de pagamento, provider payload, arquivos, URLs,
  WhatsApp, suporte, prompts, tickets crus, texto clinico e IDs crus.
- Testar allow positivo, tenant/correlation ausente, nested forbidden key,
  unsafe value, runtime flag true e ausencia de eco de valores inseguros.
- Nao criar Mercado Pago real, WhatsApp real, storage real, suporte real,
  banco, rota, fila, observabilidade, LLM, embeddings, vector DB, dado real ou
  segredo.

## Rodada 44 - Safe Surface Composed Gate

Objetivo: criar o gate composto provider-free que exige DTO aprovado, safe
surface contract aprovado e fake adapter plan aprovado antes de qualquer porta
in-memory, repository ou endpoint futuro.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Composite Gate Explorer | Explorer | Mapear invariantes entre DTO, contract e adapter sem editar arquivos. | leitura em `src/modules/core/**`, `tests/unit/**` |
| Technical/Security Reviewer | Explorer | Revisar adulteracao de decisoes, mismatch, tenant leak e payload echo. | leitura em `src/modules/core/**`, `docs/**`, `tests/unit/**` |
| Builder/Tester | Main thread | Criar `safe-surface-composed-gate` e testes provider-free. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Exigir `dtoDecision.allowed`, `surfaceDecision.allowed` e
  `adapterPlan.allowed`.
- Comparar `surface`, `consumer`, `organizationId`, `correlationId`, adapter e
  operation.
- Negar decisoes adulteradas mesmo quando `allowed=true`.
- Garantir que a saida do composto nunca aceita, retorna, persiste, escreve,
  executa rota ou cria response body.
- Testar missing decisions, denials de cada etapa, mismatch de surface,
  consumer, tenant, correlation, adapter e ausencia de eco de valores
  inseguros.
- Nao criar porta in-memory real, repository real, endpoint real, banco,
  storage, fila, provider, suporte, exportacao, observabilidade, LLM,
  embeddings, vector DB, dado real ou segredo.

## Rodada 45 - Safe Surface In-Memory Port

Objetivo: criar um plano de porta in-memory provider-free que consome somente
decisoes `allow_composed_gate`, sem transformar o contrato em runtime real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Port Boundary Explorer | Explorer | Mapear invariantes para repository/endpoint port sem editar arquivos. | leitura em `src/modules/core/**`, `tests/unit/**` |
| LGPD/Technical Reviewer | Explorer | Revisar riscos de cache em memoria, tenant leak, decisao forjada e provider drift. | leitura em `src/modules/core/**`, `docs/**`, `tests/unit/**` |
| Builder/Tester | Main thread | Criar `safe-surface-in-memory-port` e testes provider-free. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Exigir gate composto aprovado antes de qualquer plano de porta.
- Separar `in_memory_repository_port` de `in_memory_endpoint_port`.
- Negar consumer, adapter, surface e operation errados.
- Negar decisoes compostas ausentes, negadas ou forjadas.
- Garantir que a porta nao cria armazenamento em memoria, nao aceita payload,
  nao retorna payload, nao persiste, nao escreve, nao executa rota e nao cria
  response body.
- Ajustar o safe surface contract para aceitar `storageProviderConfigured=false`
  e `urlReturned=false` em manifestos futuros, bloqueando essas flags quando
  verdadeiras.
- Nao criar repository real, endpoint real, Prisma Client, banco, storage,
  fila, provider, suporte, exportacao, observabilidade, LLM, embeddings,
  vector DB, dado real ou segredo.

## Rodada 46 - Safe Surface Local Fake Adapter Plan

Objetivo: criar um plano de fake local tipado e provider-free que consome
somente `allow_in_memory_port_plan`, sem criar runtime local real nem storage
em memoria.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Local Fake Explorer | Explorer | Mapear invariantes depois da porta in-memory sem editar arquivos. | leitura em `src/modules/core/**`, `tests/unit/**` |
| LGPD/Clinical Reviewer | Explorer | Revisar pseudo-persistencia, tenant/correlation, clinical bypass e eco de dados. | leitura em `src/modules/core/**`, `docs/**`, `tests/unit/**` |
| Builder/Tester | Main thread | Criar `safe-surface-local-fake-adapter` e testes provider-free. | `src/modules/core/**`, `tests/unit/**` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, review e relatorio. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Aceitar somente `SafeSurfaceInMemoryPortPlan`.
- Exigir `outcome=allow_in_memory_port_plan`.
- Separar `local_fake_repository` de `local_fake_endpoint`.
- Revalidar port, surface, operation, tenant, correlation e flags runtime.
- Cobrir todas as familias de operation provider-free.
- Negar planos ausentes, negados, versao antiga, outcome errado, missing
  surface/operation, missing tenant/correlation, wrong port, wrong surface,
  wrong operation e flags runtime verdadeiras.
- Nao ecoar valores inseguros vindos de planos negados ou forjados.
- Nao criar fake runtime real, storage em memoria, repository real, endpoint
  real, rota, banco, storage, fila, provider, suporte, exportacao,
  observabilidade, LLM, embeddings, vector DB, dado real ou segredo.

## Rodada 47 - Safe Surface Static Boundary Check

Objetivo: transformar a cadeia safe surface provider-free em uma fronteira
estatica permanente antes de qualquer repository, endpoint, rota, storage,
fila, provider, observabilidade, auth, IA ou dado real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Boundary Checker Builder | Main thread | Criar check estatico com allow-list de imports, deny-list de providers/runtime markers e flags que devem permanecer falsas. | `scripts/check-safe-surface-boundary.mjs`, `tests/static/safe-surface-boundary-expected.json` |
| Static Suite Integrator | Main thread | Ligar check ao `package.json`, suite estatica agregada e manifest. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Registrar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- Validar imports permitidos por arquivo da cadeia safe surface.
- Bloquear importacoes ou marcadores de Prisma, Next routes, storage, filas,
  providers, auth, rede, IA, vector DB e runtime externo.
- Exigir markers de boundary e funcoes principais em cada camada.
- Garantir que flags como payload aceito/retornado/persistido, repository
  write, route handler, response body, provider, DB, storage, queue e real data
  nao aparecam como `true`.
- Manter o marco sem endpoint real, repository real, runtime fake real, banco,
  storage, fila, provider, observabilidade, LLM, embeddings, vector DB, dado
  real ou segredo.

## Rodada 48 - Safe Surface Local Fake Runtime Dry Run

Objetivo: criar a primeira execucao local fake controlada depois da cadeia de
planos safe-surface, ainda sem repository real, endpoint real, storage em
memoria, rota, provider, banco, fila, IA ou dados reais.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Runtime Builder | Main thread | Criar runtime dry-run provider-free que consome somente plano local fake aprovado. | `src/modules/core/safe-surface-local-fake-runtime.ts` |
| Runtime Tester | Main thread | Cobrir happy paths, mismatches, planos negados, planos forjados e ausencia de eco de dados inseguros. | `tests/unit/safe-surface-local-fake-runtime.test.ts` |
| Static Boundary Integrator | Main thread | Incluir o runtime no guardrail estatico safe-surface. | `tests/static/safe-surface-boundary-expected.json`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `local_fake_repository_runtime` consome somente `local_fake_repository`.
- `local_fake_endpoint_runtime` consome somente `local_fake_endpoint`.
- O dry-run exige `allow_local_fake_adapter_plan`.
- O runtime revalida versao, outcome, surface, operation, tenant, correlation e
  flags provider-free/non-executing.
- O recibo de dry-run usa apenas enums de runtime, surface e operation, sem
  payload, tenant, correlation, dado clinico, provider payload, URL ou segredo.
- Nenhum payload e aceito, retornado, persistido ou logado.
- Nenhum storage em memoria, repository write, route handler, response body,
  DB, provider, storage, fila, rede, LLM, embeddings, vector DB, dado real ou
  segredo e criado.

## Rodada 49 - Safe Surface Repository/Endpoint Interface Contract

Objetivo: criar uma interface provider-free para futuras camadas de repository
e endpoint que consome somente dry-runs locais aprovados, sem persistir,
responder HTTP, criar storage em memoria, chamar provider ou aceitar payload.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Interface Builder | Main thread | Criar contrato provider-free de repository/endpoint interface. | `src/modules/core/safe-surface-repository-endpoint-interface.ts` |
| Interface Tester | Main thread | Cobrir happy paths, mismatches, dry-runs negados/forjados e ausencia de eco inseguro. | `tests/unit/safe-surface-repository-endpoint-interface.test.ts` |
| Static Boundary Integrator | Main thread | Incluir a interface no guardrail estatico safe-surface. | `tests/static/safe-surface-boundary-expected.json`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `provider_free_repository_interface` consome somente
  `local_fake_repository_runtime`.
- `provider_free_endpoint_interface` consome somente
  `local_fake_endpoint_runtime`.
- A interface exige `allow_local_fake_runtime_dry_run`.
- A interface revalida recibo enum-only, surface, operation, tenant,
  correlation, versao, outcome e flags provider-free/non-executing.
- Nenhum payload e aceito, retornado, persistido ou logado.
- Nenhum repository real, endpoint real, storage em memoria, route handler,
  response body, DB, provider, storage, fila, rede, LLM, embeddings, vector DB,
  dado real ou segredo e criado.

## Rodada 50 - Safe Surface Repository/Endpoint Shell Contracts

Objetivo: criar shells provider-free para futuras camadas de repository e
endpoint, exigindo interface aprovada antes de qualquer metodo futuro e ainda
sem aceitar payload, persistir, responder HTTP, criar storage em memoria ou
chamar providers.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Shell Builder | Main thread | Criar contrato provider-free de shell repository/endpoint. | `src/modules/core/safe-surface-repository-endpoint-shell.ts` |
| Shell Tester | Main thread | Cobrir happy paths, mismatches, interfaces negadas/forjadas e ausencia de eco inseguro. | `tests/unit/safe-surface-repository-endpoint-shell.test.ts` |
| Static Boundary Integrator | Main thread | Incluir o shell no guardrail estatico safe-surface. | `tests/static/safe-surface-boundary-expected.json`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `provider_free_repository_shell` consome somente
  `provider_free_repository_interface`.
- `provider_free_endpoint_shell` consome somente
  `provider_free_endpoint_interface`.
- O shell exige `allow_provider_free_interface_contract`.
- O shell revalida interface pronta, dry-run verificado, surface, operation,
  tenant, correlation, versao, outcome e flags provider-free/non-executing.
- Nenhum metodo futuro, payload, repository real, endpoint real, storage em
  memoria, route handler, response body, DB, provider, storage, fila, rede,
  LLM, embeddings, vector DB, dado real ou segredo e criado.

## Rodada 51 - Safe Surface Repository/Endpoint Method Descriptors

Objetivo: criar descritores provider-free para metodos futuros de repository e
endpoint, exigindo shell aprovado antes de qualquer metodo chamavel e ainda sem
aceitar payload, persistir, responder HTTP, criar storage em memoria ou chamar
providers.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Descriptor Builder | Main thread | Criar contrato provider-free de descritor de metodo. | `src/modules/core/safe-surface-repository-endpoint-method-descriptor.ts` |
| Descriptor Tester | Main thread | Cobrir happy paths, mismatches, shells negados/forjados e ausencia de eco inseguro. | `tests/unit/safe-surface-repository-endpoint-method-descriptor.test.ts` |
| Static Boundary Integrator | Main thread | Incluir o descritor no guardrail estatico safe-surface. | `tests/static/safe-surface-boundary-expected.json`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `provider_free_repository_method_descriptor` consome somente
  `provider_free_repository_shell`.
- `provider_free_endpoint_method_descriptor` consome somente
  `provider_free_endpoint_shell`.
- O descritor exige `allow_provider_free_shell_contract`.
- O descritor revalida shell pronto, interface verificada, surface, operation,
  tenant, correlation, operacao do metodo, versao, outcome e flags
  provider-free/non-executing.
- Nenhum metodo chamavel, payload, repository real, endpoint real, storage em
  memoria, route handler, response body, DB, provider, storage, fila, rede,
  LLM, embeddings, vector DB, dado real ou segredo e criado.

## Rodada 52 - Safe Surface Repository/Endpoint Method Registry

Objetivo: criar um registry provider-free e nao chamavel que agrega descritores
aprovados de metodos futuros, sem abrir metodos executaveis, payloads,
repository real, endpoint real ou providers.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Registry Builder | Main thread | Criar contrato provider-free de registry de metodos. | `src/modules/core/safe-surface-repository-endpoint-method-registry.ts` |
| Registry Tester | Main thread | Cobrir happy paths, duplicidade, mismatches, descritores negados/forjados e ausencia de eco inseguro. | `tests/unit/safe-surface-repository-endpoint-method-registry.test.ts` |
| Static Boundary Integrator | Main thread | Incluir o registry no guardrail estatico safe-surface. | `tests/static/safe-surface-boundary-expected.json`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `provider_free_repository_method_registry` consome somente descritores
  `provider_free_repository_method_descriptor`.
- `provider_free_endpoint_method_registry` consome somente descritores
  `provider_free_endpoint_method_descriptor`.
- O registry exige `allow_provider_free_method_descriptor`.
- O registry revalida descritor pronto, shell verificado, surface, operation,
  tenant, correlation, duplicidade, operacoes obrigatorias, versao, outcome e
  flags provider-free/non-executing.
- Nenhum metodo chamavel, handler, payload, repository real, endpoint real,
  storage em memoria, route handler, response body, DB, provider, storage, fila,
  rede, LLM, embeddings, vector DB, dado real ou segredo e criado.

## Rodada 53 - Safe Surface Adapter Readiness Manifest

Objetivo: criar um manifest provider-free e nao chamavel que declara prontidao
de adapters futuros a partir de registries aprovados, sem abrir provider,
handler, metodo executavel, payload, repository real ou endpoint real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Readiness Builder | Main thread | Criar contrato provider-free de manifest de readiness de adapter. | `src/modules/core/safe-surface-adapter-readiness-manifest.ts` |
| Readiness Tester | Main thread | Cobrir happy paths, provider config denial, mismatches, registries negados/forjados e ausencia de eco inseguro. | `tests/unit/safe-surface-adapter-readiness-manifest.test.ts` |
| Static Boundary Integrator | Main thread | Incluir o manifest no guardrail estatico safe-surface. | `tests/static/safe-surface-boundary-expected.json`, `tests/static/checks-manifest.json` |
| Docs/Coordinator | Main thread | Atualizar ADR, specs, scorecard, execution log, report e review. | `docs/**`, `specs/**` |

Escopo desta rodada:

- `provider_free_repository_adapter_readiness_manifest` consome somente
  `provider_free_repository_method_registry`.
- `provider_free_endpoint_adapter_readiness_manifest` consome somente
  `provider_free_endpoint_method_registry`.
- O manifest exige `allow_provider_free_method_registry`.
- O manifest revalida registry pronto, descritores verificados, surface,
  operacoes obrigatorias, tenant, correlation, versao, outcome e flags
  provider-free/non-executing.
- Qualquer tentativa de configuracao de provider nessa camada e negada.
- Nenhum adapter chamavel, metodo chamavel, handler, payload, repository real,
  endpoint real, storage em memoria, route handler, response body, DB, provider,
  storage, fila, rede, LLM, embeddings, vector DB, dado real ou segredo e
  criado.

## Rodada 54 - Provider Integration Handoff Gates

Objetivo: formalizar a regra de carta branca com parada obrigatoria antes de
custo, credenciais, producao ou aprovacoes clinicas/juridicas, e validar esses
artefatos com um check estatico sem provider.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Handoff Planner | Main thread | Criar matriz de handoff por provider e gates de custo/producao. | `docs/operations/provider-integration-handoff.md`, `docs/operations/cost-approval-gates.md` |
| Acceptance Writer | Main thread | Criar specs de feature e aceite para handoff externo. | `specs/features/provider-integration-handoff.md`, `specs/acceptance/provider-integration-handoff-acceptance.md` |
| Static Check Builder | Main thread | Criar check estatico provider-free para docs/markers e segredos proibidos. | `scripts/check-provider-integration-handoff.mjs`, `tests/static/provider-integration-handoff-expected.json` |
| Suite Integrator | Main thread | Ligar check ao pacote e suite estatica. | `package.json`, `scripts/check-static-suite.mjs`, `tests/static/checks-manifest.json` |

Escopo desta rodada:

- Documentar providers: WhatsApp oficial, Mercado Pago, OpenAI, PostgreSQL,
  storage, auth, deploy/dominio e aprovacao clinica/juridica.
- Separar `CAN_DO_NOW_NO_COST`, `ASK_BEFORE_COST`,
  `ASK_BEFORE_PRODUCTION`, `BLOCKED_UNTIL_CREDENTIALS` e
  `BLOCKED_UNTIL_APPROVAL`.
- Validar que docs de handoff existem, contem marcadores obrigatorios e nao
  contem marcadores obvios de segredo.
- Nenhum provider, credencial, custo, dominio, deploy real, trafego real,
  pagamento real, WhatsApp real, IA real, dado clinico real ou aprovacao
  clinica/juridica e ativado.

## Rodada 56 - Billing Stale Event Contract

Objetivo: impedir que webhooks financeiros fora de ordem mudem acesso clinico
indevidamente antes da integracao real com Mercado Pago.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Billing Builder | Main thread | Implementar regra provider-free para evento stale comprovado por `occurredAt`. | `src/modules/billing/billing-policy.ts`, `src/modules/billing/types.ts` |
| Billing Tester | Main thread | Cobrir evento recusado antigo apos aprovacao nova e evento sem `occurredAt`. | `tests/unit/trial-billing-policy.test.ts` |
| Specs Writer | Main thread | Atualizar feature e aceite de billing. | `specs/features/billing.md`, `specs/acceptance/billing-acceptance.md` |
| Docs/Coordinator | Main thread | Registrar trilha, riscos e comandos executados. | `docs/operations/stale-billing-event-contract-thread.md`, `docs/operations/commercial-billing-task-thread.md` |

Escopo desta rodada:

- Evento Mercado Pago so e stale quando `occurredAt` existe e e anterior a
  ultima transicao conhecida da assinatura.
- Evento stale e ignorado sem alterar assinatura, trial, historico ou acesso
  comercial.
- Evento sem `occurredAt` nao e tratado como stale apenas por horario de
  entrega.
- Nenhum provider, credencial, custo, checkout, webhook real, banco, fila, rede,
  dado real, dado de pagador ou trafego real e ativado.

## Rodada 57 - Launch Go/No-Go Report Contract

Objetivo: transformar readiness local em um relatorio deterministico de venda,
separando beta fechado manual, venda publica self-service e trafego clinico de
producao.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Release Manager | Main thread | Criar contrato provider-free `LAUNCH_GO_NO_GO_REPORT_V1`. | `src/modules/quality/launch-readiness.ts` |
| Launch Tester | Main thread | Cobrir go para beta manual, no-go sem owner/termos/check e safe summary sem evidencia bruta. | `tests/unit/launch-readiness.test.ts` |
| Acceptance Writer | Main thread | Atualizar aceite de beta launch com decisao go/no-go. | `specs/acceptance/beta-launch-acceptance.md` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR e riscos. | `docs/operations/launch-go-no-go-report-thread.md`, `docs/architecture/decisions.md` |

Escopo desta rodada:

- `closed_beta_manual_sale` pode receber
  `go_closed_beta_manual_pre_activation` somente para venda manual assistida.
- Venda publica self-service e trafego clinico de producao continuam
  bloqueados enquanto houver bloqueios externos, de contrato ou seguranca.
- O relatorio lista aprovacoes externas pendentes e proximas acoes locais.
- `safeSummary` publica somente contagens e flags, sem evidencia textual bruta.
- Nenhum provider, credencial, custo, deploy externo, checkout, WhatsApp real,
  IA real, RAG real, dado clinico real ou aprovacao juridica/clinica e
  ativado.

## Rodada 58 - Commercial Go/No-Go Surface

Objetivo: conectar o relatorio go/no-go ao snapshot comercial e a pagina de
vendas, mantendo a comunicacao vendavel sem liberar checkout, producao clinica
ou provider real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Commercial Builder | Main thread | Incluir resumo seguro do go/no-go no snapshot comercial. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir decisao go/no-go em `/sales` sem prometer producao. | `src/app/sales/page.tsx` |
| Runtime Tester | Main thread | Cobrir snapshot comercial com go/no-go e pre-requisitos manuais. | `tests/unit/commercial-readiness.test.ts` |
| Docs/Coordinator | Main thread | Registrar trilha, relatorio e ADR. | `docs/operations/commercial-go-no-go-surface-thread.md`, `docs/operations/sales-mvp-runtime-thread.md`, `docs/architecture/decisions.md` |

Escopo desta rodada:

- API comercial herda `LAUNCH_GO_NO_GO_REPORT_V1` no snapshot seguro.
- `/sales` mostra "Go beta" apenas para pre-ativacao manual assistida.
- Venda publica, trafego clinico real, checkout publico, custo, credenciais,
  WhatsApp real, IA real e RAG real seguem bloqueados.
- Nenhum dado real, segredo, provider, deploy externo, aprovacao juridica ou
  aprovacao clinica e ativado.

## Rodada 59 - Commercial Pilot Activation Contract

Objetivo: transformar a checklist de ativacao do piloto em contrato
provider-free no snapshot comercial, separando venda beta manual de ativacao
do primeiro cliente piloto acompanhado.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Commercial Activation Builder | Main thread | Criar `COMMERCIAL_PILOT_ACTIVATION_V1` com etapas, status e proximas acoes. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir status de ativacao, contagem e sinais de pausa em `/sales`. | `src/app/components/PilotActivationChecklist.tsx`, `src/app/sales/page.tsx` |
| Runtime Tester | Main thread | Cobrir ativacao completa, pendente e safe summary sem evidencia bruta. | `tests/unit/commercial-readiness.test.ts` |
| Docs/Coordinator | Main thread | Registrar trilha, aceite, ADR e atualizar checks estaticos. | `docs/**`, `specs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- `canActivateFirstPilot` so fica verdadeiro quando todas as oito etapas
  manuais estao completas.
- UI mostra `PENDING_MANUAL_ACTIVATION` ou `READY_MANUAL_ACTIVATION`.
- Safe summary expoe somente flags e contagens.
- Sinais de pausa preservam riscos clinicos, LGPD, cobranca e uso fora do
  modelo inicial.
- Nenhum provider, credencial, custo, checkout, WhatsApp real, IA real, RAG
  real, dado de cliente, dado clinico real ou aprovacao externa e ativado.

## Rodada 60 - Commercial Pilot Handoff Packet

Objetivo: criar pacote operacional provider-free para o primeiro uso assistido
do cliente piloto, consumindo o contrato de ativacao e mantendo dados reais,
providers e cobranca fora do app.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Pilot Handoff Builder | Main thread | Criar `COMMERCIAL_PILOT_HANDOFF_PACKET_V1`. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir pacote de handoff em `/sales`. | `src/app/components/PilotHandoffPacket.tsx`, `src/app/sales/page.tsx` |
| Runtime Tester | Main thread | Cobrir pacote bloqueado, pronto e safe summary. | `tests/unit/commercial-readiness.test.ts` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR, aceite e checks estaticos. | `docs/**`, `specs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- Handoff fica `blocked_until_activation_ready` ate a ativacao piloto estar
  completa.
- Handoff fica `ready_for_manual_handoff` somente para primeiro uso assistido,
  nao para producao publica.
- Registros permitidos sao minimizados e operacionais.
- Dados proibidos incluem segredos, pagamento, conversa clinica, arquivos,
  CRMV/RA/telefone em tela publica e payloads de provider.
- Nenhum provider, credencial, custo, checkout, WhatsApp real, IA real, RAG
  real, dado clinico real, dado de pagador ou aprovacao externa e ativado.

## Rodada 61 - Commercial Safe Demo Script

Objetivo: criar roteiro comercial provider-free para demonstrar valor do beta
fechado sem dados reais, sem provider e sem prometer producao.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Safe Demo Builder | Main thread | Criar `COMMERCIAL_PILOT_DEMO_SCRIPT_V1`. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir roteiro de demo segura em `/sales`. | `src/app/components/PilotDemoScriptPanel.tsx`, `src/app/sales/page.tsx` |
| Runtime Tester | Main thread | Cobrir demo pronta, bloqueada e safe summary. | `tests/unit/commercial-readiness.test.ts` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR, aceite e checks estaticos. | `docs/**`, `specs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- Roteiro fica `ready_for_safe_demo` apenas quando beta fechado e go/no-go
  manual estao prontos.
- Cenarios cobrem triagem, emergencia, diagnostico, medicamento, evidencia
  cientifica e assinatura.
- Demo usa apenas cenarios sinteticos.
- UI lista fala comercial permitida e promessas proibidas.
- Nenhum provider, credencial, custo, checkout, WhatsApp real, IA real, RAG
  real, dado clinico real, arquivo real, telefone real ou dado de pagamento e
  ativado.

## Rodada 62 - Scientific Evidence Sales Surface

Objetivo: transformar o source registry provider-free do RAG cientifico em uma
superficie comercial segura, deixando claro o que pode ser prometido sobre
revistas cientificas e o que continua bloqueado ate RAG real.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Scientific Sales Builder | Main thread | Criar `COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir base cientifica planejada em `/sales`. | `src/app/components/ScientificEvidenceSalesPanel.tsx`, `src/app/sales/page.tsx` |
| Runtime Tester | Main thread | Cobrir source families, contagens, RAG production false e safe summary. | `tests/unit/commercial-readiness.test.ts` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR, aceite e checks estaticos. | `docs/**`, `specs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- Usar familias do source registry: PubMed/MEDLINE, PubMed Central, NLM,
  WSAVA, AAHA, guidelines/consensos e journals veterinarios revisados.
- Permitir explicar arquitetura cientifica planejada.
- Manter `productionRagLive = false`.
- Bloquear promessa de RAG em producao, indexacao completa, citacoes validadas
  em cliente real, licencas pagas liberadas, evidencia fraca como consenso e
  resposta clinica final sem Coordenador AI/Compliance.
- Nenhum PubMed, PMC, NLM, publisher, OpenAI, embedding, vector DB, banco,
  storage, provider, dado real ou resposta clinica final e ativado.

## Rodada 63 - Commercial Pilot Qualification Packet

Objetivo: criar pacote comercial provider-free para qualificar clientes do beta
fechado antes de convite, pagamento manual ou primeiro uso assistido.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Qualification Builder | Main thread | Criar `COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1`. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir qualificacao em `/sales` sem formulario real. | `src/app/components/PilotQualificationPanel.tsx`, `src/app/sales/page.tsx` |
| Runtime Tester | Main thread | Cobrir pacote pronto, bloqueado, contagens e safe summary. | `tests/unit/commercial-readiness.test.ts` |
| Security/Clinical Reviewer | Main thread | Bloquear PII, dados reais, tutor direto, prescricao e diagnostico definitivo. | `docs/operations/pilot-qualification-packet-thread.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR e checks estaticos. | `docs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- Cliente ideal inclui veterinario/RT, clinica, hospital, pet shop com
  atendente vinculado e estudante supervisionado.
- Perguntas cobrem organizacao, responsavel clinico, equipe autorizada, uso,
  canal, trial/pagamento, limites clinicos e revisao.
- Disqualifiers bloqueiam tutor final direto, diagnostico definitivo,
  prescricao autonoma, dados reais sem aceite, self-service prematuro e
  contorno de Meta/Mercado Pago/LGPD/revisao clinica.
- Nenhum formulario real, banco, CRM, lead real, dado pessoal, dado clinico,
  dado financeiro, provider, custo, checkout, WhatsApp real ou IA/RAG real e
  ativado.

## Rodada 64 - Commercial Beta Offer Packet

Objetivo: criar pacote de oferta comercial provider-free para apresentar o
beta fechado sem decidir preco, criar checkout ou acionar provider.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Offer Builder | Main thread | Criar `COMMERCIAL_BETA_OFFER_PACKET_V1`. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir oferta beta em `/sales`. | `src/app/components/BetaOfferPanel.tsx`, `src/app/sales/page.tsx` |
| Billing Reviewer | Main thread | Garantir `price_requires_user_approval`, trial e ausencia de checkout real. | `src/modules/commercial/**`, `tests/unit/commercial-readiness.test.ts` |
| Security/Clinical Reviewer | Main thread | Bloquear dados reais, tutor direto, diagnostico, prescricao e provider. | `docs/operations/beta-offer-packet-thread.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR e checks estaticos. | `docs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- Oferta chama-se Beta fechado assistido.
- Trial permanece 7 dias ou 30 mensagens, primeiro limite vence.
- Respostas do assistente nao contam contra trial por padrao.
- Preco final e cobranca real exigem aprovacao do usuario.
- Bloqueia checkout, Mercado Pago ativo, WhatsApp real amplo, tutor direto,
  diagnostico definitivo, prescricao autonoma, IA/RAG de producao e dados reais
  sem aprovacoes.
- Nenhum formulario real, CRM, banco, pagamento, provider, custo, credencial,
  dado pessoal, dado clinico, dado financeiro ou decisao comercial irreversivel
  e ativado.

## Rodada 65 - Commercial Beta Close Packet

Objetivo: criar pacote de fechamento comercial provider-free para transformar
qualificacao e oferta em uma decisao manual de fechar piloto beta.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| Close Builder | Main thread | Criar `COMMERCIAL_BETA_CLOSE_PACKET_V1`. | `src/modules/commercial/**` |
| UI Builder | Main thread | Exibir fechamento beta em `/sales`. | `src/app/components/BetaClosePanel.tsx`, `src/app/sales/page.tsx` |
| Billing Reviewer | Main thread | Bloquear pagamento real, checkout e preco final sem aprovacao. | `src/modules/commercial/**`, `tests/unit/commercial-readiness.test.ts` |
| Security/Clinical Reviewer | Main thread | Bloquear PII, dados clinicos, tutor direto, diagnostico e prescricao. | `docs/operations/beta-close-packet-thread.md`, `specs/acceptance/beta-launch-acceptance.md` |
| Docs/Coordinator | Main thread | Registrar trilha, ADR e checks estaticos. | `docs/**`, `tests/static/**`, `scripts/**` |

Escopo desta rodada:

- Fechamento manual depende de qualificacao e oferta prontas.
- Passos cobrem qualificacao, oferta, escopo, aceite, pagamento manual e
  ativacao agendada.
- Stop conditions bloqueiam preco/cobranca sem aprovacao, checkout imediato,
  tutor direto, diagnostico definitivo, prescricao autonoma, dados reais sem
  aprovacoes e provider/conta externa bloqueados.
- Nenhum pagamento, checkout, cliente real, uso clinico, provider, custo,
  credencial, dado pessoal, dado clinico ou decisao irreversivel e ativado.

## Rodada 66 - WhatsApp Official Closed Pilot Access Gate

Objetivo: fechar o WhatsApp oficial em piloto controlado apos verificacao do
numero, impedindo auto-resposta real para contatos nao autorizados.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| WhatsApp Security Gate | Security Reviewer | Definir allow-list e safe log sem telefone. | `src/modules/whatsapp/**` |
| Runtime Builder | Builder | Aplicar gate na funcao publica e envio de teste. | `netlify/functions/**`, `src/app/api/**` |
| Clinical Safety Reviewer | Clinical Safety Reviewer | Preservar resposta de triagem segura, sem diagnostico/prescricao. | `netlify/functions/whatsapp-official-webhook.ts` |
| Tester | Tester | Cobrir allow-list, lista vazia e ausencia de vazamento. | `tests/unit/whatsapp-contracts.test.ts` |
| Docs Writer | Docs Writer | Atualizar runbook, ADR e trilha. | `docs/**`, `.env.example` |

Escopo desta rodada:

- Auto-resposta real exige `WHATSAPP_SEND_ENABLED=true` e contato permitido em
  `WHATSAPP_PILOT_ALLOWED_CONTACTS`.
- Lista vazia, contato ausente ou contato fora da allow-list aceitam o webhook
  sem enviar resposta.
- Status exibe apenas configurado/contagem da lista.
- Nenhum telefone real, segredo, payload de provider, texto clinico real,
  billing, banco, fila, RAG, IA real ou atendimento aberto e ativado.

## Rodada 67 - Precheckout Billing Intent

Objetivo: habilitar venda assistida/self-service inicial sem perder o vinculo
entre pagamento Mercado Pago e WhatsApp que deve ser liberado para usar a IA.

| Thread | Agente designado | Responsabilidade | Area de escrita |
| --- | --- | --- | --- |
| UX Comercial | UI/UX Builder | Criar paginas `/assinar` e formularios por plano. | `src/app/assinar/**`, `src/app/precos/page.tsx`, `src/app/app/billing/page.tsx` |
| Billing Runtime | Billing Builder | Criar intent com hashes e preapproval pendente Mercado Pago. | `src/modules/billing/**`, `src/app/api/billing/precheckout/**`, `netlify/functions/billing-precheckout.ts` |
| Automacao n8n | Integration Builder | Permitir ativacao por `providerSubscriptionId` sem telefone bruto. | `src/app/api/automation/paid-contact/**`, `netlify/functions/automation-paid-contact.ts` |
| Security Reviewer | Security Reviewer | Minimizar PII e impedir checkout legado sem WhatsApp vinculado. | `docs/operations/precheckout-billing-intent-thread.md`, `.env.example` |
| Tester | Tester | Rodar unit, typecheck, lint, build e release checks. | `tests/unit/**`, `scripts/**` |

Escopo desta rodada:

- Planos Starter R$ 39,90 e Pro R$ 59,90 entram em fluxo com pre-checkout.
- O app coleta WhatsApp, nome, e-mail e aceite antes de redirecionar para
  Mercado Pago.
- O intent salva apenas hashes e usa `external_reference` para conciliacao.
- n8n pode liberar WhatsApp usando `providerSubscriptionId` do evento aprovado.
- A rota antiga `/api/billing/checkout?plan=...` redireciona para o
  pre-checkout.
- Ainda exige confirmacao do webhook real do Mercado Pago e teste controlado de
  assinatura antes de declarar venda publica ampla.
