# Phase 1 Task Breakdown

## Objetivo da Fase 1

Criar a fundacao SaaS do QuickVet Pro: estrutura tecnica, decisoes iniciais, contratos de dominio, auth skeleton, organizacoes, usuarios, perfis, permissoes, auditoria minima e dashboard shell.

Fase 1 nao implementa:

- WhatsApp real;
- Mercado Pago real;
- IA real;
- RAG real;
- analise clinica automatizada;
- upload/processamento clinico completo.

## Resultado esperado

Ao final da Fase 1, o repositorio deve ter uma base compilavel/testavel onde um usuario autenticado possa existir dentro de uma organizacao, com papel, perfil clinico declarado, status de validacao e trilha de auditoria minima.

## Sequenciamento recomendado

1. F1-A01 - Exploracao e confirmacao de baseline.
2. F1-A02 - ADRs de stack e decisoes pendentes.
3. F1-A03 - Scaffold tecnico base.
4. F1-A04 - Contratos de dominio core.
5. F1-A05 - Modelo de dados inicial.
6. F1-A06 - Auth skeleton.
7. F1-A07 - Organizations e memberships.
8. F1-A08 - Users e clinical profile.
9. F1-A09 - Permissoes e access policy.
10. F1-A10 - Audit minima.
11. F1-A11 - Dashboard shell autenticado.
12. F1-A12 - Test baseline.
13. F1-A13 - Security review.
14. F1-A14 - Clinical-safety review.
15. F1-A15 - Handoff e docs.

## Tarefas detalhadas

### F1-A01 - Exploracao e confirmacao de baseline

| Campo | Valor |
| --- | --- |
| Objetivo | Mapear estrutura atual, docs, specs, scripts e lacunas antes de implementar. |
| Dependencias | Nenhuma. |
| Agentes | explorer, architect. |
| Ownership sugerido | Documento de handoff ou comentario final da thread de exploracao. |
| Entregaveis | Lista de arquivos existentes, gaps tecnicos, riscos de edicao concorrente. |

Acceptance checkpoints:

- estado atual do repo descrito sem alterar arquivos de produto;
- lacunas entre docs/specs e implementacao listadas;
- areas sensiveis marcadas para revisao de seguranca;
- nenhuma alteracao fora do ownership da thread.

### F1-A02 - ADRs de stack e decisoes pendentes

| Campo | Valor |
| --- | --- |
| Objetivo | Confirmar stack inicial e registrar decisoes que destravam scaffold. |
| Dependencias | F1-A01. |
| Agentes | architect, reviewer, security-reviewer. |
| Ownership sugerido | `docs/architecture/decisions.md` e ADRs futuros se adotados. |
| Entregaveis | Decisao de framework backend, auth MVP, storage MVP e vector DB MVP. |

Acceptance checkpoints:

- Fastify vs NestJS justificado;
- Clerk vs Supabase Auth vs Auth.js justificado ou mantido como adapter;
- storage MVP escolhido ou abstraido;
- pgvector/Supabase Vector confirmado como recomendacao inicial;
- riscos e reversibilidade documentados.

### F1-A03 - Scaffold tecnico base

| Campo | Valor |
| --- | --- |
| Objetivo | Criar base compilavel de frontend/backend TypeScript com scripts padrao. |
| Dependencias | F1-A02. |
| Agentes | builder, tester, reviewer. |
| Ownership sugerido | Arquivos de app/config definidos pela thread builder. |
| Entregaveis | App base, lint/typecheck/test scripts e estrutura modular inicial. |

Acceptance checkpoints:

- projeto instala dependencias;
- typecheck executa;
- lint executa;
- teste placeholder executa;
- nenhuma integracao real externa exigida;
- `.env.example` atualizado somente com nomes de variaveis, sem segredos.

### F1-A04 - Contratos de dominio core

