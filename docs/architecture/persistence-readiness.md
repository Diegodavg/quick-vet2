# Persistence Readiness

## Objetivo

Definir o que precisa estar pronto antes de introduzir persistencia real com Prisma/PostgreSQL no QuickVet Pro.

Nesta fase, persistencia significa desenho de contratos, portas, transacoes e regras de isolamento. Nao significa conectar banco real, criar migrations, armazenar dados reais ou configurar ambiente de producao.

## Estado alvo

O dominio deve conseguir evoluir de fixtures locais para repositories persistentes sem reescrever regras de negocio. Para isso, Fase 1.2 prepara interfaces e invariantes antes do schema fisico.

```text
Use case
  -> Policy/Service de dominio
  -> Safe surface contract
  -> Repository port
  -> Adapter local/in-memory agora
  -> Prisma/Postgres adapter futuro
```

## Entidades candidatas para persistencia

| Entidade | Source of truth futuro | Sensibilidade | Observacoes |
| --- | --- | --- | --- |
| UserProfile | Banco Quick Vet | Pessoal | Nao deve conter senha nem token |
| AuthIdentityLink | Banco Quick Vet + provider | Pessoal/seguranca | Guarda ids externos, nao segredos |
| Organization | Banco Quick Vet | Operacional | Tenant raiz |
| Membership | Banco Quick Vet | Operacional | Base de isolamento multi-tenant |
| ClinicalProfile | Banco Quick Vet | Profissional/sensivel | CRMV/RA/vinculo e status |
| ProfileValidation | Banco Quick Vet | Sensivel | Revisao, status, motivo padronizado |
| AuditEvent | Banco Quick Vet | Sensivel minimizado | Sem payload clinico bruto |
| TrialAccount | Banco Quick Vet | Comercial | 7 dias ou 30 mensagens |
| BillingAccount | Banco Quick Vet + Mercado Pago futuro | Comercial | Sem dados completos de cartao |
| FileMetadata | Banco Quick Vet + storage futuro | Clinico/sensivel | Conteudo fica no storage |
| ConversationMetadata | Banco Quick Vet | Clinico/sensivel | Conteudo bruto exige politica propria |

## Portas de repository recomendadas

### Users

```ts
export interface UserRepository {
  findById(userId: UserId): Promise<UserProfile | null>;
  findByExternalIdentity(provider: AuthProvider, providerSubject: string): Promise<UserProfile | null>;
  upsertFromAuthIdentity(input: UpsertUserFromAuthInput): Promise<UserProfile>;
}
```

### Organizations

```ts
export interface OrganizationRepository {
  createWithOwner(input: CreateOrganizationWithOwnerInput): Promise<CreateOrganizationWithOwnerResult>;
  findByIdForMember(input: FindOrganizationForMemberInput): Promise<Organization | null>;
  listForUser(userId: UserId): Promise<readonly Organization[]>;
}
```

### Memberships

```ts
export interface MembershipRepository {
  findActiveMembership(input: FindMembershipInput): Promise<Membership | null>;
  listForUser(userId: UserId): Promise<readonly Membership[]>;
  changeRole(input: ChangeMembershipRoleInput): Promise<Membership>;
}
```

### Profile validation

```ts
export interface ProfileValidationRepository {
  findCurrentForUser(userId: UserId): Promise<ClinicalProfile | null>;
  submit(input: SubmitProfileValidationInput): Promise<ClinicalProfile>;
  updateStatus(input: UpdateProfileValidationStatusInput): Promise<ClinicalProfile>;
}
```

### Audit

```ts
export interface AuditRepository {
  append(event: SafeAuditEvent): Promise<void>;
  listForOrganization(input: ListAuditEventsInput): Promise<readonly SafeAuditEvent[]>;
}
```

Repository ports must receive safe DTOs only. Before any repository accepts a
payload, the future adapter must validate a safe surface contract with
server-resolved `organizationId`, `correlationId`, no raw content flags and no
provider runtime flags. Internal rich packages from RAG, WhatsApp, files,
billing, support or audit read are not persistence DTOs.

### Trial

```ts
export interface TrialRepository {
  findForOrganization(organizationId: OrganizationId): Promise<TrialState | null>;
  start(input: StartTrialInput): Promise<TrialState>;
  consumeMessage(input: ConsumeTrialMessageInput): Promise<TrialState>;
}
```

Os tipos acima sao contratos conceituais. Threads de implementacao podem ajustar nomes para casar com os tipos reais, preservando as responsabilidades.

## Regras transacionais

