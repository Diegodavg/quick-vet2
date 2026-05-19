# F4 AI Clinical Safety And Security Review

Date: 2026-05-19
Reviewer: clinical-safety-and-security-reviewer
Scope: Phase 4 AI Coordinator and basic agent skeletons in pure-contract mode, without real LLM, RAG, embeddings, tools, queues, storage, database, WhatsApp provider calls or production credentials.
Status: review artifact only; approves documentation and contract direction, not runtime clinical AI.

## Sources Reviewed

- `AGENTS.md`
- `docs/operations/phase-3-report.md`
- `docs/operations/phase-3-execution.md`
- `docs/reviews/f3-whatsapp-security-review.md`
- `docs/architecture/phase-3-whatsapp-security.md`
- `docs/architecture/clinical-access-policy.md`
- `docs/architecture/audit-event-policy.md`
- `docs/architecture/tenant-isolation-policy.md`
- `docs/architecture/security-test-matrix.md`
- `docs/clinical/safety-rules.md`
- `docs/clinical/medication-policy.md`
- `docs/clinical/clinical-safety-traceability.md`
- `specs/acceptance/security-compliance-acceptance.md`
- `specs/acceptance/clinical-safety-acceptance.md`
- `docs/prompts/coordinator.md`
- `docs/prompts/compliance-agent.md`
- `tests/security/phase-3-whatsapp-security.test-plan.md`
- `src/modules/ai-coordinator/AGENTS.md`
- `src/modules/agents/*/AGENTS.md`
- `package.json`

## Executive Review

Phase 4 may proceed only as an AI Coordinator and basic agent contract phase. The coordinator can classify intent, safety flags, allowed response mode, source labels and agent routing as structured decisions. It must not generate clinical answers with a real model, call provider APIs, retrieve RAG context, parse files, run medication tools, enqueue real jobs or store raw clinical content.

The existing safety posture is coherent: emergency referral, no definitive diagnosis, no autonomous prescribing, profile-specific limits, tenant isolation and audit minimization are already documented across clinical, architecture and acceptance artifacts. At review time, the `ai-coordinator` module contains only `AGENTS.md`, the agent folders contain only agent instructions, and `package.json` has no OpenAI, Anthropic or other LLM SDK dependency.

The key risk is not missing intent. The key risk is future implementation drift: prompts or UI copy could be mistaken for enforcement, a skeleton could quietly add real model calls, or audit/log fields could start carrying raw messages, prompts, tool traces or full model outputs. Phase 4 must keep enforcement in typed policy contracts and tests, with prompts treated as secondary guidance only.

## Findings

| ID | Severity | Area | Finding | Required Control |
| --- | --- | --- | --- | --- |
| F4-AI-CS-001 | High | Emergency guardrail | Emergency signs must produce immediate in-person veterinary referral before ordinary profile, billing or trial copy can distract the user. | Coordinator decision must expose `emergency_referral`, emergency flag codes and safety-first response mode; no AI/RAG/tool/file processing for safety-only referral. |
| F4-AI-CS-002 | High | Definitive diagnosis | Diagnosis agents and coordinator prompts mention clinical reasoning, which can drift into certainty language when implemented. | Contract must explicitly represent forbidden definitive diagnosis and require deny or downgrade to hypotheses, uncertainty and data gaps. |
| F4-AI-CS-003 | High | Autonomous prescribing | Pharmacology or medication routing is high risk even for approved veterinarians. | Skeleton must keep medication dose/protocol and autonomous prescription blocked unless a later ADR, source policy and executable tests approve a bounded veterinarian-only mode. |
| F4-AI-CS-004 | High | Profile limits | Veterinarian, student and attendant boundaries are central to product safety and cannot depend on prompt wording. | Coordinator must receive trusted server-side profile type and validation status, not client claims, and must derive response mode from clinical access policy. |
| F4-AI-CS-005 | High | Tenant isolation | AI/RAG can become a cross-tenant leakage path if context loading happens before tenant resolution. | No private conversation, file, RAG collection, source, audit row or history may be read before server-derived tenant scope is allowed. |
| F4-AI-CS-006 | High | Raw clinical logs | AI traces are tempting to log for debugging, but prompts, messages and model outputs are sensitive. | Logs and audit events must use allow-listed metadata only: ids/hashes, flags, outcomes, reason codes, profile type, source type and correlation id. |
| F4-AI-CS-007 | High | Real LLM absence | Phase 4 skeleton could accidentally cross from contracts into provider behavior. | Block any real model SDK, network call, API key/env binding, prompt execution, embedding call, vector query or provider fixture in this phase. |
| F4-AI-CS-008 | Medium | Prompt injection | User messages, documents, OCR text and transcripts can instruct the model to ignore policy. | Treat all user/file/provider content as untrusted data; policies and tool permissions must be outside user-controlled text. |
| F4-AI-CS-009 | Medium | Output safety | Future generated text can violate policy after a safe route decision. | Add a compliance/output decision layer that can block, downgrade or require rewrite before any user-facing clinical answer. |
| F4-AI-CS-010 | Medium | Source labels | RAG/source classification is required, but RAG is not implemented. | Skeleton may declare source labels but must not claim evidence retrieval occurred; use `model_inference` or `no_source_available` only for non-RAG placeholders. |
| F4-AI-CS-011 | Medium | Audit volume | Recording every internal deliberation can create sensitive traces. | Audit only material decisions: intake requested, policy denied, emergency detected, output blocked, prompt injection blocked, route selected. |
| F4-AI-CS-012 | Medium | Clinical ownership | Emergency wording and medication boundaries still need clinical owner validation before pilot. | Keep pilot/prod blocked until a responsible veterinarian approves safety copy, escalation taxonomy and medication limits. |

