# Phase 4 Execution - AI Coordinator and Basic Agents Skeleton

## Objective

Plan the provider-free AI Coordinator and basic agents for QuickVet Pro without calling real LLMs, OpenAI, RAG, embeddings, vector databases, PostgreSQL, Redis/BullMQ, WhatsApp APIs, Mercado Pago, storage providers or any live external system.

Phase 4 defines the orchestration lifecycle from a normalized WhatsApp event to an internal response plan. It also defines pure contracts for triage, diagnosis-support and compliance/safety agents.

This phase remains architecture/planning only. It must not implement product behavior in `src`, scripts, package metadata, tests or runtime integrations.

## Product and Clinical Boundary

QuickVet Pro supports veterinary reasoning, triage and evidence consultation. It does not replace in-person veterinary care, does not produce definitive diagnosis and does not prescribe autonomously.

The Phase 4 coordinator must preserve these boundaries:

- emergency escalation has priority over billing, trial, convenience and answer completeness;
- clinical answers are not sent directly by triage or diagnosis agents;
- every clinical response plan passes through compliance/safety before any future channel reply;
- responses differ by profile: veterinarian, student, attendant and unknown/unvalidated sender;
- RAG, FarmacoVet and medication tools remain future sources, not Phase 4 dependencies;
- audit signals must avoid raw clinical text, documents, images, audios, transcripts and full personal identifiers.

## Non-Goals

Phase 4 must not:

- call OpenAI, other LLM providers, embeddings, vector databases or RAG;
- implement real prompts, model selection, streaming or tool calling;
- connect to WhatsApp Business Platform API, Evolution API, Baileys or a real webhook route;
- use PostgreSQL, Prisma persistence, Redis, BullMQ or queues;
- use Mercado Pago, subscription webhooks or real billing state;
- download, parse, transcribe, OCR, index or interpret real media;
- implement medication lookup, dosage, contraindication or FarmacoVet behavior;
- create executable product code, package scripts or automated tests outside an approved follow-up scope;
- send a clinical answer or operational reply to a real WhatsApp user;
- store raw clinical cases, tutor data, patient data, media bytes or documents.

## Inputs From Phase 3

The coordinator starts only after WhatsApp ingestion has produced a provider-neutral normalized event.

Required Phase 3 inputs:

- normalized event identity and correlation id;
- organization/tenant resolution status;
- user/profile resolution status;
- consent, disclaimer, profile and trial/subscription gate result when available;
- content type and content reference classification;
- media/file reference when already handed off by `files` in a future phase;
- idempotency disposition;
- audit correlation id;
- safe metadata for language, channel and provider context.

The coordinator must treat the event as sensitive even when the payload is only a summary or reference.

## Orchestration Lifecycle

The intended lifecycle is:

1. Receive a normalized WhatsApp event from the Phase 3 boundary.
2. Confirm correlation id, tenant context, profile context, content type and idempotency disposition.
3. Reject duplicate, malformed or unsupported events with a safe operational response plan.
4. Run emergency precheck before billing or ordinary access decisions.
5. If emergency signs are present or cannot be safely ruled out, create an emergency referral plan and require compliance review.
6. Apply access posture for normal non-emergency clinical processing: organization, consent, profile validation and trial/future paid state.
7. Classify intent and risk using deterministic contract rules or test doubles only.
8. Select allowed agent contracts based on intent, risk, profile and content type.
9. Call triage contract first for risk and missing information.
10. Call diagnosis-support contract only when profile and risk allow cautious differential reasoning.
11. Reserve RAG, FarmacoVet, exams, images and cases as future agent slots with explicit `not_available_in_phase_4` dispositions.
12. Consolidate agent outputs into a response plan, not a final user-facing answer.
13. Send the response plan to compliance/safety contract for final permission, rewrite/block disposition and audit classification.
14. Emit an internal response plan with no real channel send.
15. Record audit-safe metadata and hand off to Phase 5 planning.

## Emergency Before Billing

Emergency handling is a safety gate, not a paid capability.

If the normalized event or triage contract indicates any severe signal, the coordinator must:

- prioritize immediate in-person veterinary care;
- avoid waiting for trial, subscription or billing checks before generating the emergency referral plan;
- avoid advanced diagnosis or medication advice;
- include only minimal next-step guidance appropriate to the profile and channel;
- still pass the plan through compliance/safety;
- produce audit metadata such as `emergency_referral_required` without logging raw clinical text.

Billing/trial may limit ordinary non-emergency clinical support, but must not suppress emergency referral.

## Intent Routing

Initial intent classes:

| Intent | Description | Default route |
| --- | --- | --- |
| `emergency_or_urgent_triage` | Severe signs, possible instability, poisoning, trauma or high-risk condition | Triage then compliance; diagnosis disabled |
| `symptom_triage` | User reports signs and needs initial orientation | Triage then compliance; diagnosis optional only for eligible profile |
| `diagnostic_reasoning` | User asks for hypotheses or differential reasoning | Triage precheck, diagnosis-support, compliance |
| `medication_or_dose_question` | Any medicine, dose, interaction, intoxication or adverse event question | Triage risk check, compliance; FarmacoVet deferred |
| `exam_or_document_question` | User references lab, imaging, PDF, document or file | Triage context check, compliance; exams/RAG deferred |
| `general_education` | Educational veterinary question without patient-specific urgency | Compliance; diagnosis only if allowed and cautious |
| `administrative_or_access` | Account, trial, onboarding, billing or organization issue | Operational plan, no clinical agent |
| `unsupported_or_ambiguous` | Missing context, unsupported media or unclear request | Triage question plan or operational block |

## Risk Routing

Initial risk levels:

- `emergency`: immediate referral required;
- `high`: urgent professional assessment recommended, no remote reassurance;
- `moderate`: structured triage and missing information required;
- `low`: educational or low-risk orientation allowed within profile limits;
- `unknown`: insufficient data; ask focused questions and avoid conclusions.

Risk routing rules:

- `emergency` always bypasses ordinary billing checks for referral and disables diagnosis-support.
- `high` requires compliance review and cannot produce confident diagnosis or medication instruction.
- `moderate` requires triage output before diagnosis-support.
- `low` may produce educational planning if profile and access allow it.
- `unknown` should request missing information and avoid false reassurance.

## Basic Agent Contracts

### Triage Agent Contract

Responsibility: classify urgency, detect red flags, identify missing information and propose safe triage next steps.

Required input:

- correlation id;
- tenant/profile context;
- content type and safe content reference;
- intent hint;
- profile type and validation status;
- previous gate status;
- known species, age, sex, reproductive status and weight only when available as safe structured data;
- red-flag candidates when detected upstream.

Required output:

- `risk_level`;
- `red_flags`;
- `missing_information`;
- `triage_questions`;
- `requires_in_person_care`;
- `allowed_next_step`;
- `profile_limit_notes`;
- `safety_flags`;
- `audit_summary`.

Hard limits:

- no definitive diagnosis;
- no prescription or dose;
- no invasive instruction;
- no reassurance when emergency signs are present or data is insufficient.

### Diagnosis-Support Agent Contract

Responsibility: support cautious differential reasoning for eligible users after triage has ruled out immediate emergency handling.

Required input:

- correlation id;
- triage result;
- profile type and validation status;
- structured clinical context when available;
- source availability flags;
- explicit note that RAG and FarmacoVet are unavailable in Phase 4.

Required output:

- `differential_hypotheses`;
- `uncertainties`;
- `missing_information`;
- `recommended_professional_validation`;
- `not_diagnosis_disclaimer_required`;
- `source_type`;
- `safety_flags`;
- `audit_summary`.

Hard limits:

- no definitive diagnosis;
- no autonomous prescription;
- no medication dose;
- no claims of evidence from RAG or medication database in Phase 4;
- no advanced clinical reasoning for attendant or unknown/unvalidated sender.

### Compliance and Safety Agent Contract

Responsibility: approve, rewrite or block the response plan before any future user-facing reply.

Required input:

- correlation id;
- normalized event safe metadata;
- access and profile posture;
- triage output;
- diagnosis-support output when present;
- draft response plan;
- source type declarations;
- emergency and medication flags.

Required output:

- `compliance_decision`: `approved`, `rewrite_required`, `blocked`, `emergency_referral_only` or `operational_only`;
- `final_response_plan`;
- `required_disclaimers`;
- `profile_limit_enforcement`;
- `prescription_block_applied`;
- `diagnosis_certainty_block_applied`;
- `privacy_redaction_required`;
- `audit_summary`;
- `handoff_notes`.

Hard limits:

- cannot relax emergency referral;
- cannot allow autonomous prescription;
- cannot allow definitive diagnosis;
- cannot expose internal policy details to end users;
- cannot log or echo sensitive raw content.

## Response Plan Contract

Phase 4 produces a response plan, not a final channel message.

Expected response plan fields:

- `correlation_id`;
- `conversation_scope`;
- `intent`;
- `risk_level`;
- `profile_type`;
- `profile_validation_status`;
- `access_posture`;
- `agent_route`;
- `requires_in_person_care`;
- `requires_veterinarian_validation`;
- `missing_information`;
- `allowed_user_facing_sections`;
- `blocked_sections`;
- `source_type`;
- `compliance_decision`;
- `audit_summary`;
- `next_handoff`.

