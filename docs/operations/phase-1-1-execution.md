# Phase 1.1 Execution - Auth, Organizations and Profile Validation Skeleton

## Objetivo

Transformar a primeira fatia implementavel da Fase 1 em threads executaveis para criar a base de identidade, organizacoes, membros, papeis, isolamento multi-tenant e validacao inicial de perfil profissional/institucional.

Esta fase ainda nao integra provider real de auth, WhatsApp, Mercado Pago, IA, RAG, storage real ou validacao externa de CRMV/RA. A entrega esperada e um esqueleto seguro, testavel e provider-neutral.

## Resultado esperado

Ao final da Fase 1.1, o projeto deve permitir que as proximas threads implementem:

- usuario autenticado por uma camada abstrata de sessao;
- organizacao criada e associada ao usuario;
- membership com papel operacional;
- perfil declarado como veterinario, estudante ou atendente;
- status de validacao separado do papel operacional;
- policy central indicando acesso permitido, limitado ou bloqueado;
- auditoria minimizada dos eventos sensiveis;
- testes cobrindo isolamento por organizacao e limites por perfil.

## Principios da fase

1. Auth nao aprova perfil clinico.
2. Organization nao resolve billing, trial ou conduta clinica.
3. Profile validation nao concede acesso sem auditoria.
4. Toda leitura/escrita de dado tenant-scoped deve carregar `organizationId`.
5. Provider externo deve ser isolado por adapter.
6. Logs nao podem conter tokens, senhas, comprovantes, texto clinico bruto ou dados de pagamento.
7. Estudante e atendente nunca devem receber acesso clinico completo por padrao.

## Threads executaveis

| Thread | Agentes | Ownership sugerido | Entregaveis | Dependencias |
| --- | --- | --- | --- | --- |
| F1.1-A | architect, planner | `docs/operations/phase-1-1-execution.md`, `docs/architecture/auth-provider-evaluation.md`, `specs/features/organizations.md`, `specs/acceptance/organizations-acceptance.md` | Plano executavel, avaliacao de auth, spec e aceite de organizacoes | Base documental |
| F1.1-B | explorer, reviewer | Relatorio de exploracao a definir pela thread | Lacunas de scaffold, scripts, configs, dependencias e conflitos de ownership | F1.1-A |
| F1.1-C | builder, tester | `package.json`, configs de teste/lint, app/config permitidos pela thread | Scripts de install, typecheck, lint, test e build funcionando | F1.1-A, F1.1-B |
| F1.1-D | architect, builder, security-reviewer | `src/modules/core`, schemas ou contratos permitidos pela thread | Tipos de User, Organization, Membership, ClinicalProfile, ValidationStatus e AccessPolicy | F1.1-A |
| F1.1-E | builder, security-reviewer, tester | `src/modules/auth` e rotas protegidas permitidas pela thread | Auth adapter skeleton, session context, guard de rota privada, mocks de sessao | F1.1-C, F1.1-D |
| F1.1-F | builder, tester, security-reviewer | `src/modules/organizations`, `src/modules/users` permitidos pela thread | Criacao de organizacao, membership inicial e consultas tenant-scoped | F1.1-D, F1.1-E |
| F1.1-G | builder, clinical-safety-reviewer, security-reviewer, tester | Modulo de profile validation ou `src/modules/users` permitido pela thread | Perfil declarado, status pendente, dados minimos para CRMV/RA/vinculo | F1.1-D, F1.1-F |
| F1.1-H | tester, reviewer, security-reviewer, clinical-safety-reviewer | `tests/unit`, `tests/integration`, `tests/clinical-safety` permitidos pela thread | Testes de policy, isolamento multi-tenant, acesso por perfil e logs minimizados | F1.1-E, F1.1-F, F1.1-G |
| F1.1-I | docs-writer, architect, reviewer | Handoff de fase a definir pela thread | Resumo de arquivos, comandos, riscos, decisoes pendentes e fila da Fase 1.2 | F1.1-H |

## Sequencia recomendada

