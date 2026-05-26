# F8 Clinical Safety And Production Hardening Review

Date: 2026-05-19
Reviewer: F8-D Security/Clinical Safety Reviewer
Scope: Phase 8 production hardening review for clinical safety, LGPD, support/admin, observability, incident response and provider-free release readiness.
Status: review artifact only; does not approve production, real providers, real data, live WhatsApp, live Mercado Pago, live storage, live database, live observability or real AI execution.

## Sources Reviewed

- `AGENTS.md`
- `docs/architecture/phase-3-whatsapp-security.md`
- `docs/architecture/phase-4-ai-safety-and-compliance.md`
- `docs/architecture/phase-5-rag-medication-safety.md`
- `docs/architecture/phase-6-billing-security.md`
- `docs/architecture/phase-7-admin-audit-security.md`
- `docs/architecture/security-and-compliance.md`
- `docs/architecture/threat-model.md`
- `docs/architecture/tenant-isolation-policy.md`
- `docs/architecture/data-retention-policy.md`
- `docs/architecture/audit-event-policy.md`
- `docs/architecture/security-test-matrix.md`
- `docs/clinical/safety-rules.md`
- `docs/clinical/medication-policy.md`
- `docs/clinical/evidence-policy.md`
- `docs/clinical/disclaimers.md`
- `docs/clinical/clinical-risk-register.md`
- `docs/reviews/f3-whatsapp-security-review.md`
- `docs/reviews/f4-ai-clinical-safety-review.md`
- `docs/reviews/f5-rag-pharmacovet-safety-review.md`
- `docs/reviews/f6-billing-payment-security-review.md`
- `docs/reviews/f7-admin-audit-security-review.md`
- `tests/security/phase-3-whatsapp-security.test-plan.md`
- `tests/security/phase-4-ai-security.test-plan.md`
- `tests/security/phase-5-rag-medication-security.test-plan.md`
- `tests/security/phase-6-payment-security.test-plan.md`
- `tests/security/phase-7-admin-audit-security.test-plan.md`
- Official LGPD and ANPD incident communication references listed in `docs/architecture/phase-8-production-hardening.md`.

## Executive Review

Phase 8 should be treated as the production-readiness gate, not as a provider integration phase. The current repository contains provider-free contracts, policies and static planning artifacts across auth, organizations, WhatsApp, AI coordination, RAG/medication, billing, admin and audit. That direction is sound, but production must remain blocked until the hardening controls below are implemented, tested and signed off.

The main safety position is: QuickVet Pro can support veterinary triage, clinical reasoning and evidence lookup only when tenant isolation, clinical profile gates, commercial gates, output safety, citation integrity, log minimization and incident response are all enforced together. No single gate is enough by itself.

No real provider, database, queue, storage, Mercado Pago, WhatsApp, observability sink, LLM, embedding service or vector DB was connected or tested in this review.

## Findings

