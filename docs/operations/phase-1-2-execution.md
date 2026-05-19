# Phase 1.2 Execution - Local Auth Adapter and Persistence Readiness

## Objetivo

Transformar a saida da Fase 1.1 em uma sequencia implementavel para criar um adapter local/mock de autenticacao, verificacoes sem dependencia externa, contratos de persistencia e preparo para a primeira camada de dados real.

Esta fase ainda nao integra Clerk, Supabase Auth, Auth.js, Prisma, Postgres, storage real, WhatsApp, Mercado Pago, IA ou RAG. O objetivo e deixar o projeto testavel em ambiente local e pronto para receber persistencia sem acoplar providers cedo demais.

## Resultado esperado

Ao final da Fase 1.2, o projeto deve permitir que as proximas threads implementem:

- sessao local/mock deterministica para desenvolvimento e testes;
- `AuthProviderAdapter` provider-neutral, sem SDK externo espalhado;
- guards e policies consumindo `SessionPrincipal`, memberships e clinical profile;
- dados de exemplo locais sem segredos e sem dados clinicos reais;
- verificacao de fundacao que rode sem instalar providers reais;
- interfaces de persistencia para users, organizations, memberships, profile validation, audit e trial;
- decisao documentada sobre o que fica in-memory, mockado ou preparado para banco;
- fila clara para Fase 1.3: repositorios locais, testes executaveis e primeiro persistence adapter real.

## Escopo

### Dentro do escopo

1. Planejar threads executaveis da Fase 1.2.
2. Documentar a fronteira do adapter local/mock.
3. Definir por que nenhum provider real de auth sera integrado agora.
4. Definir verificacoes de projeto que nao dependam de SDK externo, segredos ou servicos reais.
5. Preparar readiness de persistencia antes de Prisma/Postgres.
6. Especificar criterios de aceite para local auth adapter.

### Fora do escopo

1. Instalar Clerk, Supabase Auth, Auth.js ou qualquer SDK real de auth.
2. Criar login real, signup real, magic link, OAuth, MFA ou convites por email.
3. Configurar Prisma, banco Postgres, Redis, storage real ou migrations.
4. Implementar WhatsApp, Mercado Pago, IA, RAG ou upload real.
5. Versionar segredos, tokens, dados clinicos reais ou documentos de pacientes.

## Principios da fase

1. Provider real de auth e substituivel; dominio clinico e multi-tenant nao e.
2. O adapter local/mock deve existir para teste e desenvolvimento, nao para producao.
3. Sessao autenticada nao aprova perfil clinico.
4. Membership local continua sendo obrigatoria para recurso tenant-scoped.
5. Dados mockados devem ser claramente falsos e nao clinicos.
6. Toda verificacao inicial deve poder rodar sem rede e sem credenciais.
7. Persistencia deve ser desenhada por porta/interface antes de adapter real.
8. Logs e erros de auth nao devem expor token, cookie, email completo ou comprovante.

## Threads executaveis

| Thread | Agentes | Ownership sugerido | Entregaveis | Dependencias |
| --- | --- | --- | --- | --- |
| F1.2-A | architect, planner | `docs/operations/phase-1-2-execution.md`, `docs/architecture/local-auth-adapter.md`, `docs/architecture/persistence-readiness.md`, `specs/features/local-auth-adapter.md` | Plano executavel, fronteira do adapter, readiness de persistencia e spec | Fase 1.1 |
| F1.2-B | explorer, reviewer | Relatorio em `docs/operations/phase-1-2-exploration.md` ou arquivo definido pela thread | Mapa do estado real do repo, lacunas de package/scripts/types, risco de concorrencia | F1.2-A |
| F1.2-C | builder, tester | `scripts/check-foundation.mjs`, `package.json` se ownership permitir, docs de verificacao se necessario | Checagem local sem provider real, validacao de arquivos essenciais, detector de marcadores de segredo | F1.2-A, F1.2-B |
| F1.2-D | builder, security-reviewer, tester | `src/modules/auth` permitidos pela thread | `AuthProviderAdapter`, adapter `local_dev`, fixtures falsas, erros normalizados, guard sem SDK externo | F1.2-A, F1.2-B |
| F1.2-E | builder, reviewer | `src/modules/*` de contratos de persistencia permitidos pela thread | Portas/interfaces de repositories, naming de ids, contratos para future Prisma adapter | F1.2-A, F1.2-B |
| F1.2-F | tester, clinical-safety-reviewer | `tests/unit`, `tests/integration`, `tests/clinical-safety` permitidos pela thread | Testes executaveis ou planos atualizados para sessao local, isolamento por org e limites por perfil | F1.2-D, F1.2-E |
| F1.2-G | security-reviewer | `docs/architecture`, `specs/acceptance` permitidos pela thread | Revisao de auth mock, LGPD, logs, fixture safety, tenant isolation e riscos | F1.2-D, F1.2-E |
| F1.2-H | docs-writer, architect, reviewer | `docs/operations/phase-1-2-report.md` e handoff permitido pela thread | Relatorio final, comandos, riscos, arquivos alterados, fila F1.3 | F1.2-C, F1.2-F, F1.2-G |

