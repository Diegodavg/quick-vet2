# Post Phase 8 - Auth route guard scaffold

Data: 2026-05-21

## Objetivo

Criar uma fronteira provider-free para proteger rotas scaffold antes de ligar
auth real, banco, storage, WhatsApp, billing, RAG ou IA real.

## Trilha e agentes

- Builder: implementou `evaluateAuthRouteGuard` em `src/modules/auth`.
- Security Reviewer: revisou risco de tenant vindo do cliente, RBAC, dados reais
  e metadata segura.
- Tester: adicionou testes unitarios determinísticos para allow/deny de rotas.

## Entregue

- `src/modules/auth/auth-route-guard.ts`: guard puro para rotas scaffold.
- `src/modules/auth/index.ts`: exportacao publica do guard.
- `tests/unit/auth-route-guard.test.ts`: testes para rota publica sem sessao,
  rota protegida sem sessao, tenant vindo do cliente, RBAC insuficiente, dados
  reais bloqueados, runtime pronto e metadata segura.
- `src/app/security/page.tsx`: status textual atualizado para refletir o guard.
- `docs/architecture/decisions.md`: ADR-0048 registrada.

## Decisao operacional

Rotas publicas podem existir sem sessao, mas nao podem processar dado protegido.
Rotas protegidas exigem sessao server-side. Permissoes exigem tenant resolvido
no servidor. `organizationId` vindo do cliente nunca e autoridade de tenant.

## Validacao executada

- Typecheck.
- Lint.
- Testes unitarios: 370 testes passaram.
- Contrato de UI: 158 assertions passaram.
- Suite estatica completa: passou, com avisos ja conhecidos de tooling
  (`pnpm`/`yarn` ausentes e referencias sensiveis nao bloqueantes).
- Build Next.js: passou.

## Riscos cobertos

- Bypass por `organizationId` em query/body/header.
- Usuario autenticado sem permissao RBAC acessando rota sensivel.
- Dados reais processados enquanto auth runtime readiness bloqueia.
- Metadata de auditoria expondo tenant, rota bruta, contato, token, payload,
  prompt, documento ou pagamento.

## Proximos passos sem depender do usuario

- Criar mapeamento estatico de rotas scaffold para permissoes esperadas.
- Preparar adapters reais de auth como contrato, sem escolher provider ainda.
- Adicionar smoke tests de paginas usando o guard quando houver middleware
  real.

## Bloqueios externos

- Escolha final do provider de auth.
- Credenciais reais e contas.
- Dados reais de usuarios, organizacoes e pacientes.
- Aprovação legal/LGPD e clinica para piloto real.