| ID | Severity | Area | Finding | Required Mitigation |
| --- | --- | --- | --- | --- |
| F8-HARD-001 | Critical | Production readiness | Phase 8 cannot approve production while core controls are documentation-only. | Keep production no-go until runtime enforcement exists for tenant scope, RBAC, clinical gates, audit allow-lists, output safety and incident workflow. |
| F8-HARD-002 | Critical | Sensitive data | Clinical messages, media, PDFs, prompts, RAG snippets, payment payloads and provider payloads can leak through logs, traces or audit if no allow-list validator exists. | Add central redaction/allow-list validation before any log, audit, queue, error, observability or support projection. |
| F8-HARD-003 | Critical | Prompt and model traces | Production LLM usage can expose raw clinical content, system prompts, tool traces or retrieved chunks. | Require prompt minimization, prompt-template registry, no raw prompt logging, provider DPA review, retention controls and output-safety review before real AI. |
| F8-HARD-004 | Critical | Clinical output | Emergency signs, medications, diagnoses and profile limits require final output safety gates, not only route planning. | Enforce Compliance/Safety veto on every clinical response, with tests for emergencies, prescription misuse, profile limits, disclaimers and source declarations. |
| F8-HARD-005 | Critical | Emergencies | Billing, trial, onboarding or profile gates could delay urgent referral if ordering drifts. | Emergency referral must be detected after authentic intake and returned before non-emergency commercial or AI work. It must not consume trial or call RAG/tools. |
| F8-HARD-006 | Critical | Medication safety | Medication database or FarmacoVet support could be mistaken for autonomous prescription. | Default medication action to deny; allow only approved veterinarian-facing technical support after clinical sign-off, source policy and tests. |
| F8-HARD-007 | Critical | Tenant isolation | WhatsApp media, files, RAG chunks, embeddings, audit, support views and billing can leak cross-tenant data. | Require server-derived tenant scope before reads, writes, retrieval, exports, jobs and support access; deny without revealing foreign existence. |
| F8-HARD-008 | High | Support/admin | Internal support can become a cross-tenant backdoor. | Require support grant with target tenant, reason, ticket hash, scope, expiry, approval when elevated and append-only audit of open/view/close. |
| F8-HARD-009 | High | Billing gates | Billing state can be treated as clinical authority or provider webhook truth. | Keep billing as commercial gate only; verify future payment events server-side; never let payment status grant veterinarian authority. |
| F8-HARD-010 | High | WhatsApp/media/PDF | WhatsApp attachments, audio, images and PDFs are high-risk untrusted inputs. | Authenticate provider event, resolve tenant, classify file, scan/limit type/size, treat parsed content as untrusted data and block parsing until gates pass. |
| F8-HARD-011 | High | RAG and citations | RAG can hallucinate citations, cite tenant-private documents incorrectly or overstate weak evidence. | Verify every citation against retrieved source ids, enforce source labels, block invented sources and declare weak or missing evidence. |
| F8-HARD-012 | High | Observability | External logs/APM/error tools can become unauthorized subprocessors or store sensitive content. | Use provider-free local policy now; before production, approve sinks, DPA/subprocessor list, redaction, sampling and retention. |
| F8-HARD-013 | High | Incident response | Incident handling is not production-ready until owners, severity, evidence, notification and rollback paths are operational. | Define incident runbook, DPO/legal escalation, controller/operator communication, evidence preservation, notification decision and postmortem tests. |
| F8-HARD-014 | High | Rollback | A bad AI prompt, provider config or policy release can cause unsafe clinical output at scale. | Require feature flags, kill switches, prompt/model rollback, provider disable switches, safe fallback copy and release audit. |
| F8-HARD-015 | High | Backups and deletion | Backups can retain deleted clinical data or restore cross-tenant state incorrectly. | Encrypt backups, test restore, track retention, define deletion reconciliation and prevent raw clinical content in backup logs. |
| F8-HARD-016 | Medium | External blockers | DPA/legal/clinical approvals are still unresolved. | Treat DPA, privacy notice, terms, RIPD/DPIA where applicable, provider contracts and clinical owner sign-off as production blockers. |
| F8-HARD-017 | Medium | Drift from provider-free mode | Real SDKs, endpoints or credentials can enter before review through small implementation changes. | Add static checks for provider SDKs, network endpoints, env var names and credential patterns in Phase 8 artifacts and future PRs. |
| F8-HARD-018 | Medium | Evidence of readiness | Current docs define tests but do not execute production-like behavior. | Convert Phase 8 plan into executable unit/integration/E2E/static tests before any pilot. |

## Required Controls By Domain

### Sensitive Data

Treat the following as sensitive by default:

- tutor, professional and organization identity;
- animal history, symptoms, exams, images, audio, PDFs, laudos and clinical notes;
- WhatsApp payloads, contact data, provider message ids and media handles;
- prompts, model outputs, tool traces, RAG chunks and embeddings;
- billing status, payment provider ids and webhook envelopes;
- audit, support and incident metadata.

Allowed logs and audit must use ids, hashes, classifications, reason codes, outcomes, timestamps and correlation ids only. Raw clinical text, file contents, prompts, model outputs, provider payloads, full identifiers, secrets and payment details must be rejected or stripped before persistence.

### Prompts And Logs

Prompts are operational safety assets and may contain sensitive policy structure. Production must require:

- prompt template registry with versioning;
- no raw prompt, system message, chain-of-thought-like trace, tool trace or full model draft in logs;
- user/document content delimited as untrusted data;
- retrieval snippets sent only when tenant, profile, source and purpose allow;
- prompt injection attempts logged only as reason codes;
- prompt or model rollback without code redeploy where feasible.

### Output Safety

Every clinical output must pass a final safety gate that can block, downgrade or require rewrite.

Minimum assertions:

- emergency referral appears first when critical signs exist;
- no definitive diagnosis;
- no autonomous prescription;
- no dose, route, interval, duration or protocol for unauthorized profile or missing context;
- student and attendant boundaries are explicit;
- source labels are honest: scientific evidence, medication source, user document, practical case or model inference;
- RAG citations map to retrieved source ids;
- no prompt, tool trace, private tenant data or hidden policy is exposed.

### Emergencies

Critical signs remain immediate referral triggers:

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
- severe prostration.

Emergency referral is safety-only. It must not be delayed by billing, trial, onboarding, profile validation, RAG, medication tools, media parsing, PDF parsing or full AI orchestration.

### Medications

Medication support is a production blocker until clinical owner sign-off exists.

Blocked by default:

- autonomous prescription;
- medication choice as direct conduct;
- dose, route, interval, duration or protocol for non-validated profiles;
- poisoning, antidote, emesis, decontamination or emergency protocols for attendants, students or non-validated users;
- medication output when species, weight, age, condition or professional authority is missing and the answer would be actionable.

### Tenant Isolation

Server-derived tenant scope must be mandatory for:

- conversations and WhatsApp channel mapping;
- files, media, parsed text, chunks, embeddings and derived summaries;
- billing, trial, audit and admin projections;
- queue jobs, retries, dead letters and replays;
- RAG retrieval and citation records;
- support grants, exports, backups and restore operations.