## Tarefas de F1.2-A - planejamento

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-A01 | Definir objetivo e escopo da fase | Documento deixa claro que nao ha provider real nem persistencia real |
| F1.2-A02 | Definir threads, roles e ownership | Cada thread tem agente, entregaveis e dependencias |
| F1.2-A03 | Documentar adapter boundary | `local-auth-adapter.md` define entrada, saida, erros e proibicoes |
| F1.2-A04 | Documentar readiness de persistencia | `persistence-readiness.md` define entidades, portas e criterios antes de Prisma |
| F1.2-A05 | Criar spec de feature | `local-auth-adapter.md` em specs define user stories e aceite |

## Tarefas de F1.2-B - exploracao

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-B01 | Mapear arquivos de auth, users, organizations e core | Lista de arquivos e contratos atuais sem edicao |
| F1.2-B02 | Mapear scripts e disponibilidade de runtime | Relatorio aponta o que pode rodar sem instalar dependencia |
| F1.2-B03 | Identificar conflitos de nomenclatura | Divergencias como `verified` vs `approved` sao registradas |
| F1.2-B04 | Identificar ownership ativo | Nenhum arquivo de outra thread e sobrescrito |

## Tarefas de F1.2-C - verificacoes sem dependencia

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-C01 | Atualizar checagem de fundacao | Script valida arquivos essenciais da Fase 1.2 sem rede e sem credenciais |
| F1.2-C02 | Adicionar deteccao de marcadores proibidos | Falha em tokens, chaves reais e SDKs integrados cedo demais |
| F1.2-C03 | Validar JSON e estrutura minima | `package.json`, `tsconfig.json` e docs essenciais sao parseados/checados |
| F1.2-C04 | Registrar limitacoes de runtime | Caso Node/npm nao estejam disponiveis, relatorio deve dizer claramente |

## Tarefas de F1.2-D - local auth adapter

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-D01 | Criar interface `AuthProviderAdapter` | Interface retorna sessao normalizada e erro normalizado |
| F1.2-D02 | Criar adapter `local_dev` | Adapter usa fixtures falsas e deterministicas |
| F1.2-D03 | Criar factory de principal local | Gera usuario, org, membership e profile sem dado real |
| F1.2-D04 | Integrar com `decideAuthAccess` | Guard consome policy existente sem duplicar regra |
| F1.2-D05 | Normalizar erros | Erros nao vazam cookie, token, provider payload ou email completo |
| F1.2-D06 | Marcar uso proibido em producao | Adapter local falha ou fica inacessivel fora de ambiente de desenvolvimento/teste |

## Tarefas de F1.2-E - readiness de persistencia

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-E01 | Definir portas de repository | Users, organizations, memberships, profile validations, audit e trial possuem contratos |
| F1.2-E02 | Definir boundaries transacionais | Criacao de org + membership inicial deve ser atomica quando houver banco |
| F1.2-E03 | Definir idempotencia | Membership, audit e consumo futuro de mensagens tem chave idempotente planejada |
| F1.2-E04 | Definir dados sensiveis por entidade | Cada entidade tem campos permitidos/proibidos em logs |
| F1.2-E05 | Definir preparo Prisma/Postgres | Schema futuro depende dos contratos, nao do provider de auth |

## Tarefas de F1.2-F - testes

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-F01 | Testar sessao local valida | Principal e memberships sao resolvidos |
| F1.2-F02 | Testar sessao ausente/expirada/revogada | Erros normalizados e required actions corretos |
| F1.2-F03 | Testar active organization mismatch | Acesso cross-tenant continua bloqueado |
| F1.2-F04 | Testar perfil pendente/estudante/atendente | Acesso clinico avancado nao e liberado por auth |
| F1.2-F05 | Testar fixtures e logs | Nenhum segredo, texto clinico bruto ou documento aparece |

## Tarefas de F1.2-G - revisao de seguranca

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-G01 | Revisar adapter local | Confirma que nao pode ser usado como autenticacao real em producao |
| F1.2-G02 | Revisar minimizacao | Fixtures, logs e erros nao contem dados sensiveis reais |
| F1.2-G03 | Revisar tenant isolation | Todas as acoes tenant-scoped seguem membership local |
| F1.2-G04 | Revisar clinical safety | Perfil clinico nao e aprovado por sessao mock |