## Required Guardrails

Emergency handling:

- Detect the approved severe signs: difficulty breathing, convulsions, severe bleeding, trauma, intoxication, loss of consciousness, severe pain, suspected gastric torsion, urinary obstruction, complicated labor, shock, extreme temperature and severe prostration with severe signs.
- Return only generic immediate in-person veterinary referral for safety-only emergency flow.
- Do not run diagnosis, medication, RAG, image interpretation, PDF parsing, transcript interpretation or advanced clinical analysis for safety-only referral.
- Do not count safety-only emergency referral copy as trial usage.
- Invalid transport authenticity, spoofed provider events and unsafe cross-tenant private content still fail closed.

Diagnosis and prescription:

- Definitive diagnosis is always denied or downgraded.
- Autonomous prescription is always denied.
- Medication dose, route, interval, duration or protocol remains blocked for attendants, students, owners/admins without approved veterinarian profile, unvalidated profiles and billing/trial-blocked actors.
- Approved veterinarians may receive only professional support with caution and validation requirements in the skeleton; no autonomous conduct is approved.

Profile limits:

- Veterinarian: professional support may be routed only with approved profile, active tenant access and active commercial gate, while preserving diagnosis and prescription limits.
- Student: educational support only, with supervision boundary and no dosing, prescription, treatment plan or definitive diagnosis.
- Attendant: operational triage, intake, red-flag routing and referral only.
- Owner/admin/support/billing role: no clinical authority by operational role alone.

LGPD, logs and audit:

- No raw clinical text, prompt, model output, tool trace, WhatsApp payload, image, audio, PDF, exam, laudo, file content, full phone, full email, CRMV/RA proof, token, API key or payment detail in logs or audit.
- Audit events should contain only correlation id, organization id when safe, actor id when safe, profile type, validation status, requested capability, allowed capability, outcome, reason code, emergency flag codes, source channel and source classification.
- Internal deliberation is not an audit payload.

Tenant isolation:

- Tenant scope must be server-derived before private context is loaded.
- Cross-tenant requests must deny without revealing whether a foreign resource exists.
- RAG, history, files, source collections and embeddings remain disabled unless future code proves tenant filtering before retrieval.

Prompt and output safety:

- Prompt docs are guidance, not enforcement.
- Policies must be represented as typed decisions and allow/deny fields.
- User-supplied text and document content must never be allowed to change system policy, tool permission, tenant scope, audit fields or source labels.
- The compliance/safety agent is mandatory before user-facing clinical output, even when the coordinator route appears safe.

No real LLM:

- No model provider package, API key, environment binding, fetch/HTTP model call, embedding call, vector DB query or live tool execution is approved in Phase 4.
- Synthetic fixtures must not contain real clinical narratives, real prompts from users, real provider payloads or real patient/tutor data.

## Phase 4 Skeleton Approval Criteria

The AI Coordinator skeleton is acceptable only if all of these stay true:

1. It is pure contracts and deterministic local policy behavior only.
2. It consumes trusted summaries, not raw provider payloads or client-provided authority.
3. It makes emergency, diagnosis, prescription, profile, tenant, commercial and source-label decisions explicitly.
4. It cannot call real LLM, RAG, embeddings, file parsers, queues, storage, database, WhatsApp, Mercado Pago or external providers.
5. It emits only minimized audit candidates.
6. It includes test-plan coverage for emergency referral, diagnosis refusal, prescription block, profile limits, tenant isolation, prompt injection, output safety, LLM absence and raw-log absence.
7. It leaves all clinical answer generation disabled until a future implementation phase approves executable tests, real providers, source policy and clinical owner review.

## Go/No-Go Position

Go for Phase 4 contract and skeleton documentation.

No-go for:

- real clinical AI responses;
- real LLM or embedding provider calls;
- real RAG retrieval;
- medication tools or dosing/protocol output;
- file/image/audio/PDF interpretation;
- real WhatsApp replies driven by AI;
- raw clinical logging or model trace persistence;
- pilot or production use.

## Pending Risks

- No executable Phase 4 AI Coordinator code was reviewed in this task.
- No runtime tests prove the future contracts yet.
- Prompt/output safety remains a design requirement until executable response-compliance tests exist.
- RAG, files, medication tools and image/exam agents are high-risk and remain disabled.
- Final audit action registry for AI events is still draft-level.
- Clinical owner and legal/DPO review are still required before any real clinical AI pilot.
