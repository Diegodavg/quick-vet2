# Auth Provider Evaluation - Clerk vs Supabase Auth vs Auth.js

## Objetivo

Avaliar as opcoes de autenticacao para o QuickVet Pro antes de qualquer integracao real. A decisao precisa considerar SaaS B2B, organizacoes, membros, papeis, validacao profissional/institucional, LGPD, segregacao multi-tenant, velocidade de MVP e reversibilidade.

Esta avaliacao e uma recomendacao provisoria. A thread F1.1-A nao tem ownership para atualizar `docs/architecture/decisions.md`, entao a decisao final deve ser registrada em ADR por uma thread com permissao explicita.

## Requisitos do QuickVet Pro

1. Cadastro/login seguro.
2. Organizacoes com membros e papeis.
3. Usuario podendo pertencer a mais de uma organizacao.
4. Perfil clinico separado da identidade de auth.
5. Validacao de CRMV, RA/matricula ou vinculo institucional.
6. Controle por tenant em banco, storage, auditoria e futuro RAG.
7. Baixa friccao para MVP.
8. Logs e eventos sem segredos ou dados clinicos brutos.
9. Possibilidade de trocar provider sem reescrever regras clinicas.

## Criterios de avaliacao

| Criterio | Peso | Motivo |
| --- | --- | --- |
| B2B/organizacoes prontas | Alto | Clinicas, hospitais e pet shops sao tenants naturais |
| Isolamento multi-tenant | Alto | Dado clinico e operacional nao pode cruzar organizacoes |
| Reversibilidade | Alto | O produto ainda esta em fundacao |
| LGPD e minimizacao | Alto | Dados pessoais, profissionais e clinicos sao sensiveis |
| Tempo de MVP | Alto | A primeira versao precisa validar mercado |
| Controle de banco e policies | Alto | Trial, billing, perfil e acesso clinico ficam no dominio |
| Custo previsivel | Medio | SaaS ainda validando modelo comercial |
| DX Next.js | Medio | Frontend alvo e Next.js |
| MFA/SSO futuro | Medio | Importante para clinicas maiores, nao obrigatorio no MVP |

## Opcao 1 - Clerk

### Pontos fortes

- Foco claro em SaaS B2B com organizacoes, membros, active organization, roles e permissions.
- Boa experiencia de desenvolvimento com Next.js.
- Componentes prontos podem acelerar login, signup, perfil e troca de organizacao.
- Roles e permissions de organizacao reduzem trabalho operacional inicial.
- Pode conviver com banco local mantendo regras sensiveis no dominio do Quick Vet.

### Pontos fracos

- Dependencia comercial externa maior.
- Alguns recursos B2B podem ter custo de producao relevante.
- Se as organizacoes do provider forem tratadas como source of truth absoluto, o dominio pode ficar acoplado cedo demais.
- Requer desenho cuidadoso quando usuario atua em varias organizacoes ou varias abas.

### Fit para QuickVet Pro

Muito bom para MVP B2B quando velocidade e organizacoes prontas forem prioridade. A recomendacao so e segura se o Quick Vet mantiver no banco local a fonte de verdade para:

- permissao clinica efetiva;
- status de validacao profissional/institucional;
- trial e billing;
- auditoria;
- vinculos com conversas, arquivos, RAG e WhatsApp.

## Opcao 2 - Supabase Auth

### Pontos fortes

- Integra bem com Postgres e Row Level Security.
- Pode reduzir complexidade se o projeto usar Supabase para banco, storage e vector.
- Auth, banco, storage e realtime ficam em um ecossistema unico.
- Suporta metodos comuns de login, JWT, MFA e integracao com policies do banco.
- Menor dependencia de componentes proprietarios de UI.

### Pontos fracos

- Organizacoes, roles de tenant, convites e membership precisam ser modelados pelo produto.
- UX de SaaS B2B pronta exige mais trabalho do time.
- Se usar RLS direto, e preciso disciplina forte para nao duplicar regra entre banco e backend.
- Pode acelerar banco/storage, mas nao entrega o fluxo B2B completo por si so.

### Fit para QuickVet Pro

Bom se a prioridade for controle, custo e alinhamento com Supabase Vector/Storage. Exige mais implementacao para organizacoes, membership, convites e administracao de clinic/hospital.

## Opcao 3 - Auth.js

### Pontos fortes

- Open source, flexivel e sem lock-in comercial forte.
- Funciona bem com Next.js e pode usar Prisma/Postgres.
- Facil de adaptar a dominio proprio quando a equipe quer controle total.
- Bom para manter todos os dados de usuario, sessao e roles sob controle do produto.

### Pontos fracos

- Nao entrega organizacoes B2B prontas.
- RBAC e multi-tenant precisam ser implementados e testados pelo time.
- MFA, convites, user management e hardening operacional exigem mais trabalho.
- O risco de erro de seguranca e maior se a equipe acelerar sem revisao.

### Fit para QuickVet Pro

Bom para controle maximo e custo, mas menos indicado para MVP rapido B2B com organizacoes, membros e papeis. Pode ser uma opcao posterior se o produto quiser reduzir dependencia externa e aceitar mais engenharia propria.

## Comparativo resumido