## Tarefas de F1.2-H - handoff

| ID | Tarefa | Criterio de saida |
| --- | --- | --- |
| F1.2-H01 | Consolidar arquivos alterados | Relatorio lista entregas por thread |
| F1.2-H02 | Consolidar verificacoes | Relatorio informa comandos rodados e limitacoes |
| F1.2-H03 | Consolidar riscos | Riscos remanescentes ficam prontos para F1.3 |
| F1.2-H04 | Recomendar proxima fatia | F1.3 recebe fila objetiva para repositorios locais e testes executaveis |

## Checkpoints de aceite

| Checkpoint | Descricao | Dono sugerido |
| --- | --- | --- |
| CP1 - Docs | Plano, adapter boundary, persistence readiness e spec existem | Architect |
| CP2 - No dependency | Checagem roda sem provider real, rede ou segredo | Builder/Tester |
| CP3 - Adapter boundary | SDK real nao aparece fora do adapter | Reviewer/Security |
| CP4 - Local session | Sessao mock resolve user, org e membership falsos | Builder/Tester |
| CP5 - Tenant isolation | Organization scope continua obrigatorio | Security/Tester |
| CP6 - Clinical limits | Auth nao aprova perfil clinico nem libera prescricao | Clinical Safety |
| CP7 - Persistence ready | Contratos permitem adapter Prisma futuro sem reescrever dominio | Architect/Reviewer |
| CP8 - Handoff | Relatorio final registra riscos, comandos e proxima fase | Docs Writer |

## Sequencia recomendada

1. F1.2-A cria o plano e as specs de fronteira.
2. F1.2-B explora o estado real do repo e aponta lacunas.
3. F1.2-C reforca as checagens locais sem dependencia.
4. F1.2-D implementa o adapter local/mock e fixtures falsas.
5. F1.2-E prepara contratos de persistencia e boundaries transacionais.
6. F1.2-F cria testes ou transforma planos em testes executaveis, conforme runtime permitir.
7. F1.2-G revisa seguranca, LGPD, tenant isolation e safety clinico.
8. F1.2-H consolida o handoff para F1.3.

## Regra de decisao sobre provider real

F1.2 nao escolhe nem instala provider real. A recomendacao provisoria da Fase 1.1 foi Clerk para MVP B2B, mas a decisao operacional so deve virar integracao depois que:

1. adapter local estiver testado;
2. boundary provider-neutral estiver estavel;
3. modelo de organizacoes local estiver persistivel;
4. ADR final estiver autorizada;
5. variaveis de ambiente e segredos estiverem definidos fora do repositorio;
6. fluxo de signup/login real tiver criterios de aceite e rollback.

## Riscos principais

| Risco | Mitigacao |
| --- | --- |
| Mock virar atalho de producao | Bloquear adapter local fora de dev/test e documentar claramente |
| Adapter carregar regra clinica | Manter auth limitado a identidade/sessao e delegar acesso clinico a policies |
| Acoplar cedo ao Clerk/Supabase/Auth.js | Usar interface interna e fixtures locais antes de SDK |
| Persistencia ser desenhada por tela | Definir contratos de dominio e transacoes antes do schema |
| Logs vazarem dados de fixture realista demais | Usar dados falsos, minimizados e sem historia clinica |
| Divergencia de status entre docs e tipos | F1.2-B deve registrar nomenclatura conflitante para normalizacao posterior |

## Definicao de pronto da Fase 1.2

Fase 1.2 so deve ser considerada pronta quando:

1. docs e spec da fase existem;
2. adapter local/mock tem fronteira documentada;
3. nenhuma integracao real de provider foi adicionada sem ADR;
4. verificacao local roda sem segredos e sem provider real, ou a limitacao esta registrada;
5. contratos de persistencia estao prontos para implementacao;
6. testes ou planos de teste cobrem sessao local, tenant isolation e limites por perfil;
7. revisao de seguranca confirma ausencia de segredos e dados sensiveis;
8. handoff recomenda a primeira tarefa da Fase 1.3.

## Proxima fase sugerida

Depois da Fase 1.2, iniciar Fase 1.3 com:

1. repositories locais/in-memory para users, organizations e memberships;
2. testes executaveis para policies centrais;
3. primeiro fluxo funcional de onboarding local;
4. preparo de schema Prisma sem conexao obrigatoria com banco real;
5. ADR final para auth provider antes de instalar SDK externo.
