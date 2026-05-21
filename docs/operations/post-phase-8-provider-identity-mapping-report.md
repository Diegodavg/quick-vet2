# Post Phase 8 - Provider identity mapping

Data: 2026-05-21

## Objetivo

Criar um contrato provider-free para transformar uma identidade externa de
Clerk, Supabase Auth ou Auth.js em apenas um candidato seguro de identidade
interna do Quick Vet, sem autenticar usuario real e sem usar SDK, banco, rede,
credenciais, middleware, custo ou dados reais.

## Trilha e agentes

- Explorer/Security Reviewer: revisou invariantes de LGPD, RBAC, tenant e
  perfil clinico no caminho provider -> identidade interna.
- Builder: implementou `provider-identity-mapping` como contrato deterministico.
- Tester: validou typecheck e suite unitaria durante o marco.

## Entregue

- `src/modules/auth/provider-identity-mapping.ts`: contrato provider-free de
  candidato de identidade interna.
- `src/modules/auth/index.ts`: exports publicos do contrato.
- `tests/unit/provider-identity-mapping.test.ts`: testes de boundary, subject
  confiavel, link interno, tenant/RBAC, metadata editavel, perfil clinico,
  custo/credenciais e payload bruto.
- `docs/architecture/decisions.md`: ADR-0053 registrada.
- `specs/features/auth.md`: spec atualizada com regra provider -> identidade
  interna.
- `specs/acceptance/auth-acceptance.md`: criterios de aceite atualizados.
- `tests/integration/auth-organization-boundaries.test-plan.md`: plano de
  integracao atualizado para provider identity mapping.

## Decisao operacional

O provider externo nunca vira autoridade final. Ele pode fornecer um subject
estavel verificado no servidor, mas a identidade interna, tenant, membership,
RBAC, billing e perfil clinico pertencem ao dominio Quick Vet.

Mesmo quando o contrato gera candidato, ele nao autentica usuario real e nao
libera producao. Isso fica bloqueado ate existir repository real, provider
escolhido, credenciais, aprovacao de custo, LGPD e testes de integracao.

## Guardrails fixados

- `local_dev` e `unknown` falham fechado neste contrato.
- Subject vindo do cliente ou metadata editavel e bloqueado.
- Email, telefone e nome nao viram `UserId`.
- Role de provider nao concede CRMV, RA, vinculo institucional nem acesso
  clinico.
- Tenant ativo precisa vir de resolucao server-side e membership interna.
- Safe summary nao inclui subject cru, token, cookie, email, telefone, payload,
  CRMV, RA ou texto clinico.
- `canAuthenticateUser`, `canUseRealData` e `productionAllowed` permanecem
  `false`.

## Riscos cobertos

- Login real confundido com permissao clinica.
- Provider role ou metadata editavel liberando dashboard, admin, billing ou IA.
- Tenant vindo de cliente ou claim externa sem membership interna.
- Subject externo, email, telefone, token ou cookie vazando em logs.
- Falha de mapping caindo para fixture local.

## Proximos passos sem depender do usuario

- Criar safe metadata especifica para eventos de auth.
- Criar contrato de repository provider-free para link provider subject ->
  usuario interno.
- Preparar testes negativos de stale claim, link ausente e membership removida.

## Bloqueios externos

- Escolha final do auth provider.
- Credenciais reais e aprovacao de custo.
- Banco/repository real.
- Revisao legal/LGPD e clinica antes de trafego real.
