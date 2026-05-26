# Feature Spec - Local Auth Adapter

## Objetivo

Permitir que o QuickVet Pro rode desenvolvimento, telas locais, policies e testes de auth/organization/profile sem integrar provider real de autenticacao.

O local auth adapter deve ser uma camada mockada e controlada para ambientes de desenvolvimento e teste. Ele nao deve ser usado como autenticacao de producao.

## Problema

O projeto precisa avancar em auth, organizations, profile validation, tenant isolation e onboarding antes de escolher e instalar um provider real. Sem um adapter local:

- testes dependem de servico externo cedo demais;
- rules de dominio podem acabar acopladas ao SDK do provider;
- desenvolvimento local fica bloqueado por segredos, callbacks e contas reais;
- seguranca clinica pode ser confundida com login.

## Usuarios atendidos

- Desenvolvedor implementando telas e policies locais.
- Tester validando cenarios positivos e negativos.
- Security reviewer checando vazamento de dados e tenant isolation.
- Clinical safety reviewer checando limites por perfil.
- Architect avaliando substituicao futura por Clerk, Supabase Auth ou Auth.js.

## Escopo

### Dentro do escopo

1. Interface provider-neutral para obter sessao.
2. Adapter `local_dev` com fixtures falsas.
3. Sessao local com usuario, organizacao ativa, memberships e clinical profile.
4. Cenarios negativos: sem sessao, sessao expirada, sessao revogada e cross-tenant.
5. Integracao conceitual com `decideAuthAccess`.
6. Erros normalizados e seguros para log.
7. Bloqueio de uso em producao.
8. Tests ou planos de teste para acesso, tenant isolation e perfis.

### Fora do escopo

1. Login real.
2. Cadastro real.
3. Email, magic link, OAuth ou MFA real.
4. SDK Clerk, Supabase Auth ou Auth.js.
5. Persistencia real de usuario/sessao.
6. Validacao real de CRMV, RA ou vinculo institucional.
7. Billing, Mercado Pago, WhatsApp, IA, RAG ou storage real.

## User stories

| ID | Historia | Prioridade |
| --- | --- | --- |
| LA-01 | Como desenvolvedor, quero selecionar uma fixture local para ver dashboard e onboarding sem provider real | Alta |
| LA-02 | Como tester, quero simular sessao ausente, expirada e revogada para validar guards | Alta |
| LA-03 | Como security reviewer, quero simular usuario de outra organizacao para validar bloqueio cross-tenant | Alta |
| LA-04 | Como clinical safety reviewer, quero simular veterinario pendente, estudante e atendente para confirmar limites clinicos | Alta |
| LA-05 | Como architect, quero trocar o adapter local por provider real sem mudar policies de dominio | Alta |
| LA-06 | Como desenvolvedor, quero fixtures falsas e deterministicas para repetir testes | Media |

## Regras de negocio

1. Adapter local so pode ser usado em desenvolvimento ou teste.
2. Adapter local nunca aprova perfil clinico por inferencia.
3. Perfil clinico aprovado so aparece quando a fixture explicitamente declarar status aprovado.
4. Membership ativa e obrigatoria para acessar recurso de organizacao.
5. Active organization deve bater com `requiredOrganizationId` quando exigido.
6. Sessao local deve passar pela mesma policy usada por provider real futuro.
7. Erros de auth devem ser normalizados.
8. Logs nao podem conter dados sensiveis ou dados de provider bruto.
9. Fixture nao pode conter dado pessoal ou clinico real.

## Fixtures minimas

| Fixture | Perfil | Organizacao | Resultado esperado |
| --- | --- | --- | --- |
| `owner_vet_approved` | Veterinario aprovado | Owner ativo | Acesso local permitido, sujeito a trial/billing futuros |
| `vet_pending` | Veterinario pendente | Clinician ativo | Acesso administrativo basico, clinico avancado limitado |
| `student_pending` | Estudante pendente | Student ativo | Modo educacional |
| `attendant_active` | Atendente | Attendant ativo | Triagem operacional |
| `viewer` | Sem perfil clinico completo | Viewer ativo | Leitura basica |
| `anonymous` | Nenhum | Nenhuma | Bloqueado por sessao ausente/anonima |
| `expired_session` | Qualquer | Qualquer | Bloqueado por sessao expirada |
| `revoked_session` | Qualquer | Qualquer | Bloqueado por sessao revogada |
| `cross_tenant_member` | Qualquer | Outra org | Bloqueado sem revelar recurso |

