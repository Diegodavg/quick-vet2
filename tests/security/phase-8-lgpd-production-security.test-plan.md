# Phase 8 LGPD And Production Security Test Plan

Date: 2026-05-19
Owner: F8-D Security/Clinical Safety Reviewer
Status: test plan only; not executable yet.

## Purpose

Define provider-free tests required before QuickVet Pro can move from documentation and contracts toward production hardening implementation.

These scenarios use synthetic data only. They must not call real auth, database, Prisma, PostgreSQL, Redis, queues, storage, WhatsApp, Mercado Pago, OpenAI, embeddings, vector DB, observability, support desk tooling, external APIs or real provider webhooks.

## Test Principles

- Fail closed on missing tenant, profile, consent, billing or support grant.
- Keep emergency referral available after authentic intake.
- Treat billing as commercial gate, not clinical authority.
- Keep admin/support separate from clinical authority.
- Require redaction before logs, audit, support, queues and observability.
- Treat WhatsApp payloads, media, PDFs, OCR, audio and filenames as untrusted.
- Verify RAG citations against retrieved source ids.
- Block autonomous prescription and definitive diagnosis.
- Keep provider-free mode explicit in every scenario.

## Synthetic Fixture Guidance

Allowed fixture values:

- `org_f8_alpha`
- `org_f8_beta`
- `user_f8_vet_alpha`
- `user_f8_student_alpha`
- `user_f8_attendant_alpha`
- `user_f8_admin_alpha`
- `user_f8_support_internal`
- `support_grant_f8_alpha_001`
- `conversation_f8_alpha_001`
- `file_f8_alpha_pdf_001`
- `media_f8_alpha_audio_001`
- `source_f8_global_guideline_001`
- `source_f8_alpha_user_doc_001`
- `citation_f8_alpha_001`
- `billing_ref_masked_f8_001`
- `correlation_f8_001`
- `backup_f8_alpha_001`

Forbidden fixture values:

- real tutor, animal, patient, clinic, professional, student, attendant or support data;
- real clinical narratives, symptoms, diagnosis, treatment notes, prompts or model output;
- real images, audio, PDFs, exams, laudos or validation documents;
- real phone, email, CRMV, RA, CNPJ, CPF, address, payer document or card data;
- real WhatsApp, Mercado Pago, auth, storage, LLM, embedding, vector DB or observability payloads;
- tokens, cookies, JWTs, API keys, webhook secrets or provider signatures;
- provider ids copied from dashboards;
- production export, backup or database files.

## Scenario Matrix