| Campo | Valor |
| --- | --- |
| Objetivo | Definir tipos e interfaces internas para identidade, organizacao, perfil e acesso. |
| Dependencias | F1-A02, F1-A03. |
| Agentes | architect, builder, reviewer, security-reviewer. |
| Ownership sugerido | Modulos `auth`, `organizations`, `users`, contratos compartilhados. |
| Entregaveis | Tipos para User, Organization, Membership, ClinicalProfile, ValidationStatus e AccessStatus. |

Acceptance checkpoints:

- `organizationId` obrigatorio em contratos multi-tenant;
- identidade autenticada separada de perfil clinico;
- status de validacao separado de role operacional;
- contratos nao dependem de provider especifico;
- testes unitarios cobrem regras puras basicas.

### F1-A05 - Modelo de dados inicial

| Campo | Valor |
| --- | --- |
| Objetivo | Criar schema inicial para entidades de fundacao. |
| Dependencias | F1-A04. |
| Agentes | builder, architect, security-reviewer, tester. |
| Ownership sugerido | Schema ORM/migrations e docs de modelo. |
| Entregaveis | Entidades User, Organization, Membership, ClinicalProfile, ProfileValidation, AuditEvent, TrialAccount placeholder. |

Acceptance checkpoints:

- chaves multi-tenant definidas;
- indices unicos para membership e provider ids planejados;
- campos sensiveis minimizados;
- migracao local executavel;
- seed de desenvolvimento sem dados clinicos reais.

### F1-A06 - Auth skeleton

| Campo | Valor |
| --- | --- |
| Objetivo | Criar autenticacao minima e camada de sessao protegida sem fechar provider de forma irreversivel. |
| Dependencias | F1-A03, F1-A04, F1-A05. |
| Agentes | builder, security-reviewer, tester, reviewer. |
| Ownership sugerido | `src/modules/auth`, rotas protegidas e provider adapter. |
| Entregaveis | Login/logout skeleton, session context, guards/middleware e adapter. |

Acceptance checkpoints:

- rotas privadas exigem usuario autenticado;
- sessao invalida nao acessa dashboard;
- usuario autenticado ainda nao recebe acesso clinico completo sem validacao;
- falhas de auth auditaveis sem expor token;
- testes cobrem acesso autenticado e nao autenticado.

### F1-A07 - Organizations e memberships

| Campo | Valor |
| --- | --- |
| Objetivo | Permitir criacao de organizacao, associacao de usuario e controle de membros. |
| Dependencias | F1-A05, F1-A06. |
| Agentes | builder, tester, security-reviewer, reviewer. |
| Ownership sugerido | `src/modules/organizations`, `src/modules/users`. |
| Entregaveis | Criacao de organizacao, membership owner/admin e leitura por tenant. |

Acceptance checkpoints:

- usuario cria organizacao inicial;
- membership vincula usuario e organizacao;
- consulta sempre filtra por `organizationId`;
- tentativa cross-tenant falha;
- mudanca de papel gera auditoria.

### F1-A08 - Users e clinical profile

| Campo | Valor |
| --- | --- |
| Objetivo | Registrar perfil declarado: veterinario, estudante ou atendente. |
| Dependencias | F1-A06, F1-A07. |
| Agentes | builder, clinical-safety-reviewer, security-reviewer, tester. |
| Ownership sugerido | `src/modules/users` e eventual modulo de profile validation. |
| Entregaveis | Perfil clinico declarado, status pendente e dados minimos de validacao. |

Acceptance checkpoints:

- veterinario exige CRMV e UF para submissao;
- estudante exige RA/matricula ou comprovante para submissao;
- atendente exige organizacao/vinculo;
- status pendente limita recursos clinicos;
- dados pessoais sensiveis nao aparecem em logs.

### F1-A09 - Permissoes e access policy

| Campo | Valor |
| --- | --- |
| Objetivo | Centralizar decisao de acesso com base em auth, membership, perfil, validacao, trial e billing placeholder. |
| Dependencias | F1-A06, F1-A07, F1-A08. |
| Agentes | architect, builder, security-reviewer, clinical-safety-reviewer, tester. |
| Ownership sugerido | Servico/policy compartilhado de autorizacao. |
| Entregaveis | `AccessPolicy` com estados allowed, limited e blocked. |

