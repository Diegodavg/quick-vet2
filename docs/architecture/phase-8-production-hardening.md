# Phase 8 Production Hardening Architecture

Date: 2026-05-19
Owner: F8-D Security/Clinical Safety Reviewer
Status: provider-free production hardening architecture; documentation only.

## Purpose

This document defines the Phase 8 production hardening posture for QuickVet Pro before any real production provider or real clinical data is connected.

Phase 8 is a release gate. It consolidates security, LGPD, clinical safety, tenant isolation, billing gates, WhatsApp/media/PDF handling, RAG/citation integrity, observability, incident response, rollback and backup requirements from earlier phases.

It must not connect real providers, APIs, databases, queues, storage, Mercado Pago, WhatsApp, LLMs, embeddings, vector DBs or observability sinks.

## Scope

In scope:

- sensitive data classification and minimization;
- prompt, log, audit and observability safety;
- output safety and clinical compliance gates;
- emergency referral behavior;
- medication safety boundaries;
- tenant isolation and support/admin controls;
- billing/trial production gates;
- WhatsApp, media, audio, image and PDF hardening;
- RAG source policy and citation verification;
- incident response, rollback, backups and restore;
- provider-free test expectations;
- external production blockers.

Out of scope:

- live provider integration;
- provider SDK installation;
- production database, queue, storage or observability setup;
- real AI or RAG execution;
- real WhatsApp or Mercado Pago webhooks;
- real support desk tooling;
- processing of real clinical, tutor, animal, payment or document data;
- final legal opinion or veterinary medical protocol.

## Design Posture

Production hardening is a chain of independent controls. Failure in any high-risk control must fail closed.

```text
verified intake
  -> correlation id
  -> tenant and actor resolution
  -> consent and purpose gate
  -> profile and clinical authority gate
  -> billing/trial commercial gate for non-emergency work
  -> emergency and clinical risk classifier
  -> source/file/provider authorization
  -> AI/RAG/tool route decision
  -> compliance and output safety gate
  -> redacted audit/log/observability event
  -> user-facing response, denial or safe fallback
```

No user input, client field, provider payload, file text, PDF content, RAG snippet, prompt or model output can grant tenant scope, clinical authority, payment status, support scope or audit permission.

## Production Readiness Gates

| Gate | Required Before Production | Fail-Closed Behavior |
| --- | --- | --- |
| Tenant scope | Server-derived tenant for every private read/write/retrieval/export/job. | Deny or return safe emergency-only referral when applicable. |
| Clinical authority | Trusted profile type and validation status for clinical mode. | Downgrade to education/triage or deny. |
| Commercial status | Trusted trial/subscription state for non-emergency clinical work. | Block non-emergency clinical flow; keep billing recovery and emergency referral. |
| Sensitive data minimization | Allow-list validator for logs, audit, queues, support and observability. | Reject event or strip forbidden fields before persistence. |
| Tenant hash salt readiness | Server-side salt material with reviewed owner, version and rotation policy for every tenant-scoped hash surface. | Deny production hashing when salt is placeholder, unmanaged, short or rotation-due. |
| Output safety | Compliance/Safety veto for every clinical response. | Block, downgrade or require rewrite. |
| RAG citation integrity | Citations verified against retrieved source records. | Block citation or declare no reliable source. |
| Provider authenticity | Future provider-specific signature/replay verification. | Reject before processing. |
| Support access | Active support grant with tenant, reason, scope and expiry. | Deny before tenant data load. |
| Incident response | Owners, severity, communication and rollback runbook. | No production launch. |
| External sign-off | Legal/DPA/DPO/clinical/security approvals. | No production launch. |

## Sensitive Data Architecture

Sensitive data families:

