# Post Phase 8 - Auth safe metadata

Data: 2026-05-21

## Objetivo

Criar um perfil central de metadados seguros para eventos de autenticacao,
bloqueando PII, segredos, payload bruto, subject externo, session id, tenant cru
e qualquer dado clinico.

## Trilha e agentes

- Explorer/Security Reviewer: revisou o helper central de safe metadata,
  route guard, provider selection e provider identity mapping.
- Builder: implementou `auth-safe-metadata` e conectou os contratos de auth ao
  perfil central.
- Tester: validou typecheck e suite unitaria durante o marco.

## Entregue

- `src/modules/auth/auth-safe-metadata.ts`: allow-list auth, boundary
  provider-free, redaction, create e merge.
- `src/modules/auth/auth-route-guard.ts`: metadata do route guard agora usa o
  perfil central de auth.
- `src/modules/auth/auth-provider-selection.ts`: selecao de provider agora
  emite `auditSafeMetadata`.
- `src/modules/auth/provider-identity-mapping.ts`: mapping de identidade agora
  emite `auditSafeMetadata`.
- `tests/unit/auth-safe-metadata.test.ts`: cobertura de allow-list, proibidos,
  URL/token/signature, merge e boundary.
- Testes existentes de route guard, provider selection e identity mapping foram
  atualizados para verificar o novo perfil.
- `docs/architecture/decisions.md`: ADR-0054 registrada.

## Decisao operacional

Eventos de auth devem registrar apenas estado operacional: codigos, contagens,
booleans e enums seguros. Nao devem carregar subject cru, session id, token,
cookie, email, telefone, display name, CRMV, RA, tenant cru, claims, payload
bruto ou texto clinico.

## Guardrails fixados

- Helper provider-free: sem SDK, banco, rede, credenciais, middleware ou dados
  reais.
- `providerSubject`, `subject`, `sessionId`, `identityId`, `claims`,
  `userMetadata`, `email`, `phone`, `displayName`, `authorization`, `cookie`,
  `crmv`, `rawProviderPayload` e `clinicalNarrative` sao removidos.
- Valores de URL, bearer token e assinatura sao redigidos mesmo quando aparecem
  em chave permitida.
- Route guard nao inclui id de rota nem id de organizacao.
- Provider selection e identity mapping nao autenticam usuario real e nao
  liberam dados reais.

## Riscos cobertos

- Vazamento LGPD por logs de auth.
- Claims ou metadata editavel aparecendo em auditoria.
- Session id, token ou cookie persistidos em eventos.
- Role de provider confundida com autoridade clinica.
- Tenant cru ou identificador externo exposto em safe summary.

## Proximos passos sem depender do usuario

- Criar contrato provider-free de repository para link provider subject ->
  usuario interno.
- Preparar eventos de auditoria auth usando `AuthSafeMetadata`.
- Amarrar testes negativos de stale claim, membership removida e provider
  indisponivel.

## Bloqueios externos

- Provider final de auth.
- Credenciais e custo.
- Banco/repository real.
- Revisao legal/LGPD e clinica antes de trafego real.
