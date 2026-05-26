# Implementation Roadmap

## Objetivo

Este documento transforma a fundacao de produto, arquitetura, specs e regras clinicas do QuickVet Pro em um plano executavel por threads/agentes Codex.

Escopo deste roadmap:

- dividir o produto em fases de implementacao;
- definir tarefas com IDs, dependencias e checkpoints;
- indicar os agentes recomendados para cada tarefa;
- preservar o principio de docs/specs antes de codigo em areas de alto risco;
- evitar implementacao de produto sem contrato, criterio de aceite e revisao.

## Agentes operacionais

| Agente | Papel principal |
| --- | --- |
| architect | Define arquitetura, ADRs, contratos, limites entre modulos e sequenciamento. |
| explorer | Mapeia estado atual do repositorio e dependencias sem alterar arquivos. |
| builder | Implementa tarefas aprovadas com escopo fechado. |
| reviewer | Revisa bugs, regressao, contratos publicos e manutencao. |
| tester | Implementa e executa testes unitarios, integracao e e2e. |
| security-reviewer | Revisa LGPD, auth, autorizacao, segregacao, logs e dados sensiveis. |
| clinical-safety-reviewer | Revisa seguranca clinica, triagem, prescricao, disclaimers e limites por perfil. |
| docs-writer | Atualiza docs, specs, runbooks e handoffs. |

## Regras de execucao

1. Nenhuma thread deve editar arquivos fora de sua area de ownership.
2. Toda tarefa com impacto tecnico relevante deve atualizar `docs/architecture/decisions.md` ou propor ADR.
3. Toda feature deve ter contrato, criterio de aceite e teste antes de ser considerada pronta.
4. Toda area clinica passa por `clinical-safety-reviewer`.
5. Toda area com dados pessoais, arquivos, billing ou auth passa por `security-reviewer`.
6. Integracoes externas devem comecar por contratos/adapters mockaveis, nao por credenciais reais.
7. Logs nao podem expor texto clinico bruto, documentos, imagens, audios, tokens ou dados de pagamento.

## Ordem macro recomendada

1. Fundacao tecnica, contratos e decisoes.
2. Auth, usuarios, organizacoes e perfis.
3. Onboarding, validacao profissional/institucional e consentimentos.
4. Trial e bloqueios de acesso.
5. Landing comercial e app dashboard basico.
6. WhatsApp provider abstraction e normalizacao de eventos.
7. Upload/storage seguro de midias e documentos.
8. Coordenador AI, compliance e triagem inicial sem RAG amplo.
9. RAG cientifico, base medicamentosa e FarmacoVet.
10. Mercado Pago, assinaturas, webhooks e reativacao.
11. Admin, auditoria, observabilidade e suporte.
12. Hardening, avaliacao clinica, carga, seguranca e preparacao para producao.

## Roadmap por fases

### Fase 1 - Fundacao SaaS

Objetivo: criar a base tecnica e de dominio para auth, organizacoes, usuarios, perfis, permissoes e governanca de codigo.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F1-001 | Confirmar stack MVP e ADRs iniciais | docs existentes | architect, reviewer | Stack registrada; alternativas e riscos documentados. |
| F1-002 | Criar estrutura tecnica base do app | F1-001 | builder, tester, reviewer | Projeto compila; scripts basicos funcionam; sem feature clinica. |
| F1-003 | Modelar entidades core | F1-001 | architect, builder, security-reviewer | User, Organization, Membership, ProfileValidation, AuditEvent e TrialAccount definidos. |
| F1-004 | Implementar auth skeleton | F1-002, F1-003 | builder, security-reviewer, tester | Rotas protegidas; sessao segura; sem perfil clinico assumido. |
| F1-005 | Implementar organizacoes e membros | F1-003, F1-004 | builder, reviewer, tester | Segregacao por organizacao testada. |
| F1-006 | Criar permissoes e perfis iniciais | F1-004, F1-005 | builder, security-reviewer, clinical-safety-reviewer | Veterinario, estudante, atendente e admin com limites claros. |
| F1-007 | Criar auditoria minima | F1-003 | builder, security-reviewer, tester | Eventos sensiveis auditados com payload minimizado. |
| F1-008 | Criar dashboard shell | F1-004, F1-005 | builder, reviewer | Layout autenticado com status placeholder. |
| F1-009 | Testes de fundacao | F1-004, F1-005, F1-006, F1-007 | tester, reviewer | Unitarios e integracao basica passando. |
| F1-010 | Handoff da fase | F1-009 | docs-writer, architect | Docs atualizados; riscos e proximas tarefas registrados. |

