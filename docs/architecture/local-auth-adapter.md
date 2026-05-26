# Local Auth Adapter

## Objetivo

Definir a fronteira tecnica do adapter local/mock de autenticacao do QuickVet Pro. O adapter deve permitir desenvolvimento, testes e validacao de regras de dominio sem integrar provider real de auth nesta fase.

O adapter local nao e uma solucao de autenticacao de producao. Ele e uma ferramenta controlada para simular sessoes, usuarios, organizacoes, memberships e perfis clinicos falsos enquanto o dominio do produto amadurece.

## Por que nao integrar provider real agora

1. A recomendacao de Clerk ainda e provisoria e precisa de ADR final antes de SDK real.
2. O dominio de organizacoes, validacao clinica, trial, billing e auditoria deve continuar local e provider-neutral.
3. SDKs reais exigem variaveis, segredos, callback URLs, ambiente e decisoes operacionais que ainda nao pertencem a Fase 1.2.
4. Testes de policy, tenant isolation e seguranca clinica precisam rodar sem rede e sem credenciais.
5. Integrar cedo demais pode espalhar conceitos do provider por modulos clinicos, billing, files ou audit.
6. O produto ainda precisa normalizar contratos de persistencia antes de decidir como sincronizar usuarios e organizacoes externas.

## Fronteira do adapter

```text
Request local/test
  -> LocalAuthProviderAdapter
  -> AuthSession normalizada
  -> decideAuthAccess
  -> SessionPrincipal
  -> Organization/User/Profile policies
  -> Audit event minimizado quando necessario
```

O adapter traduz uma fonte de sessao local em contratos internos. Nenhum modulo de dominio deve conhecer o formato interno de Clerk, Supabase Auth, Auth.js ou qualquer provider futuro.

## Entradas permitidas

- contexto de request de desenvolvimento ou teste;
- identificador de fixture local;
- relogio controlado pelo servidor/teste;
- active organization falso;
- override de status de sessao para cenarios negativos;
- correlation id gerado pelo sistema.

## Saidas obrigatorias

- `AuthSession` normalizada;
- `AuthenticatedIdentity` com provider `local_dev`;
- lista de memberships falsas e coerentes;
- `ClinicalProfile` falso com status explicito;
- erro normalizado quando a sessao for ausente, expirada, revogada ou invalida;
- metadados de auditoria minimizados quando a tentativa for sensivel.

## Interface conceitual

```ts
export interface AuthProviderAdapter {
  readonly provider: AuthProvider;
  getSession(context: AuthProviderRequestContext): Promise<AuthSessionResult>;
  requireUser(context: AuthProviderRequestContext): Promise<SessionPrincipal>;
  signOut(context: AuthProviderRequestContext): Promise<AuthSignOutResult>;
}
```

Tipos auxiliares esperados:

```ts
export interface AuthProviderRequestContext {
  readonly now: ISODateTimeString;
  readonly correlationId?: string;
  readonly localFixtureKey?: string;
  readonly requiredOrganizationId?: OrganizationId;
}

export type AuthSessionResult =
  | { readonly ok: true; readonly session: AuthSession }
  | { readonly ok: false; readonly error: NormalizedAuthError };

export interface NormalizedAuthError {
  readonly code: AuthFailureReason;
  readonly message: string;
  readonly safeToShow: boolean;
  readonly auditEventType?: string;
}
```

Esta interface e conceitual para a Fase 1.2. A thread de implementacao pode ajustar nomes para casar com os tipos existentes, desde que preserve a fronteira.

## Fixtures locais

As fixtures devem ser pequenas, falsas e deterministicas.

