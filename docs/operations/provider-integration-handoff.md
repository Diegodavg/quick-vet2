# Provider Integration Handoff

PROVIDER_INTEGRATION_HANDOFF_V1

Date: 2026-05-21

## Purpose

This handoff turns the remaining external integrations into explicit gates. The
project can continue with local contracts, fake adapters, tests, docs, and UI
preparation without cost. Anything that creates cost, production traffic,
credential entry, legal obligation, or live clinical AI requires user
confirmation at that moment.

## Operating Rule

Do local no-cost work by default. Ask before cost, production activation,
credential entry, domain purchase, paid plan, real provider traffic, or
clinical/legal approval.

## Provider Matrix

Provider codes: whatsapp_official, mercado_pago, openai, postgres_prisma,
object_storage, auth_provider, deployment_domain, clinical_legal.

| Provider area | Current local status | Can do now | Must ask before |
| --- | --- | --- | --- |
| WhatsApp Business Platform | CAN_DO_NOW_NO_COST | Prepare webhook contracts, env names, signature plan, local mocks, official provider docs and test plans. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS |
| Mercado Pago | CAN_DO_NOW_NO_COST | Prepare subscription state machine, webhook contracts, idempotency, billing UI states and fake payment fixtures. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS |
| OpenAI | CAN_DO_NOW_NO_COST | Prepare AI provider port, prompt contracts, eval harness shape, RAG source policy and no-key local fakes. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS, BLOCKED_UNTIL_APPROVAL |
| PostgreSQL and Prisma | CAN_DO_NOW_NO_COST | Prepare schema review, migrations plan, fake repository boundaries and local test database instructions. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS |
| Storage | CAN_DO_NOW_NO_COST | Prepare object model, retention policy, malware-scan plan, redaction rules and fake storage boundaries. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS |
| Auth | CAN_DO_NOW_NO_COST | Prepare provider adapter interface, RBAC rules, production guard and user/profile validation contracts. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS |
| Deploy | CAN_DO_NOW_NO_COST | Prepare build, env var checklist, release checklist, rollback plan and preview deployment notes. | ASK_BEFORE_COST, ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_CREDENTIALS |
| Clinical and legal approval | CAN_DO_NOW_NO_COST | Prepare review packets, disclaimers, risk register, safety test suite and approval checklist. | ASK_BEFORE_PRODUCTION, BLOCKED_UNTIL_APPROVAL |

## Handoff Gates

### Gate A - No-Cost Local Preparation

Allowed:

- local code contracts;
- provider-free fakes;
- unit tests;
- static checks;
- docs and specs;
- env example names without values;
- local build and lint;
- no-cost browser checks.

Not allowed in this gate:

- real credentials;
- paid provider setup;
- production traffic;
- real patient or tutor data;
- live clinical AI answers;
- claims of go-live approval.

### Gate B - Credential Entry

Before entering any real credential, ask the user. Credentials must go into a
secret manager, encrypted connector flow, deployment environment, or local
ignored env file. Never store plaintext secrets in the repository.

### Gate C - Cost-Bearing Activation

Before any paid plan, paid API use, phone number activation, domain purchase,
storage bucket cost, hosted database, paid AI call, or payment provider
production mode, ask the user.

### Gate D - Production Traffic

Before routing real WhatsApp users, real payment events, real clinical files,
real AI calls, or public web traffic, ask the user and confirm the release
checklist is green.

### Gate E - Clinical And Legal Approval

Before live clinical AI, prescriptions-adjacent content, production RAG, user
uploads of clinical documents, or professional-facing claims, ask for clinical
and legal approval. The system must not claim diagnosis, autonomous
prescription, emergency care replacement, or legal compliance approval without
review.

## Provider-Specific Next Local Work

1. WhatsApp Business Platform: create provider port interfaces and local webhook
   fixtures.
   - Current handoff runbook: `docs/operations/whatsapp-official-go-live-runbook.md`.
2. Mercado Pago: create billing provider port interfaces and fake webhook
   receipts.
3. OpenAI/RAG: create LLM and embeddings provider port interfaces with no-key
   fake providers.
4. PostgreSQL/Prisma: create repository interfaces that consume safe-surface
   readiness manifests.
5. Storage: create storage provider port interfaces and fake quarantine
   lifecycle.
6. Auth: create auth provider port interfaces and production guard checks.
7. Deploy: create env var manifest and release checklist.
8. Clinical/legal: create approval packet and launch blocker checklist.