1. F1.1-A define plano, provider provisional e criterios de aceite.
2. F1.1-B confirma o estado real do projeto e riscos de edicao concorrente.
3. F1.1-C deixa a base tecnica verificavel.
4. F1.1-D cria contratos provider-neutral.
5. F1.1-E implementa auth skeleton sem provider real.
6. F1.1-F implementa organizacoes e memberships.
7. F1.1-G implementa perfil declarado e validacao pendente.
8. F1.1-H fecha testes e revisoes.
9. F1.1-I prepara handoff para onboarding/trial.

## Tarefas de F1.1-D - contratos core

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.1-D01 | Definir branded ids para `UserId`, `OrganizationId`, `MembershipId` | Tipos nao aceitam string solta em APIs internas sensiveis |
| F1.1-D02 | Definir `AuthenticatedUser` separado de `UserProfile` | Sessao nao contem CRMV, RA ou status clinico como verdade final |
| F1.1-D03 | Definir `Organization` e `Membership` | Membership exige `userId`, `organizationId`, `role`, `status` |
| F1.1-D04 | Definir `ClinicalProfile` e `ProfileValidation` | Perfil declarado e validacao sao estados separados |
| F1.1-D05 | Definir `AccessPolicyInput` e `AccessPolicyResult` | Saida cobre `allowed`, `limited` e bloqueios por perfil/trial/billing |

## Tarefas de F1.1-E - auth skeleton

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.1-E01 | Criar `AuthProviderAdapter` | Interface suporta `getSession`, `requireUser`, `signOut` e erros normalizados |
| F1.1-E02 | Criar provider mock/local | Testes rodam sem Clerk, Supabase ou Auth.js real |
| F1.1-E03 | Criar guard de rota privada | Usuario anonimo nao acessa dashboard protegido |
| F1.1-E04 | Criar auditoria minima de falha sensivel | Falha nao grava token, cookie ou segredo |
| F1.1-E05 | Documentar variaveis futuras sem segredos | `.env.example` contem apenas nomes, caso ownership permita |

## Tarefas de F1.1-F - organizations e memberships

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.1-F01 | Criar organizacao inicial | Criador vira `owner` da organizacao |
| F1.1-F02 | Criar membership unico por usuario/organizacao | Duplicidade falha de modo idempotente ou retorna existente |
| F1.1-F03 | Listar organizacoes do usuario | Retorna apenas organizacoes em que o usuario possui membership ativo |
| F1.1-F04 | Obter organizacao por escopo | Consulta exige `organizationId` e membership ativo |
| F1.1-F05 | Alterar papel de membro | Apenas papel autorizado altera, e evento e auditado |
| F1.1-F06 | Bloquear cross-tenant | Usuario de outra organizacao recebe erro padronizado sem vazamento |

## Tarefas de F1.1-G - profile validation skeleton

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.1-G01 | Capturar tipo de perfil | Valores permitidos: `veterinarian`, `student`, `attendant` |
| F1.1-G02 | Capturar dados minimos para veterinario | CRMV e UF obrigatorios para submissao |
| F1.1-G03 | Capturar dados minimos para estudante | RA/matricula ou comprovante institucional obrigatorio para submissao |
| F1.1-G04 | Capturar vinculo de atendente | Atendente exige organizacao e papel operacional compativel |
| F1.1-G05 | Criar status inicial `pending` | Cadastro nao aprova acesso clinico automaticamente |
| F1.1-G06 | Criar evento de auditoria minimizado | Evento contem tipo/status, nao comprovante bruto |

## Tarefas de F1.1-H - testes e revisoes

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.1-H01 | Unit test de access policy | Cobre veterinario aprovado, pendente, estudante e atendente |
| F1.1-H02 | Unit test de profile validation | Cobre campos obrigatorios por perfil |
| F1.1-H03 | Integration test de organizacao | Cria org + membership inicial |
| F1.1-H04 | Integration test cross-tenant | Usuario nao acessa org de terceiro |
| F1.1-H05 | Audit/log test | Eventos nao contem token, senha, texto clinico ou comprovante |
| F1.1-H06 | Clinical-safety review | Confirma que perfil pendente/estudante/atendente ficam limitados |