### Fase 2 - Landing, onboarding e trial

Objetivo: abrir fluxo comercial e de ativacao sem depender de WhatsApp ou IA real.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F2-001 | Landing page comercial | F1-002 | builder, reviewer, docs-writer | Headline, beneficios, limites clinicos, planos e CTA presentes. |
| F2-002 | Onboarding de usuario e organizacao | F1-004, F1-005 | builder, tester, security-reviewer | Fluxo cria organizacao e perfil pendente. |
| F2-003 | Validacao CRMV/RA/vinculo skeleton | F2-002 | builder, security-reviewer, clinical-safety-reviewer | Estados pendente/aprovado/rejeitado; acesso limitado quando pendente. |
| F2-004 | Consentimentos e termos | F2-002 | builder, security-reviewer, docs-writer | Aceite versionado e auditavel. |
| F2-005 | Trial 7 dias ou 30 mensagens | F1-003, F2-002 | builder, tester, reviewer | Bloqueia pelo primeiro limite atingido; historico preservado. |
| F2-006 | Testes de onboarding/trial | F2-003, F2-005 | tester, security-reviewer | Casos de limite, perfil e consentimento cobertos. |

### Fase 3 - WhatsApp e arquivos

Objetivo: receber eventos e midias com seguranca, sem chamar IA diretamente no provider.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F3-001 | Contrato WhatsAppProvider | F1-001 | architect, explorer | Entradas e saidas independentes de provider real. |
| F3-002 | Webhook adapter mock/local | F3-001, F2-005 | builder, tester | Validacao, idempotencia e bloqueio por trial antes da fila. |
| F3-003 | Normalizacao de mensagens | F3-002 | builder, tester | Texto, audio, imagem, PDF e status normalizados. |
| F3-004 | Storage seguro de midias | F1-007, F3-003 | builder, security-reviewer, tester | Metadados minimizados; URL temporaria; exclusao prevista. |
| F3-005 | Fila de processamento | F3-003, F3-004 | builder, tester | Eventos persistidos, idempotentes e reprocessaveis. |
| F3-006 | Revisao WhatsApp oficial vs middleware | F3-001 | architect, security-reviewer | Decisao de producao revisada antes de credenciais reais. |

### Fase 4 - Coordenador AI e agentes basicos

Objetivo: criar orquestracao inicial com triagem, diagnostico cauteloso e compliance, ainda sem RAG amplo.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F4-001 | Contrato AI Coordinator | F3-005 | architect, clinical-safety-reviewer | Entrada, saida, estados e guardrails definidos. |
| F4-002 | Compliance guardrails v1 | F4-001 | builder, clinical-safety-reviewer, tester | Bloqueios de prescricao, diagnostico definitivo e risco grave. |
| F4-003 | Triage agent v1 | F4-001, F4-002 | builder, clinical-safety-reviewer, tester | Sinais de alerta sempre encaminham presencial. |
| F4-004 | Diagnostic agent skeleton | F4-001, F4-002 | builder, clinical-safety-reviewer | Hipoteses e dados faltantes sem cravar diagnostico. |
| F4-005 | Testes clinical-safety v1 | F4-002, F4-003, F4-004 | tester, clinical-safety-reviewer | Casos graves, perfis e disclaimers cobertos. |

### Fase 5 - RAG e FarmacoVet

Objetivo: adicionar evidencias e medicamentos com citacao, fonte classificada e limites de prescricao.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F5-001 | Contrato RAGSource/Retriever | F4-001 | architect, security-reviewer | Tenant, fonte, permissao e citacao definidos. |
| F5-002 | Ingestion skeleton | F5-001, F3-004 | builder, tester | Documentos autorizados indexaveis com rastreabilidade. |
| F5-003 | Vector DB MVP | F5-001 | builder, reviewer | pgvector/Supabase Vector configuravel via adapter. |
| F5-004 | RAG clinical agent v1 | F5-002, F5-003 | builder, clinical-safety-reviewer, tester | Respostas citam fontes ou dizem que nao ha evidencia confiavel. |
| F5-005 | FarmacoVet contract | F4-002 | architect, clinical-safety-reviewer | Medicamentos, interacoes, especies sensiveis e bloqueios definidos. |
| F5-006 | FarmacoVet v1 | F5-005 | builder, clinical-safety-reviewer, tester | Sem prescricao autonoma para perfil nao habilitado. |