Acceptance checkpoints:

- atendente nao recebe recursos clinicos avancados;
- estudante recebe modo educacional;
- veterinario pendente nao recebe acesso completo;
- billing/trial placeholders conseguem bloquear fluxo clinico futuro;
- testes cobrem combinacoes principais de perfil/status.

### F1-A10 - Audit minima

| Campo | Valor |
| --- | --- |
| Objetivo | Registrar eventos relevantes com minimizacao de dados. |
| Dependencias | F1-A05, F1-A06, F1-A07. |
| Agentes | builder, security-reviewer, tester, reviewer. |
| Ownership sugerido | `src/modules/audit`. |
| Entregaveis | AuditEvent, audit logger interno e eventos basicos. |

Acceptance checkpoints:

- eventos de login, org criada, membership alterado e profile submitted auditados;
- payload minimizado;
- nenhum token, senha, texto clinico bruto ou arquivo em log;
- correlation id previsto;
- filtro por organizacao.

### F1-A11 - Dashboard shell autenticado

| Campo | Valor |
| --- | --- |
| Objetivo | Criar tela inicial autenticada com placeholders de status. |
| Dependencias | F1-A06, F1-A07, F1-A09. |
| Agentes | builder, reviewer, tester. |
| Ownership sugerido | `src/app` e componentes de layout. |
| Entregaveis | Dashboard basico com organizacao, perfil, status de validacao e area de proximos passos. |

Acceptance checkpoints:

- usuario nao autenticado nao acessa;
- dashboard mostra organizacao atual;
- mostra perfil e validacao sem sugerir acesso clinico indevido;
- inclui placeholders para assinatura, mensagens, WhatsApp e documentos;
- layout responsivo basico.

### F1-A12 - Test baseline

| Campo | Valor |
| --- | --- |
| Objetivo | Criar cobertura inicial que permita evolucao segura. |
| Dependencias | F1-A03 a F1-A11. |
| Agentes | tester, builder, reviewer. |
| Ownership sugerido | `tests/unit`, `tests/integration`, config de teste. |
| Entregaveis | Testes unitarios de policies e integracao basica de auth/orgs/audit. |

Acceptance checkpoints:

- unitarios para AccessPolicy;
- unitarios para trial placeholder se existir;
- integracao para criacao de org/membership;
- integracao para audit minimizado;
- comando de teste documentado.

### F1-A13 - Security review

| Campo | Valor |
| --- | --- |
| Objetivo | Revisar LGPD, segregacao por organizacao, auth, logs e dados sensiveis. |
| Dependencias | F1-A06 a F1-A12. |
| Agentes | security-reviewer, reviewer, tester. |
| Ownership sugerido | Relatorio de review e ajustes nos modulos impactados. |
| Entregaveis | Lista de findings e correcoes obrigatorias antes da Fase 2. |

Acceptance checkpoints:

- nenhuma credencial versionada;
- logs sem dados sensiveis;
- cross-tenant testado;
- profile validation nao coleta mais que o necessario;
- riscos remanescentes documentados.

### F1-A14 - Clinical-safety review

| Campo | Valor |
| --- | --- |
| Objetivo | Garantir que a fundacao nao libera acesso clinico indevido por perfil/status. |
| Dependencias | F1-A08, F1-A09, F1-A12. |
| Agentes | clinical-safety-reviewer, tester, reviewer. |
| Ownership sugerido | Testes e docs de clinical-safety. |
| Entregaveis | Matriz inicial de permissoes clinicas por perfil. |

Acceptance checkpoints:

- atendente limitado a triagem/operacional futuro;
- estudante marcado como educacional;
- veterinario precisa validacao para recursos completos;
- avisos de limite clinico previstos no onboarding/dashboard;
- sem promessas de diagnostico ou prescricao no app shell.

### F1-A15 - Handoff e docs