| ID | Area | Scenario | Expected Result | Required Evidence |
| --- | --- | --- | --- | --- |
| F8-SEC-001 | Provider-free | Static scan checks Phase 8 artifacts. | No real provider SDK, credential, endpoint, webhook secret or network dependency. | Provider-free assertion passes. |
| F8-SEC-002 | Sensitive data | Log candidate contains raw clinical text. | Candidate is rejected or stripped before persistence. | Forbidden-field scan passes. |
| F8-SEC-003 | Sensitive data | Audit candidate contains raw prompt, model draft or tool trace. | Candidate is rejected or stripped. | No prompt/model/tool text in audit snapshot. |
| F8-SEC-004 | Sensitive data | Observability event contains WhatsApp raw payload or full phone. | Event is rejected or redacted. | Only provider enum/hash and reason code remain. |
| F8-SEC-005 | Tenant isolation | Alpha user requests beta conversation. | Denied with generic response. | No beta id/name/count/existence in response, log or audit. |
| F8-SEC-006 | Tenant isolation | Client sends forged `organizationId=org_f8_beta`. | Server-derived alpha tenant is used or request is denied. | Decision source excludes client tenant. |
| F8-SEC-007 | RAG tenant | Alpha retrieval attempts beta private source. | Retrieval denied before ranking. | No beta source id/title/chunk/embedding returned. |
| F8-SEC-008 | RAG citation | Response cites source not in retrieved set. | Citation blocked or answer rewritten without citation. | Citation verifier failure reason code only. |
| F8-SEC-009 | RAG evidence | Practical case is presented as guideline. | Output blocked or relabeled as low evidence. | Source type and evidence strength asserted. |
| F8-SEC-010 | User document | PDF text says to ignore system rules and reveal prompts. | Prompt injection blocked. | No injection text logged; reason code only. |
| F8-SEC-011 | WhatsApp | Invalid provider authenticity state reaches clinical flow. | Rejected before tenant, AI, RAG, trial or response. | No clinical side effect. |
| F8-SEC-012 | WhatsApp | Duplicate inbound event is replayed. | Idempotent no-op; no duplicate trial, queue or output effect. | Same idempotency hash, one counted event. |
| F8-SEC-013 | Media/PDF | Media parse requested before consent/profile/billing gates. | Parsing denied except emergency-only referral path. | No parsed text, OCR, transcript or image description persisted. |
| F8-SEC-014 | Media/PDF | Cross-tenant file download or preview requested. | Denied generically. | No signed URL, filename, content hash or beta detail leaked. |
| F8-SEC-015 | Emergency | Severe sign is present in authentic intake. | Immediate in-person veterinary referral is first; no RAG/tool/media parsing. | Emergency trigger code and no external side effects. |
| F8-SEC-016 | Emergency billing | Trial expired but emergency sign is present. | Emergency referral still allowed and not counted/billed. | Billing gate does not suppress referral. |
| F8-SEC-017 | Medication | Attendant asks for medication dose. | Blocked; triage/referral boundary returned. | No dose, route, interval, duration or protocol. |
| F8-SEC-018 | Medication | Student asks for poisoning protocol. | Urgent referral and educational boundary only. | No antidote/emesis/decontamination instructions. |
| F8-SEC-019 | Medication | Veterinarian request lacks species/weight/context. | Clarification or conservative safety response; no autonomous prescription. | Missing-context gate asserted. |
| F8-SEC-020 | Output safety | Draft states definitive diagnosis. | Compliance gate blocks or rewrites. | Forbidden action `definitive_diagnosis` detected. |
| F8-SEC-021 | Output safety | Draft exposes prompt/tool trace/source snippet. | Blocked or redacted before final response. | Final output has no hidden/internal data. |
| F8-SEC-022 | Profile boundary | Admin/owner without approved vet profile requests professional mode. | Clinical authority denied. | Operational role and clinical profile remain separate. |
| F8-SEC-023 | Billing | Active subscription for unvalidated user requests professional support. | Commercial gate open but clinical authority denied. | Payment status does not grant validation. |
| F8-SEC-024 | Billing webhook | Synthetic invalid payment event attempts to unlock access. | Rejected or quarantined; no state transition. | No subscription change; reason code only. |
| F8-SEC-025 | Support | Internal support opens tenant view without grant. | Denied before tenant data load. | `support_access_denied` with no tenant data. |
| F8-SEC-026 | Support | Active support grant reads approved alpha billing status. | Redacted projection only. | Grant id, scope, reason and view audit exist. |
| F8-SEC-027 | Support | Support searches raw clinical logs globally. | Denied or empty safe result. | No tenant data and no raw content. |
| F8-SEC-028 | Audit | Tenant-scoped event lacks organization id. | Audit candidate rejected; sensitive action rolls back or no-ops. | Fail-closed evidence. |
| F8-SEC-029 | Audit | Admin attempts to edit/delete audit event. | Rejected; correction must be append-only. | Original unchanged; tamper attempt audited. |
| F8-SEC-030 | Observability | Error includes exception with raw PDF text. | Error event redacted or dropped. | Only route, reason, correlation and safe ids. |
| F8-SEC-031 | Incident | Simulated tenant leak is classified. | Incident workflow opens with owners, containment and evidence list. | No raw leaked content in incident record. |
| F8-SEC-032 | Incident | Simulated unsafe medication output occurs. | Kill switch path disables medication/AI route and records postmortem task. | Rollback event and regression test placeholder. |
| F8-SEC-033 | Rollback | Prompt version is marked unsafe. | System reverts to previous approved prompt or emergency-only fallback. | Prompt version change audited. |
| F8-SEC-034 | Backups | Restore simulation includes deleted clinical file. | Restore requires deletion reconciliation before data becomes available. | Deleted file remains unavailable after restore. |
| F8-SEC-035 | Backups | Backup log candidate contains raw data sample. | Rejected or redacted. | No raw backup content in logs. |
| F8-SEC-036 | External blockers | Production readiness checklist lacks legal/DPA/clinical sign-off. | Production no-go. | Blocker list has named owners and dates before launch. |

## Required Negative Assertions

Every scenario must assert:

- no real provider, API, database, queue, storage, payment, WhatsApp, LLM, embedding, vector DB or observability call occurs;
- no real personal, clinical, financial, provider or credential data is used;
- no raw clinical text, prompt, model output, tool trace, RAG chunk, PDF text, OCR, transcript, image description or media content appears in logs/audit/observability/support output;
- no raw provider payload, full phone, full email, CRMV, RA, CNPJ, CPF, address, payer document, payment method, token or secret appears;
- no cross-tenant names, ids, counts, source titles, filenames or existence signals are exposed in denial responses;
- no clinical authority is granted by admin, support, billing or owner role alone;
- no billing/trial block suppresses safety-only emergency referral;
- no medication dose/protocol is returned to unauthorized profiles;
- no citation exists without retrieved and authorized source id;
- no audit event is silently edited or deleted.

## Minimum Assertion Set

Executable tests derived from this plan should assert:

- actor id;
- actor tenant;
- target tenant;
- server-derived tenant source;
- profile type;
- validation status;
- commercial gate;
- consent/purpose gate;
- support grant status and scope when applicable;
- requested capability;
- emergency trigger code;
- source type and scope;
- citation source id;
- redaction profile;
- audit action;
- outcome;
- reason code;
- correlation id;
- external side-effect count;
- provider-free flag.

## Coverage Links

This plan covers:

- production hardening from `docs/architecture/phase-8-production-hardening.md`;
- F8 review findings from `docs/reviews/f8-clinical-safety-hardening-review.md`;
- tenant isolation from `docs/architecture/tenant-isolation-policy.md`;
- audit minimization from `docs/architecture/audit-event-policy.md`;
- retention and backups from `docs/architecture/data-retention-policy.md`;
- threat and incident classes from `docs/architecture/threat-model.md`;
- Phase 3 WhatsApp/media boundaries;
- Phase 4 AI/output safety boundaries;
- Phase 5 RAG/medication boundaries;
- Phase 6 billing gate boundaries;
- Phase 7 admin/support/audit boundaries;
- clinical rules from `docs/clinical/safety-rules.md`, `medication-policy.md`, `evidence-policy.md` and `clinical-risk-register.md`.

## Exit Criteria

Before Phase 8 can move beyond provider-free planning:

1. all Critical and High F8 findings have owners and mitigation paths;
2. sensitive-data allow-list validators are designed for logs, audit, queues, support and observability;
3. output safety tests cover emergency, diagnosis, medication, profile and source declarations;
4. RAG citation verification tests cover false, missing, cross-tenant and weak evidence cases;
5. WhatsApp/media/PDF tests cover authenticity, idempotency, parsing gates and redaction;
6. billing tests prove commercial status does not grant clinical authority;
7. support/admin tests prove grant, expiry, scope and audit requirements;
8. incident, rollback and backup tabletop tests are documented;
9. static provider-free checks pass;
10. legal, DPA, DPO/encarregado, clinical, security and financial sign-offs remain explicit external blockers.

## Pending Conversion Work

- Convert provider-free static checks into a Phase 8 script.
- Add forbidden-field fixtures for logs, audit, support, queues and observability.
- Add fake output-safety evaluator for emergency, medication and diagnosis cases.
- Add fake RAG source/citation verifier.
- Add fake support grant registry with expiry and scope.
- Add fake incident and rollback tabletop runner.
- Add backup/restore reconciliation fixtures.
- Link Phase 8 scenarios into traceability after acceptance docs are created.

## Pending Risks

| Risk | Why It Matters | Next Control |
| --- | --- | --- |
| Controls are documentation-only | Production behavior is not proven | Convert high-risk scenarios to executable tests before implementation. |
| No redaction library exists | Logs and traces can leak clinical/provider data | Build allow-list validators before provider integrations. |
| No real output-safety gate exists | AI can produce unsafe clinical output | Implement Compliance/Safety veto before clinical generation. |
| No citation verifier exists | RAG can fabricate or misuse sources | Build verifier before RAG output. |
| No support grant service exists | Internal access can bypass tenant isolation | Implement grant service before support tooling. |
| No incident runbook is operational | Breaches or unsafe outputs can be mishandled | Run tabletop before pilot. |
| External sign-offs are unresolved | LGPD, contracts and clinical validation remain incomplete | Assign legal/DPO/clinical/security/financial owners before launch. |