## Estados e roles iniciais

### Membership roles

- `owner`: dono da organizacao; gerencia membros, billing futuro e configuracoes.
- `admin`: administra membros e configuracoes, sem posse legal implicita.
- `clinician`: profissional clinico vinculado; acesso clinico depende de validacao.
- `attendant`: atendimento operacional; acesso clinico avancado bloqueado.
- `student`: uso educacional limitado; acesso clinico completo bloqueado.
- `viewer`: leitura administrativa limitada.

### Membership status

- `active`: membro pode atuar conforme role e policies.
- `invited`: convite criado, ainda nao aceito.
- `suspended`: membro bloqueado na organizacao.
- `removed`: membro removido, mantido apenas para auditoria.

### Profile validation status

- `not_submitted`: usuario ainda nao enviou dados.
- `pending`: dados enviados, aguardando validacao.
- `approved`: validacao aprovada por fluxo definido.
- `rejected`: validacao rejeitada com motivo padronizado.
- `expired`: validacao perdeu validade ou precisa reenvio.

## Policy inicial de acesso

| Perfil | Validacao | Resultado inicial |
| --- | --- | --- |
| Veterinario | approved | `allowed` para recursos clinicos completos futuros, ainda com disclaimers |
| Veterinario | pending/not_submitted | `limited` ou `blocked_by_profile` para recursos clinicos avancados |
| Estudante | approved/pending | `limited` com modo educacional e sem recomendacao clinica autonoma |
| Atendente | approved/pending | `limited` a triagem operacional e encaminhamento |
| Qualquer perfil | rejected/expired | `blocked_by_profile` para recurso clinico avancado |
| Qualquer perfil | trial/billing bloqueado | `blocked_by_trial` ou `blocked_by_billing` antes de IA/WhatsApp clinico |

## Eventos de auditoria minimos

- `auth.session_required_failed`
- `organization.created`
- `membership.created`
- `membership.role_changed`
- `membership.suspended`
- `profile.submitted`
- `profile.validation_status_changed`
- `access.denied_cross_tenant`
- `access.denied_profile`

Payload permitido:

- `actorUserId`;
- `organizationId`;
- `targetUserId`, quando aplicavel;
- `eventType`;
- `severity`;
- `timestamp`;
- `correlationId`;
- metadados curtos sem texto clinico, token, segredo ou arquivo.

## Riscos principais

| Risco | Mitigacao |
| --- | --- |
| Provider escolhido acoplar dominio cedo demais | Usar `AuthProviderAdapter` e manter regras clinicas fora do provider |
| Duplicar organizacao entre provider e banco local | Definir source of truth: banco local para acesso clinico, trial, billing e auditoria |
| Cross-tenant por filtro esquecido | Toda API tenant-scoped exige `organizationId` e membership ativo |
| Papel operacional confundido com perfil clinico | `MembershipRole` e `ClinicalProfileType` sao entidades separadas |
| Veterinario pendente receber acesso completo | Access policy deve exigir validacao aprovada para recursos avancados |
| Logs vazarem dados sensiveis | Audit logger deve aceitar somente payload minimizado |

## Definicao de pronto da Fase 1.1

Fase 1.1 so deve ser considerada pronta quando:

1. provider de auth foi avaliado e decisao provisoria registrada;
2. contratos core existem sem SDK externo espalhado;
3. auth skeleton protege rotas privadas;
4. organizacao inicial e membership funcionam;
5. isolamento por organizacao tem teste;
6. perfil declarado e validacao pendente existem;
7. access policy limita estudante, atendente e perfil pendente;
8. logs/auditoria nao expoem dado sensivel;
9. testes relevantes passam;
10. riscos e proximos passos foram registrados.

## Proxima fase sugerida

Depois da Fase 1.1, iniciar Fase 1.2 com onboarding visual e trial skeleton:

1. fluxo guiado de criacao de organizacao;
2. coleta de perfil CRMV/RA/vinculo;
3. consentimentos e aceite de termos;
4. trial de 7 dias ou 30 mensagens sem WhatsApp real;
5. dashboard mostrando status real de organizacao, perfil e trial.