| Operacao | Deve ser atomica? | Motivo |
| --- | --- | --- |
| Criar usuario local a partir de identity externa | Sim | Evita sessao apontar para usuario inexistente |
| Criar organizacao + membership owner | Sim | Organizacao nao pode nascer sem owner ativo |
| Alterar role de membership | Sim | Auditoria deve refletir exatamente a mudanca |
| Submeter perfil clinico | Sim | Status e evento auditavel devem andar juntos |
| Iniciar trial da organizacao | Sim | Evita trial duplicado |
| Consumir mensagem de trial | Sim/idempotente | Evita cobranca duplicada por retry |
| Receber webhook de billing futuro | Sim/idempotente | Webhooks podem duplicar ou chegar fora de ordem |

## Chaves e idempotencia

| Fluxo | Chave sugerida | Observacao |
| --- | --- | --- |
| Usuario externo | `provider + providerSubject` | Nao usar email como chave primaria |
| Organizacao | `organizationId` | Slug pode mudar, id nao |
| Membership | `organizationId + userId` | Impede duplicidade ativa |
| Audit event | `correlationId + eventType + actorUserId` quando aplicavel | Evita duplicar evento em retry |
| Trial consume | `organizationId + sourceMessageId` futuro | Necessario para WhatsApp |
| Billing webhook | `providerEventId` futuro | Obrigatorio para Mercado Pago |
| File metadata | `organizationId + fileId` | Impede cross-tenant |

## Campos proibidos em logs comuns

- senha;
- token;
- cookie;
- API key;
- JWT;
- texto clinico bruto;
- audio, imagem, PDF ou exame;
- comprovante institucional;
- dados completos de cartao;
- payload bruto de provider;
- conversa completa de WhatsApp.

## Campos permitidos em audit log minimizado

- ids internos;
- event type;
- severity;
- timestamp;
- correlation id;
- organization id;
- actor user id;
- target user id quando aplicavel;
- status anterior e novo status;
- role anterior e nova role;
- motivo padronizado curto.

## Preparacao para Prisma/Postgres

Antes de criar schema Prisma, confirmar:

1. nomes de status foram normalizados entre docs e tipos;
2. `OrganizationId`, `UserId` e ids principais tem estrategia definida;
3. modelos distinguem identity externa de perfil local;
4. memberships usam constraint unica por `organizationId + userId`;
5. tabelas tenant-scoped sempre carregam `organizationId`;
6. audit events aceitam apenas payload minimizado;
7. profile validation separa dado declarado, status e revisao;
8. trial e billing nao dependem de frontend para liberar acesso;
9. migrations futuras nao incluem dados reais de pacientes;
10. seeds usam somente fixtures falsas;
11. JSON/redacted fields sao alimentados por contratos seguros, nao por payload
    cru ou dumps de provider.

## Estrategia de adapter

### Agora

- local fixtures para auth;
- repositories in-memory ou contratos documentados;
- checagem sem rede e sem segredos;
- testes de policies puras.

### Proximo passo

- in-memory repositories para use cases de onboarding;
- testes unitarios executaveis;
- schema Prisma draft sem conexao obrigatoria;
- seed falsa e pequena;
- ADR para auth provider real.

### Depois

- Postgres local;
- migrations;
- Prisma client isolado em adapter;
- testes de integracao com banco descartavel;
- hardening de tenant isolation.

## Riscos e mitigacoes

| Risco | Mitigacao |
| --- | --- |
| Schema fisico acoplar provider real cedo demais | Modelar `AuthIdentityLink` e manter dominio local |
| Falta de transaction boundary gerar estado quebrado | Definir operacoes atomicas antes de implementar |
| Cross-tenant por ausencia de `organizationId` | Exigir `organizationId` em todas as entidades tenant-scoped |
| Audit log virar dump de payload | Usar `SafeAuditEvent` e lista de campos permitidos |
| Repository persistir pacote interno rico | Exigir safe surface contract antes de qualquer adapter Prisma/in-memory |
| Trial duplicar consumo por retry | Definir chave idempotente desde ja |
| Seed conter dado sensivel real | Usar fixtures falsas e revisar antes de commit |

## Criterios de readiness

Persistencia esta pronta para implementacao quando:

1. portas principais foram definidas;
2. operacoes atomicas foram identificadas;
3. idempotencia dos fluxos criticos foi especificada;
4. campos sensiveis e proibidos foram documentados;
5. source of truth de cada entidade foi definido;
6. adapter local/in-memory pode ser trocado por Prisma sem mudar policies;
7. testes cobrem ao menos user, organization, membership, profile validation e audit minimizado;
8. ADR de provider real esta pendente ou aprovada antes de SDK externo.
