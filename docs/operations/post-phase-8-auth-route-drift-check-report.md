# Post Phase 8 - Auth route drift check

Data: 2026-05-21

## Objetivo

Impedir que rotas reais do app Next.js sejam criadas sem entrada correspondente
em `AUTH_ROUTE_REGISTRY`.

## Trilha e agentes

- Explorer: mapeia rotas reais, exclusoes e riscos de drift.
- Builder: implementou a checagem estatica e wiring na suite.
- Tester: valida execucao local, suite estatica, typecheck, lint, unidade,
  build e smoke da tela de seguranca.

## Entregue

- `scripts/check-auth-route-registry.mjs`: descobre arquivos `page.*` e
  `route.*` suportados em `src/app` e compara com o registry.
- `tests/static/auth-route-registry-expected.json`: contrato esperado de rotas,
  excecoes, escopo provider-free e must-not.
- `package.json`: script `check:auth-routes`.
- `scripts/check-static-suite.mjs`: check ligado na suite agregada.
- `tests/static/checks-manifest.json`: manifest atualizado.
- `docs/architecture/decisions.md`: ADR-0050 registrada.

## Regras fixadas

- Componentes, layouts, CSS, README, metadata tecnica e arquivos internos nao
  viram rota.
- Rotas `page.tsx` precisam estar no registry como `landing`, `app_page` ou
  `admin_page`.
- Rotas `route.ts` precisam estar no registry como `demo_api` ou
  `provider_webhook`.
- `/onboarding` continua autenticado, mas sem exigir organizacao ativa inicial.
- `/api/whatsapp/official/webhook` continua fora de sessao humana/RBAC e exige
  contrato futuro de assinatura/verificacao do provider e tenant mapping.

## Riscos cobertos

- Tela ou API nova sem permissao declarada.
- Drift entre UI, APIs demo, registry e futuro middleware real.
- Webhook oficial tratado como rota de usuario logado.
- Onboarding inicial bloqueado por regra de tenant indevida.
- Confusao entre contrato provider-free e protecao runtime real.

## Proximos passos sem depender do usuario

- Criar contrato de adapter real de auth sem credenciais.
- Preparar matriz de provider auth para Clerk, Supabase Auth e Auth.js.
- Manter middleware real bloqueado ate escolha de provider e credenciais.

## Bloqueios externos

- Escolha final do auth provider.
- Credenciais e custo de provider.
- Piloto com dados reais.
- Aprovacao legal/LGPD e clinica.
