# Post Phase 8 - Provider identity repository contract

Data: 2026-05-21

## Objetivo

Preparar a ponte provider subject -> usuario interno do Quick Vet sem ativar
auth real, banco, middleware, SDK, credenciais, custo, rede, dados reais ou
trafego de producao.

## Trilha e agentes

- Security Reviewer: revisou riscos de subject cru, fallback local, LGPD,
  tenant isolation, RBAC e limites de perfil clinico.
- Builder: implementou contrato provider-free e testes unitarios.
- Tester: valida typecheck, lint, unit tests, static suite, build e smoke local.

## Entregue

- `src/modules/auth/provider-identity-repository-contract.ts`: contrato
  provider-free para link interno de identidade.
- `src/modules/auth/auth-safe-metadata.ts`: allow-list ampliada para metadados
  seguros do repository de identidade.
- `src/modules/auth/index.ts`: exports publicos do contrato.
- `tests/unit/provider-identity-repository-contract.test.ts`: cobertura de
  boundary provider-free, link pronto, link ausente, provider nao suportado,
  subject nao confiavel, links ambiguos/obsoletos/bloqueados, objetos
  inseguros, custo, dados reais e producao.
- `specs/features/auth.md`: spec de auth atualizada com requisitos do link
  provider -> usuario interno.
- `specs/acceptance/auth-acceptance.md`: criterios de aceite adicionados.
- `tests/integration/auth-organization-boundaries.test-plan.md`: plano de
  integracao atualizado com boundary e casos negativos.
- `docs/architecture/decisions.md`: ADR-0055 registrada.

## Decisao operacional

O Quick Vet so deve transformar identidade externa em usuario interno quando
existe link interno unico, resolvido no servidor, com lookup por hash ou
fingerprint do subject, organizacao ativa server-side, membership ativa, RBAC
declarado e perfil clinico carregado do estado interno.

Email, telefone, nome, role de provider e metadata editavel podem ajudar
onboarding futuramente, mas nao podem autorizar tenant, billing, admin,
WhatsApp, recursos clinicos, CRMV, RA ou prescricao.

## Guardrails fixados

- Clerk, Supabase Auth e Auth.js sao os unicos providers reais suportados neste
  contrato.
- `local_dev` e provider desconhecido falham fechado.
- Subject vindo de cliente, header, body, query ou metadata editavel falha.
- Link ausente, ambiguo, obsoleto ou bloqueado falha.
- Faltou organizacao server-side, membership ou RBAC: falha.
- O contrato nao autentica usuario real e nao libera dados reais.
- O contrato nao retorna subject cru, `Membership`, `ClinicalProfile`, token,
  cookie, payload bruto, email, telefone, CRMV, RA ou dados clinicos.
- Falha de provider real nao cai para fixture local.
- Custo, credencial, dados reais ou producao exigem pergunta ao usuario.

## Riscos cobertos

- Vazamento LGPD por subject cru ou payload bruto em logs.
- Cross-tenant por tenant vindo do cliente.
- Usuario externo sem link interno acessando dashboard, billing, admin ou IA.
- Provider role confundida com permissao clinica.
- Email/telefone/nome virando `UserId`.
- Membership ou perfil clinico expostos cedo demais em contrato de auth.

## Proximos passos sem depender do usuario

- Criar contrato de auditoria auth usando `AuthSafeMetadata`.
- Preparar stale claim, membership removida e sessao revogada como cenarios
  negativos executaveis.
- Comecar o esqueleto de provider real escolhido somente depois de decisao de
  custo/credenciais.

## Bloqueios externos

- Escolha final do provider de auth.
- Credenciais, conta e custo.
- Banco/repository real.
- Revisao legal/LGPD e clinica antes de trafego real.
