# Post Phase 8 - Auth runtime readiness

Data: 2026-05-21

## Objetivo

Criar um contrato provider-free para fechar a fronteira de auth/RBAC/tenant
runtime antes de qualquer usuario, organizacao, documento, conversa, billing ou
dado clinico real.

## Trilha e agentes

- Builder: implementou contrato local em `src/modules/auth`.
- Security Reviewer: revisou riscos de auth, tenant, LGPD, perfil clinico e
  cross-tenant em paralelo.
- Tester: adicionou testes unitarios determinísticos.

## Entregue

- `src/modules/auth/auth-runtime-readiness.ts`: contrato deterministico de
  prontidao de auth/RBAC/tenant runtime.
- `src/modules/auth/index.ts`: exportacao publica do contrato.
- `tests/unit/auth-runtime-readiness.test.ts`: testes para provider-free,
  bloqueio de auth local em producao, vencimento de sessao fail-closed, tenant
  server-side, RBAC/perfil clinico, logs sensiveis, dados reais e safe summary.
- `src/app/security/page.tsx`: status textual atualizado para refletir o novo
  contrato local.
- `docs/architecture/decisions.md`: ADR-0047 registrada.

## Decisao operacional

A base local pode continuar evoluindo. Dados reais seguem bloqueados ate haver
auth real, sessao server-side, tenant resolvido no servidor, membership ativo,
RBAC por permissao, perfil clinico validado e auditoria metadata-only.

## Validacao executada

- Typecheck.
- Lint.
- Testes unitarios: 361 testes passaram.
- Contrato de UI: 158 assertions passaram.
- Suite estatica completa: passou, com avisos ja conhecidos de tooling
  (`pnpm`/`yarn` ausentes e referencias sensiveis nao bloqueantes).
- Build Next.js: passou.

## Riscos cobertos

- Sessao valida usada como autorizacao clinica.
- Papel de organizacao confundido com CRMV, estudante ou atendente validado.
- `local_dev` habilitado em runtime de producao.
- Sessao com vencimento ausente, expirado, revogado ou malformado.
- Leitura, escrita ou RAG cross-tenant.
- Suporte/admin sem escopo por tenant, justificativa e auditoria.
- Logs com texto clinico bruto, telefone, documento, pagamento, token, prompt
  ou payload de provider.

## Proximos passos sem depender do usuario

- Transformar esse contrato em middleware/guard local de rotas scaffold.
- Criar contratos de adapter real para Clerk/Supabase/Auth.js sem escolher
  provider ainda.
- Preparar testes de rota para app, arquivos, billing, admin, RAG e WhatsApp
  exigirem tenant server-side.

## Bloqueios externos

- Escolha final de provider de auth.
- Credenciais e conta real de auth.
- Piloto com usuarios/dados reais.
- Aprovacao legal/LGPD e clinica para operacao real.