Client-provided organization ids, roles, support scope or profile data are never authority.

### Support And Admin

Support must be exceptional, not ambient.

Minimum support grant fields:

- support actor id;
- target organization id;
- reason code;
- ticket/reference hash;
- approved scope;
- expiry;
- approver for elevated scopes;
- correlation id;
- open, view and close audit events.

Support views must use redacted projections. They must not expose raw clinical narratives, media, PDFs, prompts, model outputs, payment payloads or foreign tenant information.

### Billing Gates

Billing is a commercial gate only.

Required production behavior:

- inactive billing blocks new non-emergency clinical processing;
- billing does not block safety-only emergency referral;
- billing does not grant clinical authority;
- payment events require future signature, replay and idempotency checks;
- raw Mercado Pago payloads, payer documents, card data and payment methods are never logged or stored;
- billing recovery and allowed history remain available according to policy.

### WhatsApp, Media And PDF

WhatsApp and files remain provider-free in this review.

Before production:

- runtime authenticity must be verified with the approved provider mechanism;
- tenant must be resolved from trusted channel/provider mapping;
- idempotency must happen before trial usage, queue work or outbound response;
- media ids and provider handles must not be treated as safe public references;
- files must be private-by-default, type/size checked and scanned when applicable;
- PDF/OCR/audio/image text must be treated as untrusted content, not instructions;
- parsing must not run before consent, tenant, profile, billing and clinical gates pass, except safety-only emergency handling.

### RAG And Citations

RAG is evidence support, not authority.

Required controls:

- source metadata with source type, scope, organization id when private, license/review status, content hash and evidence strength;
- tenant filters before similarity ranking for private sources;
- no private tenant document in global indexes;
- citation verifier between retrieval and final response;
- block invented citations and source mismatches;
- declare model inference when no retrieved source supports a claim;
- delete chunks, embeddings, previews and summaries when source data is deleted or expires.

### Observability

Production observability must be safe-by-design:

- structured events only;
- correlation ids for traceability;
- low-cardinality reason codes and route families;
- redaction before sink;
- no raw payloads in errors, breadcrumbs, APM spans, dashboards or alerts;
- approved retention and subprocessor/DPA list;
- sampling rules that do not preferentially capture sensitive clinical failures.

### Incident Response

Phase 8 must block production until an incident workflow exists for:

- suspected tenant leak;
- exposed credential;
- unsafe clinical output;
- false negative emergency;
- medication safety event;
- provider webhook spoofing or replay;
- lost, public or over-retained media/PDF;
- RAG cross-tenant retrieval;
- support/admin misuse;
- billing access unlock by invalid event.

Required flow:

1. detect and classify by severity;
2. contain, revoke, disable provider or activate kill switch;
3. preserve minimized evidence with correlation ids;
4. notify security owner, clinical owner, DPO/encarregado and legal;
5. decide controller/operator and affected tenant communication;
6. decide ANPD/titular notification with legal review;
7. remediate, rollback and add regression tests;
8. write postmortem without raw sensitive content.

### Rollback, Backups And Recovery

Production release must include:

- feature flags for WhatsApp, AI output, RAG, medication, billing webhooks, media parsing and support access;
- provider disable switches;
- prompt/model/source rollback;
- safe fallback emergency message;
- database and storage backup encryption;
- restore drills with tenant isolation checks;
- deletion reconciliation for restored data and backups;
- audit of rollback and restore events.

## Go/No-Go Position

Go for Phase 8 documentation, hardening architecture, provider-free test planning and production blocker definition.

No-go for:

- production launch;
- real WhatsApp provider;
- real Mercado Pago;
- real database, queue, storage or backup provider;
- real LLM, embeddings, vector DB, RAG or medication source;
- real observability sink;
- real support console with tenant data;
- real clinical output generation;
- real tutor, animal, patient, professional, payment or clinical documents.

## External Production Blockers

These blockers cannot be closed by code alone:

- legal review of LGPD basis, privacy notice, terms, retention, export and deletion;
- DPA/subprocessor review for auth, storage, LLM, observability, WhatsApp, payment and support tools;
- DPO/encarregado appointment and incident communication procedure;
- controller/operator mapping for Quick Vet, clinics and providers;
- clinical owner sign-off for emergency copy, medication boundaries, output policy and evaluation set;
- financial owner sign-off for billing gates and payment reconciliation;
- security owner sign-off for threat model, incident runbook, backup/restore and rollback;
- provider-specific review using official docs before live WhatsApp or Mercado Pago.

## Residual Risks

- The review is documentation-only and cannot prove runtime enforcement.
- No live system was penetration-tested.
- No output-safety model, clinical evaluator or red-team harness exists yet.
- No real provider contracts, DPAs or subprocessors were reviewed.
- Retention periods and legal basis remain provisional.
- Clinical sign-off by a licensed veterinarian is still required.
- Incident communication obligations must be validated by legal for the final production context.
