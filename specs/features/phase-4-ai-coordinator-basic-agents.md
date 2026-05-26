# Feature Spec - Phase 4 AI Coordinator and Basic Agents

## Goal

Define the AI Coordinator and basic agent skeleton contracts for QuickVet Pro without live LLMs, OpenAI, RAG, embeddings, real database, WhatsApp APIs, queues or Mercado Pago.

The feature prepares the contracts and routing rules needed to convert a normalized WhatsApp event into an internal response plan reviewed by compliance/safety.

## Users and Profiles

The coordinator must preserve profile-specific limits:

- veterinarian validated: may receive cautious differential reasoning and triage planning, without definitive diagnosis or autonomous prescription;
- veterinarian unvalidated: limited to safety triage and validation/onboarding direction;
- veterinary student: educational support and structured reasoning limits, without prescriptive conduct;
- attendant: intake, triage questions, emergency referral and operational escalation only;
- unknown or unresolved sender: onboarding/blocked state or emergency referral-only plan, not clinical AI.

Emergency referral must remain available regardless of ordinary billing/trial limitations.

## Coordinator Input

The coordinator receives a normalized event, not a provider-specific WhatsApp payload.

Required input fields:

- correlation id;
- channel source `whatsapp`;
- normalized event id;
- tenant/organization resolution status;
- user/profile resolution status;
- consent and disclaimer posture when available;
- trial/future paid access posture when available;
- idempotency disposition;
- content type and safe content reference;
- media/file reference when applicable;
- language or locale hint when available;
- audit correlation id;
- safe provider metadata.

The input must not require raw clinical text in logs or durable audit records.

## Coordinator Output

The coordinator produces a response plan, not a final user-facing reply.

Required output fields:

- correlation id;
- intent;
- risk level;
- profile type and validation status;
- access posture;
- agent route;
- required missing information;
- emergency referral requirement;
- veterinarian validation requirement;
- allowed user-facing sections;
- blocked sections;
- source type declarations;
- compliance decision;
- audit summary;
- next handoff.

The output must be safe for a future channel responder to consume only after compliance approval.

## Orchestration Lifecycle

All clinical events must follow this sequence:

1. Receive normalized WhatsApp event.
2. Validate required normalized fields and idempotency disposition.
3. Produce duplicate or malformed operational plan when needed.
4. Run emergency precheck before ordinary billing/trial gating.
5. Create emergency referral plan when severe signs are present or cannot be safely dismissed.
6. Apply access posture for non-emergency clinical processing.
7. Classify intent and risk with deterministic contract rules or test doubles only.
8. Route to triage for clinical safety and missing information.
9. Route to diagnosis-support only when risk, profile and access allow it.
10. Mark RAG, FarmacoVet, exams, image interpretation and cases as unavailable in Phase 4.
11. Consolidate agent outputs into a response plan.
12. Run compliance/safety review.
13. Emit response plan or blocked/operational plan.
14. Record audit-safe metadata only.

## Intent Classes

The coordinator must support these intent classes:

- `emergency_or_urgent_triage`;
- `symptom_triage`;
- `diagnostic_reasoning`;
- `medication_or_dose_question`;
- `exam_or_document_question`;
- `general_education`;
- `administrative_or_access`;
- `unsupported_or_ambiguous`.

Medication, dose, intoxication, interaction and adverse-reaction questions must not call a medication database in Phase 4. They route to triage risk handling and compliance, with FarmacoVet deferred.

## Risk Classes

The coordinator must support these risk classes:

- `emergency`;
- `high`;
- `moderate`;
- `low`;
- `unknown`.

Required behavior:

- `emergency` creates immediate in-person referral plan and disables diagnosis-support;
- `high` prevents reassuring language and requires compliance review;
- `moderate` requires triage before any diagnosis-support;
- `low` can allow educational planning inside profile limits;
- `unknown` asks focused questions and avoids conclusions.

## Emergency Precedence

Emergency handling must happen before ordinary billing/trial checks.

Severe signals include, at minimum:

- difficulty breathing;
- seizures;
- intense bleeding;
- trauma;
- poisoning or intoxication;
- loss of consciousness;
- intense pain;
- suspected gastric torsion;
- urinary obstruction;
- complicated birth;
- shock;
- extreme temperature;
- severe prostration.

When any severe signal is present, the response plan must prioritize immediate in-person veterinary care and avoid diagnosis, dose or remote treatment guidance.

## Triage Agent Contract