| Criterio | Clerk | Supabase Auth | Auth.js |
| --- | --- | --- | --- |
| Organizacoes B2B | Forte | Custom | Custom |
| Roles e permissions por tenant | Forte | Custom/RLS | Custom |
| Velocidade de MVP | Alta | Media | Media-baixa |
| Controle do banco | Medio | Alto | Alto |
| Reversibilidade | Media | Media-alta | Alta |
| Custo inicial previsivel | Medio | Medio-alto favoravel | Alto favoravel |
| LGPD/minimizacao | Exige DPA e mapeamento de subprocessador | Exige DPA e RLS bem feito | Mais controle, mais responsabilidade |
| DX Next.js | Alta | Alta | Alta |
| MFA/SSO futuro | Forte | Bom | Custom/depende de providers |
| Risco de acoplamento | Medio | Medio | Baixo |
| Risco de implementacao propria | Baixo | Medio | Alto |

## Atualizacao tecnica - 2026-05-21

Revisao feita em fontes oficiais antes do contrato provider-free:

- Clerk continua sendo a hipotese mais rapida para MVP B2B porque a
  documentacao atual destaca Organizations, memberships, active organization,
  roles e permissions. Cautela importante: system permissions nao aparecem em
  session claims, entao checks server-side do Quick Vet devem usar custom
  permissions ou RBAC interno.
- Supabase Auth segue forte se o projeto consolidar Postgres, Storage e Vector
  no Supabase. A documentacao atual confirma suporte SSR via cookies e
  `@supabase/ssr`, mas o pacote ainda exige revalidacao de API antes de
  implementacao. Autorizacao nunca deve depender de metadata editavel pelo
  usuario.
- Auth.js segue como opcao de maior controle e menor lock-in, mas a propria
  documentacao diferencia JWT session e database session. Para uso clinico com
  dados reais, JWT-only continua bloqueado enquanto nao houver estrategia de
  revogacao server-side.

Pontuacao operacional atual do contrato provider-free:

| Provider | Score | Decisao provisoria |
| --- | ---: | --- |
| Clerk | 80/100 | Recomendado para MVP B2B, com controles |
| Supabase Auth | 76/100 | Viavel com controles e RLS bem desenhado |
| Auth.js | 74/100 | Manter como alternativa futura/controle |

Estes scores nao autorizam custo, credenciais, SDK real, middleware real,
trafego real nem dados reais. A decisao final continua exigindo ADR propria,
aprovacao de custo e revisao legal/LGPD.

## Recomendacao provisoria

Recomendacao para Fase 1.1: **usar Clerk como provider provisional para MVP B2B, sem integrar ainda, mantendo um `AuthProviderAdapter` e mantendo o banco local do Quick Vet como source of truth para organizacoes operacionais, validacao clinica, access policy, trial, billing e auditoria.**

Justificativa:

1. O produto e B2B desde o inicio: clinicas, hospitais, pet shops e equipes.
2. Organizacoes, membros, roles e active organization sao necessidades centrais, nao acessorias.
3. A velocidade do MVP importa, mas o dominio clinico e financeiro nao deve ficar dentro do provider.
4. Clerk reduz trabalho de UX/auth, enquanto o Quick Vet preserva controle das regras sensiveis.
5. Supabase Auth continua como alternativa forte se a decisao de plataforma for consolidar banco, storage, vector e auth no Supabase.
6. Auth.js deve ficar como alternativa de controle maximo caso custo/lock-in pese mais que velocidade.

## Arquitetura recomendada independente do provider

```text
Request
  -> AuthProviderAdapter
  -> AuthenticatedUser
  -> Local UserProfile
  -> Local Membership + Organization
  -> Local ClinicalProfile + ProfileValidation
  -> AccessPolicy
  -> Module-specific action
  -> AuditEvent
```

## Source of truth

| Dado | Source of truth recomendado |
| --- | --- |
| Identidade login/sessao | Provider de auth via adapter |
| Usuario local | Banco Quick Vet |
| Organizacao operacional | Banco Quick Vet |
| Membership e role operacional | Banco Quick Vet |
| Role/permission do provider | Conveniencia de UX, nao regra clinica final |
| Perfil clinico | Banco Quick Vet |
| Validacao CRMV/RA/vinculo | Banco Quick Vet |
| Trial/billing | Banco Quick Vet + provider de pagamento futuro |
| Auditoria | Banco Quick Vet |

## Regras de implementacao futura

1. Nunca chamar SDK do provider diretamente em modulos clinicos.
2. Nunca inferir acesso clinico apenas por role do provider.
3. Sempre resolver permissao efetiva por `AccessPolicy`.
4. Sempre consultar membership local para recurso tenant-scoped.
5. Persistir `externalAuthUserId` e, se usado, `externalAuthOrganizationId`.
6. Testes devem rodar com provider mock.
7. Produzir ADR final antes de instalar SDK real.

## Perguntas pendentes antes da decisao final

1. O projeto pretende usar Supabase para banco/storage/vector no MVP?
2. Qual budget mensal aceitavel para auth B2B em producao?
3. Havera SSO para hospitais maiores ja no primeiro ano?
4. A organizacao do provider deve existir para todo tenant ou apenas para UX?
5. Qual regiao de armazenamento/processamento exigida para dados pessoais?
6. O time aceita manter RLS no banco alem de checagens no backend?

## Fontes oficiais consultadas

- Clerk Organizations: https://clerk.com/docs/guides/organizations/overview
- Clerk roles and permissions: https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase third-party auth: https://supabase.com/docs/guides/auth/third-party/overview
- Supabase MFA: https://supabase.com/docs/guides/auth/auth-mfa
- Auth.js: https://authjs.dev/
- Auth.js RBAC: https://authjs.dev/guides/role-based-access-control
- Auth.js session strategies: https://authjs.dev/concepts/session-strategies