## Estados de erro

| Codigo | Quando ocorre |
| --- | --- |
| `missing_session` | Nenhuma sessao foi fornecida |
| `anonymous_session` | Sessao existe mas nao representa usuario autenticado |
| `expired_session` | Sessao passou do prazo |
| `revoked_session` | Sessao foi revogada |
| `missing_identity` | Sessao nao contem identidade normalizada |
| `missing_active_organization` | Recurso exige organizacao ativa |
| `active_organization_mismatch` | Sessao aponta para organizacao diferente |
| `membership_missing` | Usuario nao possui membership na organizacao |
| `membership_not_active` | Membership existe mas nao esta ativa |
| `local_adapter_forbidden` | Adapter local foi acionado fora de dev/test |

## Requisitos de seguranca

1. Nao armazenar tokens, cookies, senhas ou provider payload.
2. Nao usar dados reais em fixtures.
3. Nao liberar adapter local em producao.
4. Nao expor email completo em erro ou log.
5. Nao registrar comprovantes, textos clinicos, imagens, audios ou PDFs.
6. Nao permitir cross-tenant por active organization vindo do frontend.
7. Nao inferir permissao clinica de role operacional.

## Requisitos de seguranca clinica

1. Veterinario pendente nao recebe acesso clinico completo.
2. Estudante permanece em modo educacional.
3. Atendente permanece em triagem operacional e encaminhamento.
4. Viewer nao recebe recurso clinico.
5. Adapter local nao gera resposta clinica.
6. Adapter local nao prescreve, diagnostica ou recomenda conduta.

## Requisitos de teste

- Sessao local valida retorna principal.
- Sessao ausente retorna `missing_session`.
- Sessao expirada retorna `expired_session`.
- Sessao revogada retorna `revoked_session`.
- Organizacao requerida ausente retorna `missing_active_organization`.
- Organizacao requerida diferente retorna `active_organization_mismatch`.
- Usuario sem membership retorna `membership_missing`.
- Membership suspensa retorna `membership_not_active`.
- Perfil pendente/estudante/atendente permanece limitado.
- Ambiente de producao bloqueia `local_dev`.
- Logs nao contem token, cookie, email completo, texto clinico ou comprovante.

## Criterios de aceite

1. Existe uma interface interna para adapter de auth.
2. Existe um adapter local/mock ou plano implementavel com fixtures definidas.
3. O adapter local retorna contratos internos, nao tipos de provider externo.
4. Nenhum SDK real de auth e necessario para rodar testes locais desta feature.
5. Auth nao decide validacao clinica final.
6. Tenant isolation continua dependendo de membership local.
7. Uso em producao e bloqueado.
8. Erros e logs sao seguros.
9. Documentacao aponta caminho futuro para provider real.

## Dependencias

- Contratos de `src/modules/auth`.
- Contratos de `src/modules/organizations`.
- Contratos de `src/modules/users`.
- Policies de access/auth existentes.
- Plano de persistencia antes de provider real.

## Nao objetivos permanentes

O local auth adapter nao deve crescer para:

- autenticar usuarios reais;
- substituir provider real;
- armazenar credenciais;
- validar documentos profissionais;
- controlar billing ou trial;
- autorizar conduta clinica;
- simular WhatsApp ou IA.

## Handoff para implementacao

Primeira implementacao recomendada:

1. Criar tipos `AuthProviderAdapter`, `AuthProviderRequestContext`, `AuthSessionResult` e `NormalizedAuthError`.
2. Criar `createLocalAuthProviderAdapter`.
3. Criar fixtures falsas em arquivo isolado.
4. Reusar `decideAuthAccess`.
5. Adicionar testes unitarios sem dependencia externa.
6. Atualizar checagem local para garantir que SDK real nao foi integrado antes da ADR.
