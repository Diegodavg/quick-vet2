# Post Phase 8 - Auth provider selection

Data: 2026-05-21

## Objetivo

Criar o seletor provider-free de autenticacao para decidir entre adapter local
de desenvolvimento e placeholders fail-closed de providers reais, sem ativar
SDK, middleware, credenciais, custo, banco, rede ou dados reais.

## Trilha e agentes

- Explorer: mapeou `local-auth-guard`, `LocalAuthAdapter`,
  `provider-adapter` e o contrato real de auth.
- Security Reviewer: revisou riscos de fallback indevido, LGPD, RBAC e tenant
  isolation.
- Builder: implementou `auth-provider-selection` e testes unitarios.
- Tester: valida typecheck, lint, unit tests, static suite, build e smoke local.

## Entregue

- `src/modules/auth/auth-provider-selection.ts`: seletor provider-free,
  boundary declarativa e `UnavailableRealAuthAdapter`.
- `src/modules/auth/index.ts`: exports publicos do seletor.
- `tests/unit/auth-provider-selection.test.ts`: testes para local permitido,
  local bloqueado, providers reais indisponiveis, contrato divergente e
  provider desconhecido.
- `docs/architecture/decisions.md`: ADR-0052 registrada.

## Decisao operacional

`local_dev` continua permitido apenas para desenvolvimento/teste com opt-in
explicito e guard aprovado. Clerk, Supabase Auth e Auth.js ficam representados
por adapter indisponivel e fail-closed ate existir escolha final de provider,
aprovacao de custo, credenciais, middleware, revisao LGPD e testes de
integracao.

Nao existe fallback de provider real para fixture local.

## Guardrails fixados

- O seletor nao instala nem importa SDK real de auth.
- O seletor nao chama rede, banco, storage, Mercado Pago, WhatsApp, OpenAI ou
  provider externo.
- Provider real indisponivel retorna erro seguro, nao sessao falsa.
- Provider desconhecido ou contrato divergente bloqueia selecao.
- Erros nao ecoam session id, token, cookie, payload bruto, CRMV, RA, email,
  telefone ou dados clinicos.
- `canUseRealData`, `productionAllowed`, `middlewareInstalled` e
  `realSdkInstalled` permanecem `false`.

## Riscos cobertos

- Auth real ausente autenticando usuario por fixture local.
- Falha de provider real abrindo acesso a dashboard, billing, admin ou historico.
- Confusao entre demo local e operacao comercial.
- Logs com identificadores sensiveis de sessao/provider.
- Tenant/RBAC futuro acoplado a metadado editavel pelo usuario.

## Proximos passos sem depender do usuario

- Criar mapeamento seguro de identidade de provider para identidade interna.
- Criar safe metadata especifica para eventos de auth.
- Preparar testes de tenant/RBAC para quando o provider real for escolhido.

## Bloqueios externos

- Escolha final do auth provider.
- Aprovacao de custo/conta.
- Credenciais reais.
- Revisao legal/LGPD e clinica antes de trafego real.