### Fase 6 - Mercado Pago e billing

Objetivo: converter trial em assinatura recorrente e controlar bloqueio/liberacao por status financeiro.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F6-001 | Contrato PaymentProvider | F2-005 | architect, security-reviewer | Estados e webhooks idempotentes definidos. |
| F6-002 | Mercado Pago adapter sandbox | F6-001 | builder, tester, security-reviewer | Sem segredos versionados; eventos simulaveis. |
| F6-003 | Billing state machine | F6-001, F2-005 | builder, tester, reviewer | trialing, active, past_due, blocked e canceled consistentes. |
| F6-004 | Billing UI | F6-003 | builder, reviewer | Usuario bloqueado acessa billing. |
| F6-005 | Testes de webhook e reativacao | F6-002, F6-003 | tester, security-reviewer | Webhook duplicado/fora de ordem coberto. |

### Fase 7 - Admin, logs e auditoria

Objetivo: entregar operacao interna segura para clinicas, suporte e governanca.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F7-001 | Admin dashboard | F1-008, F6-003 | builder, security-reviewer | Acesso restrito e sem conteudo clinico bruto desnecessario. |
| F7-002 | Auditoria pesquisavel | F1-007 | builder, security-reviewer, tester | Eventos filtraveis por organizacao e tipo. |
| F7-003 | Gestao de usuarios da clinica | F1-005, F1-006 | builder, tester, reviewer | Convites, papeis e remocao auditados. |
| F7-004 | Runbooks operacionais | F7-001 | docs-writer, security-reviewer | Procedimentos de suporte, exclusao e incidente. |

### Fase 8 - Qualidade, hardening e producao

Objetivo: preparar release comercial com seguranca, resiliencia e avaliacao clinica.

| ID | Tarefa | Dependencias | Agentes | Checkpoints |
| --- | --- | --- | --- | --- |
| F8-001 | Matriz de riscos clinicos | F4-005, F5-006 | clinical-safety-reviewer, docs-writer | Casos de emergencia, prescricao e perfil cobertos. |
| F8-002 | Testes e2e criticos | F6-005, F7-003 | tester, reviewer | Fluxos de trial, billing, WhatsApp e safety cobertos. |
| F8-003 | Revisao LGPD e seguranca | F7-004 | security-reviewer, reviewer | Retencao, exclusao, segregacao e logs revisados. |
| F8-004 | Observabilidade e incidentes | F7-002 | builder, security-reviewer | Metricas, alertas e runbooks sem dados sensiveis. |
| F8-005 | Go-live checklist | F8-001, F8-002, F8-003, F8-004 | architect, reviewer, docs-writer | Riscos aceitos, pendencias conhecidas e rollback definidos. |

## Threads recomendadas para execucao inicial

| Thread | Escopo | Ownership sugerido | Agentes |
| --- | --- | --- | --- |
| Thread 1 | Planejamento, contratos e quebra de tarefas | `docs/product/implementation-roadmap.md`, `docs/architecture/module-contracts.md`, `docs/architecture/phase-1-task-breakdown.md` | architect, docs-writer |
| Thread 2 | Exploracao tecnica do repo e gap analysis | docs de handoff/exploracao a definir | explorer, architect |
| Thread 3 | Scaffold tecnico base | arquivos de config/app a definir | builder, tester, reviewer |
| Thread 4 | Modelo de dominio e banco | schema/migrations/docs a definir | architect, builder, security-reviewer |
| Thread 5 | Auth/organizations skeleton | modulos auth/organizations/users | builder, security-reviewer, tester |
| Thread 6 | Auditoria e LGPD minima | modulo audit/docs compliance | builder, security-reviewer, tester |
| Thread 7 | Test strategy e clinical-safety baseline | `tests/` e docs de teste | tester, clinical-safety-reviewer |

## Checkpoint entre fases

Cada fase deve encerrar com:

- resumo de arquivos alterados;
- comandos executados;
- testes realizados e resultado;
- riscos remanescentes;
- decisoes novas ou ADRs atualizados;
- confirmacao de que limites clinicos e LGPD foram respeitados;
- proxima fase recomendada.
