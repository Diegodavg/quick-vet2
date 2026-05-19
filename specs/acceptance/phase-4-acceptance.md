# Acceptance - Phase 4 AI Coordinator and Basic Agents

## General

- Phase 4 remains documentation/specification unless a later approved task explicitly unlocks implementation.
- No product code, runtime scripts, package metadata or executable tests are required by this phase.
- No OpenAI, LLM, embeddings, RAG, vector DB, WhatsApp API, database, queue, storage or Mercado Pago runtime is connected.
- No credentials, tokens, app secrets, webhook secrets or private keys are added.
- No real clinical data, images, audios, PDFs, tutor records or patient records are required.
- Clinical boundaries remain: support/triage only, no definitive diagnosis, no autonomous prescription and emergency escalation for severe cases.

## Input Boundary

- The coordinator consumes normalized WhatsApp events, not raw provider payloads.
- Required normalized fields are documented: correlation id, channel, tenant posture, profile posture, access posture, content type, idempotency disposition and audit correlation id.
- Provider-specific details remain outside clinical domain routing.
- Raw clinical content is not required in durable logs or audit events.

## Orchestration Lifecycle

- A documented lifecycle exists from normalized event to response plan.
- Duplicate, malformed or unsupported events produce safe operational plans.
- Emergency precheck happens before ordinary billing/trial gating.
- Non-emergency clinical processing applies organization, consent, profile and trial/future paid access posture.
- Triage runs before diagnosis-support for clinical requests.
- Diagnosis-support runs only when risk, profile and access allow it.
- Compliance/safety review is mandatory before any future user-facing clinical reply.
- Phase 4 produces a response plan, not a sent WhatsApp reply.

## Emergency Precedence

- Emergency referral cannot be blocked by ordinary billing, trial or subscription state.
- Severe signs produce an immediate in-person care recommendation plan.
- Emergency plans do not include definitive diagnosis, dose or remote treatment instruction.
- Emergency plans still pass through compliance/safety.
- Emergency audit summaries use safe flags and do not include raw clinical content.

## Intent Routing

- The spec defines routing for emergency/urgent triage, symptom triage, diagnostic reasoning, medication or dose questions, exam/document questions, general education, administrative/access and unsupported/ambiguous inputs.
- Medication or dose questions do not call medication tools in Phase 4.
- Exam/document questions do not call RAG, OCR, parsing or document interpretation in Phase 4.
- Administrative/access inputs do not invoke clinical agents unless an emergency signal is present.
- Ambiguous inputs prefer missing-information questions over confident conclusions.

## Risk Routing

- The spec defines `emergency`, `high`, `moderate`, `low` and `unknown` risk classes.
- Emergency risk disables diagnosis-support.
- High risk requires compliance review and avoids reassurance.
- Moderate risk requires triage before diagnosis-support.
- Low risk remains bounded by profile and access posture.
- Unknown risk asks focused questions and avoids conclusions.

## Triage Contract

- The triage agent contract has documented responsibility, input, output and restrictions.
- Triage output includes risk level, red flags, missing information, triage questions, referral flag, allowed next step, profile notes, safety flags and audit summary.
- Triage cannot provide definitive diagnosis.
- Triage cannot prescribe or provide doses.
- Triage cannot recommend invasive conduct.
- Triage cannot minimize severe signs or insufficient data.

## Diagnosis-Support Contract

- The diagnosis-support agent contract has documented responsibility, input, output and restrictions.
- Diagnosis-support output includes differential hypotheses, uncertainty notes, missing information, professional validation requirement, disclaimer requirement, source type, safety flags and audit summary.
- Diagnosis-support cannot produce definitive diagnosis.
- Diagnosis-support cannot prescribe or provide doses.
- Diagnosis-support cannot claim RAG, scientific evidence, medication database, uploaded exam or internal document support in Phase 4.
- Diagnosis-support is disabled for emergencies, attendants, unknown senders and unvalidated clinical contexts.

## Compliance and Safety Contract

- The compliance/safety contract has documented responsibility, input, output and restrictions.
- Compliance output includes decision, final response plan, disclaimers, profile limit enforcement, prescription block, diagnosis certainty block, privacy redaction, audit summary and handoff notes.
- Compliance cannot relax emergency referral.
- Compliance cannot allow autonomous prescription.
- Compliance cannot allow definitive diagnosis.
- Compliance cannot expose internal policy details to the end user.
- Compliance cannot log or echo sensitive raw content.

## Profile Limits

- Validated veterinarians may receive cautious differential response planning within safety limits.
- Unvalidated veterinarians are limited to safety triage and validation/onboarding direction.
- Students receive educational and supervised-style limits, not prescriptive conduct.
- Attendants receive intake, triage questions, emergency referral and operational escalation only.
- Unknown senders receive onboarding/blocked or emergency referral-only plans.
- Profile limits are enforced before diagnosis-support and again by compliance.

## Response Plan Contract

- The response plan contract includes correlation id, intent, risk, profile, access posture, route, missing information, emergency flag, validation requirement, allowed sections, blocked sections, source types, compliance decision, audit summary and next handoff.
- The response plan is not a final channel message.
- The response plan is only eligible for future sending after compliance approval.
- Blocked sections are explicit when diagnosis, medication, evidence or unsupported capability is requested.

## Source Type Restrictions

- Phase 4 allows only `model_inference_contract_stub`, `user_provided_context_reference`, `operational_policy` and `not_available_in_phase_4`.
- Phase 4 cannot claim `scientific_evidence`, `medication_database`, `internal_document`, `uploaded_exam` or `field_case`.
- RAG and FarmacoVet source claims are deferred to Phase 5+.
- Missing future capability produces a safe `phase_5_capability_required` or similar disposition.

## Audit and Logging

- Audit summaries use correlation ids, safe metadata and disposition codes.
- Audit summaries may include intent, risk, profile, validation status, access posture, route, compliance decision and emergency flag.
- Logs do not include raw clinical text, captions, transcripts, image descriptions, document contents, tutor or animal identifiers, full phone numbers, provider ids, medication dose request text or internal hidden deliberation.
- Sensitive identifiers are masked, hashed or replaced by internal references.

## Non-Goals Enforcement

- Acceptance does not require a running coordinator.
- Acceptance does not require real agent implementations.
- Acceptance does not require LLM calls, prompt execution or tool calling.
- Acceptance does not require database migrations.
- Acceptance does not require Redis, BullMQ or queue jobs.
- Acceptance does not require WhatsApp replies or live webhooks.
- Acceptance does not require Mercado Pago, billing webhooks or subscription state.
- Acceptance does not require RAG/FarmacoVet implementation.

## Documentation Readiness

- `docs/operations/phase-4-execution.md` documents execution plan, lifecycle, risks and Phase 5 handoff.
- `docs/operations/phase-4-report.md` documents completion, boundaries and validation.
- `specs/features/phase-4-ai-coordinator-basic-agents.md` documents feature requirements.
- `specs/acceptance/phase-4-acceptance.md` documents acceptance criteria.
- `docs/architecture/decisions.md` records a small ADR for the provider-free coordinator skeleton decision.
