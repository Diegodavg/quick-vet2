# Post Phase 8 - Auth audit event contract

Data: 2026-05-21

## Objetivo

Criar um contrato provider-free para transformar eventos de autenticacao em
candidatos de auditoria append-only, usando `AuthSafeMetadata` e
`AuditSafeMetadata`, sem ativar SDK, banco, middleware, rede, credenciais,
custo, dados reais ou trafego de producao.

## Trilha e agentes

- Explorer/Security Reviewer: mapeou `AuthSafeMetadata`, `audit-policy`,
  eventos `auth.*` e riscos de LGPD, tenant e autoridade clinica.
- Builder: implementou `auth-audit-event-contract` e testes unitarios.
- Tester: valida typecheck, lint, unit tests, static suite, build e smoke local.

## Entregue

- `src/modules/auth/auth-audit-event-contract.ts`: contrato provider-free de
  auditoria de auth.
- `src/modules/auth/index.ts`: exports publicos do contrato.
- `tests/unit/auth-audit-event-contract.test.ts`: cobertura de boundary,
  provider callback pre-tenant, logout tenant-scoped, tenant ausente, payload
  inseguro, metadata desconhecida e custo/dados reais/producao.
- `docs/architecture/decisions.md`: ADR-0056 registrada.
- `specs/features/auth.md`: spec atualizada com auditoria de auth.
- `specs/acceptance/auth-acceptance.md`: criterios de aceite adicionados.
- `tests/integration/auth-organization-boundaries.test-plan.md`: boundary e
  casos de integracao adicionados.

## Decisao operacional

Eventos de auth podem gerar candidatos de auditoria somente quando a metadata
passa por `AuthSafeMetadata`, e apenas um subconjunto seguro e mapeado entra em
`AuditSafeMetadata`: reason code, outcome, provider seguro, route family,
permissao e target family.

O contrato nao persiste evento e nao executa provider real. Ele apenas prepara
a decisao append-only para o repository futuro.

## Guardrails fixados

- Sem SDK, banco, Prisma, rede, storage, middleware, credenciais ou custo.
- Sem dados reais de usuario, organizacao, sessao, provider ou clinica.
- Subject cru, session id, identity id, claims, payload bruto, token, cookie,
  email, telefone, CRMV, RA, mensagens, exames, PDFs, imagens e prompts sao
  bloqueados antes da auditoria.
- Metadata desconhecida ou nao minimizada bloqueia evento.
- `auth.logout` exige tenant server-side quando tenant-scoped.
- Eventos globais pre-tenant nao podem revelar existencia de usuario,
  organizacao ou payload de provider.
- Custo, credenciais, dados reais ou producao exigem pergunta ao usuario.

## Riscos cobertos

- Auditoria virando armazenamento duravel de PII ou segredos.
- Provider callback expondo subject, claims ou sessao.
- Logout ou evento tenant-scoped usando tenant vindo do cliente.
- Role, claim ou metadata editavel confundida com permissao clinica.
- Provider indisponivel gerando evento de sucesso falso.

## Proximos passos sem depender do usuario

- Preparar cenarios negativos executaveis de stale claim, sessao revogada e
  membership removida.
- Criar contrato de repository/endpoint para append futuro de eventos de auth
  somente depois de adapter seguro.
- Manter provider real bloqueado ate decisao de custo, credenciais e revisao
  LGPD.

## Bloqueios externos

- Escolha e credenciais do provider de auth.
- Banco/repository real de auditoria.
- Politica final de retencao e DPA/LGPD.
- Revisao clinica/legal antes de trafego real.