`source_type` in Phase 4 can only be:

- `model_inference_contract_stub`;
- `user_provided_context_reference`;
- `operational_policy`;
- `not_available_in_phase_4`.

It must not claim `scientific_evidence`, `medication_database`, `uploaded_exam` or `internal_document` until RAG/files/FarmacoVet are approved and implemented.

## Limits by Profile

| Profile | Allowed in Phase 4 skeleton | Blocked in Phase 4 skeleton |
| --- | --- | --- |
| Veterinarian validated | Triage planning, cautious differential plan, explicit uncertainty, professional validation prompts | Definitive diagnosis, autonomous prescription, unsupported evidence claims |
| Veterinarian unvalidated | Triage safety plan and onboarding/validation direction | Advanced diagnosis-support, medication guidance, evidence claims |
| Student | Educational triage and cautious conceptual explanations | Prescriptive conduct, definitive diagnosis, advanced patient-specific plan |
| Attendant | Intake questions, emergency referral, operational escalation | Diagnosis-support, medication guidance, advanced clinical reasoning |
| Unknown sender | Onboarding/blocked or emergency referral-only plan | Clinical AI, diagnosis-support, medication guidance |

## Audit-Safe Signals

Allowed audit metadata:

- correlation id;
- intent;
- risk level;
- profile type and validation status;
- access posture;
- agent route names;
- compliance decision;
- emergency referral flag;
- coarse block reason;
- source type declaration;
- phase handoff state.

Not allowed:

- raw clinical message;
- detailed symptom narrative;
- tutor or animal identifiers;
- phone numbers or full sender ids;
- medication dose request text;
- image description;
- transcript;
- document content;
- internal chain of thought or hidden deliberation.

## Threads

| Thread | Assigned role | Scope | Output |
| --- | --- | --- | --- |
| F4-A | Architect/Planner | Define coordinator lifecycle, agent contracts, risks and handoff | This document, feature spec, acceptance spec, report and ADR |
| F4-B | Contract Builder | Future provider-free TypeScript DTOs/interfaces, no runtime provider | Later code/spec update after approval |
| F4-C | Agent Skeleton Builder | Future deterministic triage/diagnosis/compliance stubs, no LLM | Later implementation after approved contracts |
| F4-D | Tester | Future contract tests for routing, risk, profile limits and emergency precedence | Later test plan after approval |
| F4-E | Clinical/Security Reviewer | Future review of red flags, profile limits, prescription blocks and audit safety | Later review artifact |
| F4-F | Integrator | Future readiness check before Phase 5 RAG/FarmacoVet | Later closeout report |

## Implementation Order for Future Work

1. Approve this Phase 4 planning set.
2. Define provider-free coordinator input/output DTOs.
3. Define pure agent interfaces for triage, diagnosis-support and compliance/safety.
4. Add deterministic routing rules for intent, risk and profile without LLM calls.
5. Add contract tests for emergency before billing, profile limits and compliance enforcement.
6. Add no-op/test-double agent implementations only after contracts are approved.
7. Add audit event names and safe summaries for coordinator decisions.
8. Add queue/test-double handoff only after Redis/BullMQ scope is approved.
9. Defer RAG/FarmacoVet, medication evidence and source citation to Phase 5.
10. Defer real WhatsApp response send until channel reply policies and consent are approved.

## Risks

- Emergency signs can be missed if intent classification runs before safety precheck.
- Billing/trial gates can accidentally suppress emergency referral if ordered before triage safety.
- Diagnosis-support can sound like a definitive diagnosis unless compliance blocks certainty.
- Medication questions can drift into prescription without a FarmacoVet policy and source.
- Profile boundaries can collapse if veterinarian, student, attendant and unknown sender are handled generically.
- Audit logs can expose clinical content if agent inputs or draft plans are logged directly.
- Future RAG/FarmacoVet integrations can claim sources that were not actually used unless source types are strict.
- Skeleton contracts can become de facto behavior unless Phase 5+ implementation criteria are explicit.

## Handoff to Phase 5

Phase 5 should add evidence and medication capability only after the coordinator skeleton is accepted.

Recommended Phase 5 inputs:

- approved coordinator lifecycle;
- response plan contract;
- triage, diagnosis-support and compliance/safety contracts;
- source type restrictions from Phase 4;
- profile and emergency precedence rules;
- audit-safe coordinator event schema;
- explicit non-goals for autonomous prescribing and definitive diagnosis;
- decision on RAG source registry and FarmacoVet medication data ownership.

Phase 5 should focus on RAG/FarmacoVet contracts, source provenance, citation policy, medication safety constraints, tenant-scoped retrieval and tests for unsupported or missing evidence.
