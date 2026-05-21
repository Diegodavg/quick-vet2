# Post Phase 8 - Auth anti-stale access contract

Data: 2026-05-21

## Objetivo

Criar um contrato provider-free para bloquear acesso obsoleto antes de ligar
auth real, banco, middleware, credenciais, custo, dados reais ou producao.

## Trilha e agentes

- Explorer/Security Reviewer: mapeou `auth-policy`, fixtures de sessao local,
  `organization-policy`, memberships e riscos de claims obsoletas.
- Builder: implementou `auth-stale-access-contract` e corrigiu timestamp
  malformado em `auth-policy`.
- Tester: valida typecheck, lint, unit tests, static suite, build e smoke local.

## Entregue

- `src/modules/auth/auth-stale-access-contract.ts`: contrato anti-stale
  provider-free.
- `src/modules/auth/auth-policy.ts`: timestamps malformados agora falham fechado
  antes de tenant, membership ou RBAC.
- `src/modules/auth/types.ts`: novo motivo `malformed_session_timestamp`.
- `src/modules/auth/index.ts`: exports publicos do contrato e helper de
  timestamp.
- `tests/unit/auth-stale-access-contract.test.ts`: cobertura de boundary,
  default bloqueado, estado fresco permitido, sessao revogada, sessao expirada,
  claims stale/client-side/autoritativas, membership removida/suspensa/ausente,
  timestamp malformado, payload inseguro, custo, dados reais e producao.
- `tests/unit/auth-route-guard.test.ts`: rota protegida com timestamp
  malformado nega antes de tenant/membership.
- `docs/architecture/decisions.md`: ADR-0057 registrada.
- Specs e plano de integracao atualizados.

## Decisao operacional

O estado interno atual do Quick Vet vence qualquer cache de sessao, claim de
provider ou dado enviado pelo cliente. Sessao antiga nao pode liberar dashboard,
billing, admin, WhatsApp, arquivos, RAG ou IA clinica quando a membership foi
removida, a sessao foi revogada/expirada, os claims estao obsoletos ou o perfil
clinico/RBAC nao foi recomputado no servidor.

## Guardrails fixados

- Sem SDK, banco, Prisma, rede, middleware, credenciais ou custo.
- Sem dados reais de usuario, tenant, sessao, provider ou clinica.
- Sessao ausente, anonima, revogada, expirada ou malformada bloqueia.
- Revogacao e versao/security stamp precisam ser checadas server-side.
- Claims de provider ou cliente nao autorizam tenant, role, billing, CRMV, RA,
  perfil clinico, WhatsApp ou IA.
- Membership removida, suspensa, convidada, ausente ou desconhecida bloqueia,
  mesmo quando a sessao antiga continha membership ativa.
- RBAC e perfil clinico precisam ser recomputados do estado interno.
- Payload bruto, subject cru, PII, credenciais e dados clinicos sao bloqueados.

## Riscos cobertos

- Sessao antiga mantendo acesso apos remocao de membro.
- Logout/revogacao sem efeito por membership cacheada.
- Claims stale liberando tenant, permissao ou perfil clinico.
- Timestamp malformado passando por comparacao de data.
- Vazamento LGPD em diagnostico de auth.

## Proximos passos sem depender do usuario

- Preparar contrato de append repository para eventos de auditoria, ainda sem
  banco real.
- Expandir cenarios de dominio para refletir anti-stale em WhatsApp e billing.
- Manter provider real bloqueado ate decisao de custo, credenciais e revisao
  LGPD.

## Bloqueios externos

- Provider real de auth e credenciais.
- Banco/repository real.
- Politica final de retencao, DPA/LGPD e revisao legal.