| Fixture | Objetivo | Resultado esperado |
| --- | --- | --- |
| `owner_vet_approved` | Usuario owner com perfil veterinario aprovado | Pode acessar area administrativa e recursos clinicos futuros, sujeito a trial/billing |
| `vet_pending` | Veterinario com CRMV declarado e validacao pendente | Acesso clinico avancado limitado |
| `student_pending` | Estudante em modo educacional | Sem recomendacao clinica autonoma |
| `attendant_active` | Atendente vinculado a organizacao | Triagem operacional e encaminhamento |
| `viewer` | Membro de leitura | Sem acoes sensiveis |
| `expired_session` | Sessao expirada | Requer login novamente |
| `revoked_session` | Sessao revogada | Requer login novamente |
| `cross_tenant_member` | Membro de outra organizacao | Bloqueio sem revelar recurso |

## Dados proibidos em fixtures

- nomes de pacientes ou tutores reais;
- CRMV real sem autorizacao;
- email pessoal real;
- telefone real;
- texto clinico bruto;
- arquivos, laudos, PDFs, imagens ou audios reais;
- tokens, cookies, API keys ou segredos;
- dados de pagamento.

## Regras de seguranca

1. Adapter `local_dev` so pode rodar em desenvolvimento ou teste.
2. Ambiente de producao deve falhar se tentar usar `local_dev`.
3. Erros devem ser normalizados e seguros para log.
4. Logs nao devem conter provider payload, cookie, token, email completo, comprovante ou dado clinico.
5. Sessao local nao deve pular `decideAuthAccess`.
6. Sessao local nao deve aprovar perfil clinico automaticamente.
7. Active organization do adapter nao substitui membership local.
8. Recurso tenant-scoped sempre exige `organizationId` e membership ativa.

## Responsabilidades do adapter

O adapter pode:

- simular sessao autenticada;
- simular sessao expirada, revogada ou ausente;
- retornar principal normalizado;
- fornecer memberships falsas para testes;
- fornecer profile validation status falso e explicito;
- ajudar telas locais a renderizar estados de onboarding, dashboard e admin.

O adapter nao pode:

- validar CRMV, RA ou vinculo institucional como se fosse real;
- conceder acesso clinico completo sem policy;
- armazenar dados reais;
- assinar JWT de producao;
- chamar SDK externo;
- criar usuario real em provider externo;
- substituir billing, trial, compliance ou auditoria.

## Relacao com policies existentes

O adapter deve alimentar os contratos existentes, nao duplicar regras:

- `AuthSession` e `SessionPrincipal` ficam no modulo `auth`;
- membership e permissoes ficam no modulo `organizations`;
- clinical profile e validation status ficam no modulo `users`;
- decisao de acesso clinico deve passar por access policy e compliance futuro;
- trial e billing continuam fora do adapter.

## Eventos de auditoria

Eventos possiveis:

- `auth.local_session_created`;
- `auth.local_session_required_failed`;
- `auth.local_fixture_missing`;
- `auth.local_adapter_blocked_in_production`;
- `access.denied_cross_tenant`;
- `access.denied_profile`.

Payload permitido:

- `actorUserId`, quando existir;
- `organizationId`, quando existir;
- `eventType`;
- `severity`;
- `correlationId`;
- `fixtureKey`, somente se for identificador falso e nao sensivel;
- `reason`.

Payload proibido:

- token;
- cookie;
- provider raw payload;
- senha;
- email completo;
- telefone;
- comprovante;
- texto clinico;
- documento ou arquivo.

## Criterios de validacao

1. Tests conseguem criar sessao local valida sem rede.
2. Tests conseguem simular sessao ausente, expirada e revogada.
3. Cross-tenant continua bloqueado.
4. Perfil pendente, estudante e atendente continuam limitados.
5. Nenhum SDK real de auth e necessario para rodar a checagem local.
6. Adapter local e bloqueado para producao.
7. Logs e erros sao seguros.

## Caminho futuro para provider real

Quando o provider real for aprovado por ADR:

1. criar novo adapter, por exemplo `ClerkAuthProviderAdapter`;
2. manter a mesma saida `AuthSession`;
3. mapear `externalAuthUserId` e, se necessario, `externalAuthOrganizationId`;
4. persistir usuario local e memberships locais como source of truth do dominio;
5. manter testes do adapter local como base de regressao;
6. adicionar testes especificos do provider com mocks de boundary, sem segredos reais.