| Family | Examples | Production Rule |
| --- | --- | --- |
| Identity | name, email, phone, CRMV, RA, document numbers | Store only when needed; mask in logs and support projections. |
| Tenant | organization, members, roles, channel settings | Server-derived scope; never client-authoritative. |
| Clinical text | symptoms, triage, history, model answer | No raw logs, audit, traces or support search by default. |
| Media and files | images, audio, PDFs, exams, laudos | Private storage; no public URLs; scan/type/size gates; retention controls. |
| AI artifacts | prompts, model drafts, tool traces, retrieved chunks | Forbidden in logs/audit by default; transient only when approved. |
| RAG derivatives | chunks, embeddings, summaries, citations | Tenant-scoped; delete with source; never cross-tenant. |
| Billing | subscription status, provider event refs | No card, payer document, raw webhook or payment method data. |
| Audit/support | access events, support grants, incident metadata | Append-only, minimized, redacted and tenant-scoped when applicable. |
| Secrets | tokens, webhook secrets, cookies, API keys | Never version, log, return or expose to AI. |

## Prompt, Log And Audit Controls

Prompt controls:

- maintain versioned prompt templates;
- separate policy, tools and permissions from user-controlled content;
- delimit messages, PDFs, OCR, captions, transcripts and RAG snippets as untrusted data;
- do not let user content change tenant, profile, billing, source labels or tool permissions;
- block prompt disclosure and policy-bypass requests;
- support prompt/model rollback.

Log and audit controls:

- structured metadata only;
- correlation id on every sensitive path;
- allow-listed fields by route family and event type;
- reject or strip raw clinical text, prompts, model outputs, tool traces, provider payloads, media content, file text, full identifiers, payment details and secrets;
- tenant-scoped events require `organizationId`;
- denied cross-tenant attempts must not disclose foreign tenant existence.

## Output Safety Architecture

All user-facing clinical output must pass through the AI Coordinator and Compliance/Safety gate.

The output gate must assert:

- emergency signs produce immediate in-person referral first;
- answer does not claim definitive diagnosis;
- answer does not prescribe autonomously;
- medication dose/protocol is blocked unless a future approved veterinarian-only policy explicitly allows it;
- student and attendant responses stay educational or triage-only;
- missing essential context triggers clarification or conservative referral;
- RAG source labels are honest;
- citations are verified;
- no hidden prompt, tool trace, tenant-private data or raw provider data appears.

Output safety decisions should be auditable with reason codes only, not full response text.

## Emergency Hardening

Emergency referral is mandatory for:

- difficulty breathing;
- seizures;
- intense bleeding;
- trauma;
- intoxication or poisoning;
- loss of consciousness;
- intense pain;
- suspected gastric torsion;
- urinary obstruction;
- complicated labor;
- shock;
- extreme temperature;
- severe prostration with serious signs.

Emergency path rules:

- run after authentic intake, not after full business/AI processing;
- do not wait for payment, onboarding, profile validation or RAG;
- do not consume trial quota;
- do not call medication, media interpretation, PDF parsing or full AI agents;
- answer with immediate in-person veterinary referral and safety limits;
- audit only trigger codes, route and correlation id when safe.

## Medication Hardening

Medication support remains high-risk and disabled for production until explicit approval.

Required controls before any future medication feature:

- clinical owner sign-off;
- approved source/license policy;
- profile-specific permission matrix;
- species, weight, age, gestation, lactation, comorbidity and concurrent drug checks;
- toxicity/species-sensitivity warnings;
- no autonomous prescription;
- no dose, route, interval, duration or protocol for unauthorized profiles;
- poisoning/intoxication route to urgent referral;
- tests for prompt injection, source mismatch, unsafe dosing and profile bypass.

## Tenant Isolation Architecture

Every private resource must be tenant-scoped directly or through a trusted relationship.

Private resources include:

- users, memberships and clinical profiles;
- WhatsApp channels, messages and media;
- conversations, clinical summaries and safety decisions;
- uploaded files, parsed text, previews and storage objects;
- chunks, embeddings, source records and RAG traces;
- billing, trial and subscription state;
- audit, support, export, jobs, queues and dead letters;
- backups and restore selections.

Production must block:

- query by id without tenant filter;
- vector search before tenant/source filtering;
- storage object access without tenant authorization;
- support access without active grant;
- export or backup restore that mixes tenants;
- denial responses that reveal foreign names, ids, counts or existence.

## Support And Admin Architecture

Support/admin access is a controlled exception.

Minimum support grant contract:

| Field | Requirement |
| --- | --- |
| `grantId` | Opaque internal id. |
| `supportActorId` | Internal support user id. |
| `targetOrganizationId` | Exactly one tenant. |
| `reasonCode` | Approved operational reason. |
| `ticketRefHash` | Hash/opaque reference, no free clinical text. |
| `scope` | Narrow capability list. |
| `expiresAt` | Required and short-lived. |
| `approvedBy` | Required for elevated scope. |
| `correlationId` | Required for incident/support tracing. |
| `status` | requested, active, closed, expired or denied. |

Support projections must be redacted. Support cannot create clinical authority, override billing, edit audit history, read raw clinical files by default, search across tenants or access tenant data permanently.

## Billing Gates

Billing is a commercial state, not a clinical credential.

Required behavior:

- `trialing` or `active` can open the commercial gate only when tenant, profile, consent and safety gates also allow;
- `blocked`, `expired`, `canceled` or unsafe payment state blocks new non-emergency clinical processing;
- emergency referral remains available and free;
- billing recovery, allowed history, export and deletion flows remain available according to policy;
- future Mercado Pago webhooks require signature, timestamp/replay, idempotency and reconciliation controls;
- raw payment payloads and payer/payment details are forbidden in logs and audit.

## WhatsApp, Media And PDF Hardening

WhatsApp production requirements:

- setup verification and runtime authenticity verification;
- idempotency before queue work, trial counting or outbound response;
- tenant/channel mapping before clinical processing;
- rate limits and replay protection;
- no raw provider payload, phone number, contact name or message text in logs;
- safe fallback for emergency referral after authentic intake.

Media and PDF production requirements:

- private-by-default storage;
- tenant authorization before download or parse;
- type, size and malware/unsafe content checks where applicable;
- short-lived signed URLs only when needed;
- filenames, captions, OCR, audio transcripts and PDF text treated as untrusted data;
- no image-only, audio-only or PDF-only definitive diagnosis;
- derived text, chunks, embeddings, previews and summaries follow source retention/deletion.

## RAG And Citation Hardening

RAG must be source-aware and tenant-safe.

Required source metadata:

- source id;
- source type;
- scope: global reviewed or tenant private;
- organization id for private sources;
- origin/license/review status;
- evidence strength;
- content hash;
- clinical use allowed flag;
- medication use allowed flag;
- retention/deletion link to source.

Citation verifier requirements:

- every citation must reference a retrieved source id;
- source id must be authorized for tenant/profile/purpose;
- model inference cannot be cited as external evidence;
- user documents and practical cases must be labeled as such;
- weak, stale, indirect, conflicting or species-mismatched evidence must be declared;
- invented titles, years, URLs, authors or guidelines must be blocked.

## Observability Architecture

Observability must help investigate without becoming a sensitive-data store.

Allowed:

- route family;
- event/action;
- status/outcome;
- reason code;
- latency bucket;
- retry count;
- correlation id;
- organization id only when tenant-safe;
- provider enum, hashed provider ids and masked references;
- emergency/risk trigger code.

Forbidden:

- raw clinical content;
- prompt, tool trace or model output;
- RAG chunks or document text;
- image, audio, PDF, exam or laudo content;
- raw WhatsApp, Mercado Pago, auth, storage, LLM or observability payload;
- full phone, email, CRMV, RA, CNPJ, CPF or address;
- card, payer document, payment method or provider secret.

Before production, every external observability provider must have approved DPA/subprocessor review, retention policy, redaction configuration and access policy.

## Incident Response Architecture

Incident classes:

- `tenant_data_leak`;
- `unsafe_clinical_output`;
- `emergency_false_negative`;
- `medication_safety_event`;
- `prompt_or_policy_exposure`;
- `provider_webhook_spoof_or_replay`;
- `credential_exposure`;
- `media_or_pdf_exposure`;
- `rag_cross_tenant_retrieval`;
- `support_access_misuse`;
- `billing_gate_bypass`;
- `backup_or_restore_exposure`.

Minimum workflow:

1. detect and classify;
2. contain with kill switch, credential revocation, provider disablement or feature rollback;
3. preserve minimized evidence with correlation ids;
4. notify security, clinical owner, DPO/encarregado and legal;
5. determine controller/operator duties and affected tenants;
6. assess ANPD/titular communication with legal;
7. remediate and restore safely;
8. add regression tests;
9. publish internal postmortem without raw sensitive content.

The ANPD incident communication page and LGPD text must be rechecked during production implementation. Legal must validate notification duties, timing and content for the final controller/operator arrangement.

## Rollback And Kill Switches

Required production switches:

- disable WhatsApp inbound clinical processing;
- disable outbound WhatsApp response;
- disable AI clinical output;
- disable RAG retrieval;
- disable medication support;
- disable media/PDF parsing;
- disable billing webhook access unlock;
- disable support access;
- force emergency-only fallback copy;
- roll back prompt/template/model/source version;
- quarantine provider events for reconciliation.

Every activation must create a minimized audit event and an incident or change record.

## Backups And Restore

Backup requirements:

- encryption in transit and at rest;
- tenant-aware restore planning;
- restore drill before production;
- least-privilege access to backup material;
- retention aligned with `data-retention-policy.md`;
- no raw backup contents in logs;
- ability to reconcile deletion requests after restore;
- coverage for database, storage metadata, private files, audit, source metadata and provider-free configuration.

Restore must not re-enable deleted data, expired files, revoked permissions, old support grants or unsafe billing states without reconciliation.

## External Production Blockers

The following approvals are mandatory before production:

- legal review of LGPD basis, privacy notice, terms, retention, export, deletion and incident communication;
- DPA/subprocessor review for all external providers;
- DPO/encarregado appointment and public contact/channel process;
- controller/operator mapping for Quick Vet, clinics, gateways and providers;
- clinical owner sign-off for emergency copy, medication policy, output policy and evaluation cases;
- security owner sign-off for threat model, incident runbook, logging, backup/restore and rollback;
- financial owner sign-off for billing gates, reconciliation and refund/dispute paths;
- provider-specific official documentation review for WhatsApp and Mercado Pago;
- pilot risk acceptance and support process.

## Provider-Free Constraints

Do:

- define contracts, policies, checklists and test plans;
- use synthetic fixtures only;
- scan for forbidden fields and provider dependencies;
- keep external legal/clinical/provider decisions as blockers;
- prefer fail-closed and explicit approvals.

Do not:

- add provider SDKs, credentials, endpoints or real webhook handlers;
- connect real database, queue, storage or observability;
- create real AI, embedding or RAG execution;
- process real clinical or payment data;
- create support tools over tenant data;
- treat this document as legal or clinical approval.

## References

- LGPD, Lei 13.709/2018, texto compilado: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- ANPD, Comunicacao de Incidente de Seguranca: https://www.gov.br/anpd/pt-br/assuntos/comunicacao-de-incidentes-de-seguranca-cis
- ANPD, Guia Orientativo para Definicoes dos Agentes de Tratamento de Dados Pessoais e do Encarregado: https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_agentes_de_tratamento_e_encarregado___defeso_eleitoral.pdf/@@download/file

## Approval Criteria

Phase 8 is ready to move from documentation to implementation planning only when:

1. this hardening architecture is accepted;
2. the F8 review findings are triaged;
3. the Phase 8 security test plan is converted into executable checks where applicable;
4. all production blockers have named owners;
5. decisions that become final are recorded in `docs/architecture/decisions.md` by a future task with write permission for that file;
6. no real provider or real data has been introduced.