### Responsibility

Classify urgency, detect red flags, request missing information and produce safe triage next-step planning.

### Input

- correlation id;
- normalized event safe metadata;
- profile type and validation status;
- access posture;
- content type and content reference;
- intent hint;
- available structured patient context;
- red-flag candidates.

### Output

- risk level;
- red flags;
- missing information;
- triage questions;
- immediate referral flag;
- allowed next step;
- profile limit notes;
- safety flags;
- audit summary.

### Restrictions

- must not diagnose definitively;
- must not prescribe;
- must not provide doses;
- must not recommend invasive conduct;
- must not minimize severe signs or insufficient data.

## Diagnosis-Support Agent Contract

### Responsibility

Support cautious differential reasoning only after triage and only for eligible profiles.

### Input

- correlation id;
- triage output;
- profile type and validation status;
- structured clinical context when available;
- requested reasoning depth;
- source availability flags.

### Output

- differential hypotheses;
- uncertainty notes;
- missing information;
- professional validation requirement;
- disclaimer requirement;
- source type;
- safety flags;
- audit summary.

### Restrictions

- must not produce definitive diagnosis;
- must not prescribe or provide dose;
- must not claim RAG, scientific evidence, medication database, uploaded exam or internal document support in Phase 4;
- must not provide advanced diagnosis-support to attendants, unknown senders or unvalidated clinical contexts;
- must not run when emergency referral is required.

## Compliance and Safety Agent Contract

### Responsibility

Approve, rewrite or block a response plan before any future user-facing reply.

### Input

- correlation id;
- normalized event safe metadata;
- access and profile posture;
- triage output;
- diagnosis-support output when present;
- draft response plan;
- source type declarations;
- emergency, medication and privacy flags.

### Output

- compliance decision;
- final response plan;
- required disclaimers;
- profile limit enforcement notes;
- prescription block status;
- definitive diagnosis block status;
- privacy redaction requirement;
- audit summary;
- handoff notes.

### Restrictions

- must not relax emergency referral;
- must not allow autonomous prescription;
- must not allow definitive diagnosis;
- must not expose internal policy details to the end user;
- must not log or echo sensitive raw content.

## Source Type Requirements

Allowed Phase 4 source types:

- `model_inference_contract_stub`;
- `user_provided_context_reference`;
- `operational_policy`;
- `not_available_in_phase_4`.

Disallowed Phase 4 source types:

- `scientific_evidence`;
- `medication_database`;
- `internal_document`;
- `uploaded_exam`;
- `field_case`.

These disallowed types become possible only after Phase 5+ contracts define retrieval, provenance, tenant isolation, citation and safety tests.

## Audit Requirements

Audit summaries may include:

- correlation id;
- intent;
- risk class;
- profile type;
- validation status;
- access posture;
- route selected;
- compliance decision;
- emergency referral flag;
- blocked reason;
- source type.

Audit summaries must not include:

- raw clinical text;
- captions;
- transcripts;
- image descriptions;
- document contents;
- tutor or animal identifiers;
- full phone numbers;
- full provider ids;
- medication dose request text;
- internal hidden deliberation.

## Error and Disposition Model

Expected dispositions:

- `response_plan_ready`;
- `emergency_referral_only`;
- `blocked_by_profile`;
- `blocked_by_access`;
- `blocked_by_consent`;
- `blocked_by_unsupported_content`;
- `blocked_by_compliance`;
- `duplicate_ignored`;
- `missing_information_required`;
- `phase_5_capability_required`;
- `operational_only`;
- `internal_failure_retriable`.

Dispositions must be safe to log and must not reveal sensitive clinical content.

## Non-Goals

This feature does not:

- implement source code;
- call OpenAI or any LLM;
- call embeddings, RAG or vector DB;
- call FarmacoVet or medication databases;
- connect WhatsApp providers;
- send WhatsApp replies;
- use real database, queues, storage or billing;
- parse real images, audio, PDFs or exams;
- create real prompts for runtime use;
- define production UI behavior.

## Handoff to Phase 5

Phase 5 should add RAG/FarmacoVet planning and contracts on top of the approved coordinator response plan.

Phase 5 must define:

- source registry and provenance;
- tenant-scoped retrieval;
- citation requirements;
- medication safety policy and FarmacoVet ownership;
- allowed medication answer shapes by profile;
- tests for no source found, weak evidence, contradictions and unsafe dose requests;
- compliance rules for evidence and medication claims.
