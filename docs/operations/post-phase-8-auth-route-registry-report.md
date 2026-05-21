# Post Phase 8 - Auth route registry

Data: 2026-05-21

## Objetivo

Criar um mapa provider-free das rotas scaffold e das permissoes RBAC esperadas,
sem instalar middleware real nem conectar auth provider.

## Trilha e agentes

- Builder: implementou `AUTH_ROUTE_REGISTRY` em `src/modules/auth`.
- Security Reviewer: revisou recomendacoes de permissao, onboarding inicial e
  webhook de provider.
- Tester: adicionou testes unitarios deterministicos para cobertura de rotas,
  permissoes, resumo seguro e avaliacao pelo guard.

## Entregue

- `src/modules/auth/auth-route-registry.ts`: catalogo estatico de rotas,
  surfaces, protecao, sessao humana, assinatura de provider, tenant mapping e
  permissao esperada.
- `src/modules/auth/index.ts`: exportacao publica do registry.
- `tests/unit/auth-route-registry.test.ts`: testes para rotas atuais,
  permissoes sensiveis, resumo seguro, integracao com guard, onboarding sem
  organizacao ativa e webhook sem sessao humana.
- `src/app/security/page.tsx`: status textual atualizado.
- `docs/architecture/decisions.md`: ADR-0049 registrada.

## Decisao operacional

O catalogo separa tres grupos:

- `/`: rota publica comercial, sem dados protegidos.
- `/onboarding`: rota autenticada para primeiro cadastro, sem exigir
  organizacao ativa porque ela cria a primeira organizacao.
- `/api/whatsapp/official/webhook`: transporte de provider, sem sessao humana
  ou RBAC; antes de trafego real exige assinatura/verificacao do provider,
  idempotencia e mapeamento de tenant no servidor.

Dashboard, billing, WhatsApp, simulador, security, admin e APIs demo exigem
tenant server-side e permissao RBAC explicita. O registry declara
`realDataAllowed: false` e `middlewareInstalled: false`.

## Mapa inicial

- `/dashboard`: `organization.read`.
- `/onboarding`: sessao humana, sem organizacao ativa inicial.
- `/billing`: `billing.manage`.
- `/whatsapp`: `whatsapp.configure`.
- `/whatsapp/simulator`: `clinical.triage`.
- `/security`: `audit.read`.
- `/admin`: `admin.manage`.
- `/api/ai/whatsapp-preview`: `clinical.triage`.
- `/api/whatsapp/official/send-test`: `whatsapp.configure`.
- `/api/whatsapp/official/status`: `whatsapp.configure`.
- `/api/whatsapp/official/webhook`: assinatura de provider e tenant mapping.

## Riscos cobertos

- Rotas novas sem permissao declarada.
- Tela sensivel acessada apenas por sessao autenticada, sem RBAC.
- API demo confundida com trafego real.
- Onboarding inicial bloqueado por falta de organizacao ativa.
- Webhook oficial tratado indevidamente como rota de usuario logado.
- Catalogo expondo organizationId, tenant real, contato, token, prompt ou
  payload.

## Proximos passos sem depender do usuario

- Manter checagem estatica que compara rotas do app com `AUTH_ROUTE_REGISTRY`.
- Preparar middleware real somente quando auth provider for escolhido.
- Criar contratos de adapter real de auth sem credenciais.

## Bloqueios externos

- Escolha final de auth provider.
- Credenciais reais.
- Piloto com dados reais.
- Aprovacao legal/LGPD e clinica.
