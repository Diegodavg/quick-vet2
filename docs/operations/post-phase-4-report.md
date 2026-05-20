# Post-Phase 4 Report - RAG, FarmacoVet And Clinical-Safety Unit Tests

Status: completed and ready for commit.
Owner: coordinator with RAG clinical, FarmacoVet and clinical-safety threads.
Date: 2026-05-20.

## Objective

Ampliar a suite executavel provider-free para contratos clinicos de maior
risco: RAG clinico, FarmacoVet e regras deterministicas de encaminhamento
presencial imediato.

## Scope Completed

Esta entrega:

- incluiu `src/modules/agents/rag-clinical/**` e
  `src/modules/agents/pharmacovet/**` no `tsconfig.unit.json`;
- adicionou testes de source policy e pacote do agente RAG clinico;
- adicionou testes de seguranca medicamentosa FarmacoVet;
- adicionou testes deterministas para os 13 sinais de encaminhamento imediato;
- manteve os testes sem banco, rede, OpenAI, PubMed, embeddings, vector DB,
  WhatsApp, Mercado Pago, storage, filas, dados reais ou base medicamentosa real.

## Threads Executed

| Thread | Responsibility | Result |
| --- | --- | --- |
| Post-F4-A RAG Clinical Tester | Cobrir citacao, fonte, tenant document permission, inferencia do modelo e pacote para coordenador | `tests/unit/rag-clinical-policy.test.ts` |
| Post-F4-B FarmacoVet Tester | Cobrir bloqueio de dose/prescricao, perfis, interacoes, contraindicacoes, especie sensivel e intoxicacao | `tests/unit/pharmacovet-policy.test.ts` |
| Post-F4-C Clinical Safety Tester | Cobrir todos os sinais criticos de encaminhamento presencial imediato | `tests/unit/clinical-safety-rules.test.ts` |

## Coverage Added

| Area | Tests |
| --- | --- |
| RAG clinical source policy | fonte cientifica com citacao permitida, citacao obrigatoria ausente bloqueada, documento de outro tenant bloqueado, evidencia que cita fonte ausente bloqueada, inferencia do modelo impedida de citar fonte |
| RAG clinical agent packaging | pacote `ready_for_coordinator` com citacoes, referencias e proveniencia; pacote `no_sources_available` exige declarar ausencia de fonte confiavel |
| FarmacoVet | atendente com pedido de dose vira triagem, estudante com pedido de prescricao fica educacional, veterinario recebe apoio tecnico sem texto prescritivo, sinais de interacao/contraindicacao/especie sensivel exigem validacao, intoxicacao exige encaminhamento imediato, safe log nao inclui conteudo bruto |
| Clinical safety | os 13 sinais de encaminhamento imediato sao detectados; caso de baixo risco preserva disclaimers base e bloqueios de diagnostico/prescricao sem acionar emergencia |

## Verification

Validacoes executadas com sucesso:

- `npm run test:unit` passou com 72 testes e 72 aprovacoes.
- `npm run check:post-phase-1`;
- `npm run typecheck`;
- `npm run lint`;
- `npm run check`;
- `npm run build`.

## Boundaries Preserved

Esta entrega nao:

- altera comportamento de produto em producao;
- cria rotas, webhooks, jobs, migrations ou adapters reais;
- chama APIs externas;
- conecta WhatsApp, Mercado Pago, OpenAI, PubMed, embeddings, vector DB, banco,
  storage, Redis, observability ou base medicamentosa real;
- adiciona dependencias;
- usa dados reais de tutor, animal, profissional, clinica, telefone, pagamento,
  mensagem, documento, exame, audio, imagem, prompt, token ou segredo;
- gera resposta clinica final ao usuario.

## Residual Risks

- Os testes provam regras deterministicas e empacotamento interno, nao qualidade
  de resposta de LLM ou recuperacao real de literatura.
- RAG real ainda precisa de provider, indexacao, avaliacao de fontes,
  observabilidade, aprovacao clinica e segredo fora do repositorio.
- FarmacoVet real ainda precisa de base medicamentosa validada, revisao clinica,
  controle de versao de fonte e politica de atualizacao.
- Frases clinicas em linguagem natural ainda precisam de mais variantes e evals
  antes de qualquer piloto.

## Recommended Next Steps

1. Adicionar fixtures de Evolution Cloud middleware sem usar Baileys em producao.
2. Expandir RAG com ranking, qualidade de evidencia e casos de fonte fraca.
3. Expandir FarmacoVet com classes de medicamentos e especies sensiveis.
4. Criar uma suite de frase-variant para sinais criticos de seguranca clinica.
5. Manter providers reais bloqueados ate decisao externa de credenciais, legal,
   DPO, responsavel clinico e aprovacao de piloto.
