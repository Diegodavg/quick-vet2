# Feature Spec - Provider Integration Handoff

PROVIDER_INTEGRATION_HANDOFF_SPEC_V1

## Intent

Define how QuickVet Pro moves from local provider-free contracts to real
providers without hiding cost, production, credential, privacy, clinical or
legal decisions inside implementation work.

## Categories

### No-Cost Local Work

Status: no-cost local work.

Allowed without asking:

- contracts;
- fake adapters;
- local tests;
- static checks;
- documentation;
- acceptance specs;
- env var names without secret values;
- local build and lint;
- local UI preparation.

### Cost-Bearing Work

Status: cost-bearing work.

Must ask before:

- paid provider plans;
- paid API calls;
- paid AI usage;
- paid cloud database/storage/queue;
- domain purchase;
- WhatsApp phone number activation;
- Mercado Pago production processing;
- public production deploy.

### Production Activation

Status: production activation.

Must ask before:

- public user traffic;
- real WhatsApp messages;
- real payment events;
- real clinical files;
- live AI model calls;
- production database writes;
- production storage writes;
- production DNS or deployment changes.

### Credential Handoff

Status: credential handoff.

Must ask before credential entry. Credentials must not be stored in the
repository. Approved destinations are secret manager, encrypted connector,
deployment environment variables, or ignored local env files.

### Clinical/Legal Approval

Status: clinical/legal approval.

Must ask before live clinical AI, production RAG, real clinical uploads,
medication workflows, clinical claims, legal/privacy claims, or any relaxation
of clinical safety boundaries.

## Providers Covered

- WhatsApp Business Platform.
- Mercado Pago.
- OpenAI or selected AI provider.
- PostgreSQL/Prisma.
- Object storage.
- Auth provider.
- Deploy/domain provider.
- Clinical/legal review.

## Non-Goals

- No real provider integration in this spec.
- No credentials.
- No paid activation.
- No production traffic.
- No legal or clinical approval claim.
- No replacement for provider-specific implementation specs.

## Done Criteria

- Provider matrix exists.
- Cost approval gates exist.
- Static check validates handoff artifacts.
- Every provider has a no-cost local lane and a stop point.
- The repository has no plaintext secrets.