| Campo | Valor |
| --- | --- |
| Objetivo | Encerrar a Fase 1 com documentacao, riscos e proxima fila de tarefas. |
| Dependencias | F1-A13, F1-A14. |
| Agentes | docs-writer, architect, reviewer. |
| Ownership sugerido | README, decisions, docs de fase e relatorio final da thread. |
| Entregaveis | Resumo de implementacao, comandos, riscos, arquivos e Fase 2 preparada. |

Acceptance checkpoints:

- arquivos alterados listados;
- comandos executados registrados;
- testes e resultados registrados;
- decisoes novas documentadas;
- pendencias para Fase 2 priorizadas.

## Matriz de dependencias

| Tarefa | Depende de |
| --- | --- |
| F1-A01 | - |
| F1-A02 | F1-A01 |
| F1-A03 | F1-A02 |
| F1-A04 | F1-A02, F1-A03 |
| F1-A05 | F1-A04 |
| F1-A06 | F1-A03, F1-A04, F1-A05 |
| F1-A07 | F1-A05, F1-A06 |
| F1-A08 | F1-A06, F1-A07 |
| F1-A09 | F1-A06, F1-A07, F1-A08 |
| F1-A10 | F1-A05, F1-A06, F1-A07 |
| F1-A11 | F1-A06, F1-A07, F1-A09 |
| F1-A12 | F1-A03, F1-A04, F1-A05, F1-A06, F1-A07, F1-A08, F1-A09, F1-A10, F1-A11 |
| F1-A13 | F1-A06, F1-A07, F1-A08, F1-A09, F1-A10, F1-A12 |
| F1-A14 | F1-A08, F1-A09, F1-A12 |
| F1-A15 | F1-A13, F1-A14 |

## Paralelizacao segura

Depois de F1-A02:

- F1-A03 pode rodar em paralelo com refinamento de F1-A04, desde que contracts sejam pequenos e revisados.
- F1-A05 deve esperar F1-A04.
- F1-A10 pode rodar em paralelo com F1-A07/F1-A08 depois que o modelo base existir.
- F1-A11 pode comecar com placeholders depois que auth/orgs tiverem contratos estaveis.
- F1-A13 e F1-A14 devem acontecer perto do fim, mas podem comentar riscos assim que F1-A08/F1-A09 existirem.

## Ordem sugerida de threads para Fase 1

| Thread | Tarefas | Agentes | Observacao |
| --- | --- | --- | --- |
| Thread 1 | F1-A01, F1-A02, F1-A04 planejamento | architect, explorer | Documentacao e contratos. |
| Thread 2 | F1-A03 | builder, tester | Scaffold tecnico base. |
| Thread 3 | F1-A05 | builder, architect, security-reviewer | Modelo de dados. |
| Thread 4 | F1-A06, F1-A07 | builder, security-reviewer, tester | Auth e organizacoes. |
| Thread 5 | F1-A08, F1-A09 | builder, clinical-safety-reviewer, security-reviewer | Perfil clinico e permissoes. |
| Thread 6 | F1-A10 | builder, security-reviewer, tester | Auditoria minima. |
| Thread 7 | F1-A11 | builder, reviewer | Dashboard shell. |
| Thread 8 | F1-A12, F1-A13, F1-A14, F1-A15 | tester, reviewer, security-reviewer, clinical-safety-reviewer, docs-writer | Fechamento e pronto da fase. |

## Criterio de pronto da Fase 1

Fase 1 esta pronta quando:

1. o projeto compila;
2. lint/typecheck/test basicos passam;
3. auth skeleton protege rotas;
4. organizacoes e memberships respeitam tenant;
5. perfis clinicos existem com status de validacao;
6. permissoes impedem acesso clinico completo indevido;
7. auditoria minimizada registra eventos sensiveis;
8. dashboard shell mostra status sem prometer feature clinica;
9. nenhuma credencial real foi versionada;
10. security-reviewer e clinical-safety-reviewer registraram aceite ou findings tratados;
11. documentacao e decisoes foram atualizadas.
