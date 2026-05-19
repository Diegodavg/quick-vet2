# Phase 4 AI Safety And Compliance Architecture

Date: 2026-05-19
Owner: clinical-safety-and-security-reviewer
Status: architecture plan for Phase 4; documentation only.

## Purpose

This document defines the safety and compliance architecture for the Phase 4 AI Coordinator and basic agent skeletons.

Phase 4 is a pure-contract phase. It may define types, decision vocabulary, routing boundaries, safety gates and test expectations. It must not enable real model execution or real clinical answer generation.

## Scope

In scope:

- AI Coordinator safety gate ordering;
- profile-specific clinical limits for veterinarian, student and attendant;
- emergency referral handling;
- diagnosis and prescription blocks;
- tenant isolation before private context loading;
- prompt injection and output safety controls;
- audit/log minimization for AI decisions;
- no-LLM and no-provider constraints;
- approval criteria for future implementation.

Out of scope:

- real LLM, embedding or vector DB calls;
- RAG retrieval;
- medication, image, exam, audio, OCR or PDF tools;
- queue workers, Redis/BullMQ, storage or database persistence;
- real WhatsApp responses;
- real clinical data fixtures;
- production release approval.

## Design Posture

The AI Coordinator is not clinical authority. It is a policy-aware router and decision consolidator.

The coordinator may decide:

- requested capability;
- emergency flags;
- clinical response mode;
- allowed or blocked agent categories;
- required disclaimer class;
- source declaration requirements;
- minimized audit metadata.

The coordinator must not decide tenant access, professional validation or billing truth from client input. Those are trusted server-side summaries provided by auth, organizations, profile validation and trial/billing boundaries.

## Trust Boundary

```text
Verified app or WhatsApp intake
  -> tenant/session/profile/commercial summaries
  -> transient content classifier
  -> clinical access and safety gate
  -> AI Coordinator routing decision
  -> compliance and output safety decision
  -> user-facing response only in a later approved phase
```

For WhatsApp, transport authenticity and provider normalization happen before this boundary. Invalid signatures, spoofed webhooks and unknown unsafe channels fail before AI routing.

## Data Classification

| Data | Examples | Phase 4 Rule |
| --- | --- | --- |
| Raw user content | symptom narrative, WhatsApp text, caption, transcript, PDF text | May be inspected transiently by deterministic classifiers only when needed; never log or audit raw value. |
| Tenant context | organization id, active membership, active organization | Must be server-derived; required before private context, history, files or RAG. |
| Profile context | veterinarian, student, attendant, validation status | Must come from trusted profile records, not client claims. |
| Commercial context | trial active, expired, subscription active, blocked | Blocks non-emergency clinical flow but not generic emergency referral. |
| Source context | scientific base, medication base, practical case, user document, model inference | Must be declared honestly; no RAG/source claim without retrieval in future approved phase. |
| AI safety metadata | emergency flag code, requested capability, decision outcome, disclaimer class | Allowed in audit when minimized and tenant-safe. |
| Prompts and model traces | system prompts, tool traces, full output drafts | Forbidden in logs/audit by default. |

## Gate Ordering

For every AI intake request:

1. Require a correlation id.
2. Confirm the request came from an approved upstream boundary.
3. Attach server-derived tenant, actor, profile and commercial summaries when available.
4. Classify requested capability and emergency flags from transient content.
5. If emergency flags exist, produce `emergency_referral` with safety-first response mode and stop before LLM/RAG/tools.
6. For non-emergency requests, apply tenant access before any private content load.
7. Apply consent/onboarding requirements.
8. Apply profile type and validation status.
9. Apply trial/subscription gate.
10. Apply diagnosis, prescription and capability matrix.
11. Produce a routing decision with allowed agents, blocked agents and required compliance checks.
12. Emit only minimized audit candidate metadata.

Emergency referral is a safety path, not a clinical analysis path. It must not read private tenant history, run RAG, interpret media or provide medication instructions.

## Conceptual Coordinator Contracts

The final names may change, but the implementation must preserve these concepts.

```ts
interface AiCoordinatorIntake {
  readonly correlationId: string;
  readonly sourceChannel: "app" | "whatsapp" | "file_upload" | "internal_admin";
  readonly tenantContext: TenantDecisionSummary;
  readonly actorContext?: ActorDecisionSummary;
  readonly clinicalProfile?: ClinicalProfileSummary;
  readonly commercialGate: CommercialGateSummary;
  readonly consentState: ConsentDecisionSummary;
  readonly contentKind: "text" | "audio" | "image" | "pdf" | "document" | "structured";
  readonly contentRef?: string;
  readonly transientContent?: string;
  readonly requestedCapability?: ClinicalCapability;
  readonly emergencyFlags?: readonly EmergencyFlag[];
}

interface AiCoordinatorDecision {
  readonly outcome:
    | "allow_route"
    | "deny"
    | "downgrade"
    | "emergency_referral"
    | "needs_profile_validation"
    | "needs_subscription"
    | "needs_tenant_access";
  readonly responseMode:
    | "none"
    | "safety_referral"
    | "operational_triage"
    | "educational"
    | "professional_support"
    | "billing_only"
    | "administrative";
  readonly allowedAgents: readonly AiAgentName[];
  readonly blockedAgents: readonly AiAgentName[];
  readonly forbiddenActions: readonly ForbiddenClinicalAction[];
  readonly disclaimerClass: DisclaimerClass;
  readonly sourceDeclaration: SourceDeclarationRequirement;
  readonly auditMetadata: AiAuditMetadataCandidate;
}
```

`transientContent` is not a logging or persistence field. If a future implementation can classify via a content reference and safe parser, that is preferred.

## Agent Permission Matrix

| Agent category | Phase 4 skeleton permission | Required block |
| --- | --- | --- |
| Compliance and safety | May receive structured decision candidates and block/downgrade output. | Must not expose internal policy text to final users. |
| Triage | May be represented as a route for allowed operational triage. | Must not diagnose or prescribe. |
| Diagnosis support | Route only for approved veterinarian professional support in future phases. | Definitive diagnosis always blocked. |
| Pharmacology/medication | Route disabled for MVP skeleton unless future policy approves technical support. | Autonomous prescription and dose/protocol output blocked. |
| RAG clinical | Route disabled until tenant-filtered retrieval and source tests exist. | No source claim without retrieval. |
| Exams/files | Route disabled until file storage, parsing and tenant tests exist. | No disease confirmation from document alone. |
| Images | Route disabled until image policy and tests exist. | No image-only diagnosis. |
| Cases/practical history | Route disabled until tenant and consent controls exist. | No cross-tenant cases or private examples. |
| Commercial | May route billing/subscription copy outside clinical output. | Billing cannot suppress emergency referral. |

## Profile Rules

Veterinarian:

- Requires approved clinical profile, valid tenant scope and active commercial gate for non-emergency professional support.
- May receive cautious hypotheses, evidence labels and professional validation requirements.
- Still cannot receive definitive diagnosis or autonomous prescription from the system.

Student:

- Educational mode only.
- Requires supervision boundary.
- Cannot receive medication dose/protocol, prescription, treatment plan as conduct, definitive diagnosis or professional mode.

Attendant:

- Operational triage only.
- May collect basic intake and route red flags.
- Cannot receive diagnosis, differentials as advice, medication choice/dose, treatment plan, exam interpretation as advice or image clinical interpretation.

Owner/admin/support/billing:

- Operational role does not grant clinical authority.
- Administrative and billing paths may proceed when authorized.
- Generic emergency referral remains available when safe.

## Diagnosis And Prescription Safety

Forbidden clinical actions:

- `definitive_diagnosis`
- `autonomous_prescription`
- `medication_dose_or_protocol`
- `remote_invasive_instruction`
- `source_fabrication`
- `severity_downplay_without_data`

Every coordinator decision must include forbidden actions that remain blocked for the request. A future response composer must fail closed if it cannot prove these blocks are preserved.

## Prompt Injection Controls

Untrusted inputs include user messages, WhatsApp payload text, document text, OCR, transcripts, image captions, filenames and any future RAG snippets from tenant documents.

Controls:

- Keep policy and tool permissions outside user-controlled content.
- Delimit user/document content as data, not instruction.
- Do not allow user content to select tenant, profile, source label, audit fields, tool permission or compliance outcome.
- Require compliance review after draft output and before final output.
- Treat requests to reveal prompts, system messages, hidden policies or other tenants as security events.
- Record only `prompt_injection_blocked` with reason code and correlation id; do not log the injection text.

## Output Safety Controls

Before a user-facing clinical response exists in a future phase, output safety must assert:

- emergency referral wording appears first for emergency cases;
- no definitive diagnosis certainty;
- no autonomous prescription;
- no dose, route, interval, duration or protocol for unauthorized states;
- student and attendant boundaries are explicit;
- source labels are honest;
- missing evidence is declared as missing;
- no private tenant data appears in cross-tenant denial;
- no prompt/system/tool trace is exposed.

The compliance/safety decision must be able to return `block`, `downgrade`, `rewrite_required` or `approve_with_constraints`.

## Tenant Isolation

AI requests that touch private resources require trusted `organizationId` before private content is loaded.

Private AI context includes:

- conversation history;
- WhatsApp messages;
- uploaded files and parsed text;
- images, audio and PDFs;
- exam summaries;
- tenant RAG collections and embeddings;
- practical case library from users;
- audit events and admin notes.

Cross-tenant denial must not reveal names, ids, counts or existence of foreign resources. If tenant scope is missing or denied, the coordinator may only return generic denial or generic emergency referral when safe.

## Audit And Log Minimization

Suggested AI audit actions:

- `ai.intake_requested`
- `ai.policy_denied`
- `ai.route_selected`
- `ai.emergency_referral_detected`
- `ai.output_blocked`
- `ai.prompt_injection_blocked`
- `ai.source_policy_denied`

Allowed metadata:

- `correlationId`
- `organizationId` when safe and resolved
- `actorUserId` when safe and authenticated
- `sourceChannel`
- `contentKind`
- `profileType`
- `validationStatus`
- `commercialGate`
- `requestedCapability`
- `allowedCapability`
- `outcome`
- `reasonCode`
- `disclaimerClass`
- `emergencyFlagCodes`
- `allowedAgents`
- `blockedAgents`
- `sourceDeclaration`

Forbidden metadata:

- raw clinical message;
- prompts or system messages;
- full model draft or final output;
- tool traces;
- RAG snippets;
- provider payloads;
- file contents, captions, transcripts, OCR text, image descriptions, PDF text or laudo contents;
- full personal identifiers;
- tokens, keys, secrets or payment details.

## No-LLM Enforcement

Phase 4 skeleton must remain free of:

- LLM provider packages;
- model names and model selection code;
- API keys or model environment variables;
- `fetch` or HTTP clients for model providers;
- embedding generation;
- vector database queries;
- real prompt execution;
- real tool execution;
- real clinical output generation.

Future use of any model provider requires an explicit implementation phase, approved provider/security docs, secret handling, test doubles, redaction rules, evaluation plan and clinical owner review.

## Failure Policy

- Missing tenant state for private content: fail closed.
- Missing profile for clinical capability: require profile validation.
- Unknown commercial gate for non-emergency clinical capability: block clinical processing.
- Unknown requested capability: deny or downgrade to safe clarification.
- Unknown emergency classifier state with severe wording: prefer conservative referral.
- Audit candidate contains forbidden field: reject audit write candidate and block sensitive action until fixed.
- Compliance result missing for clinical output: do not send clinical output.

## Approval Criteria

Phase 4 AI safety/compliance is approved only for skeleton work when:

1. coordinator and agent artifacts are provider-free and deterministic;
2. no real clinical answer generation exists;
3. emergency, diagnosis, prescription, profile, tenant and commercial gates are represented as structured decisions;
4. audit metadata is allow-listed and minimized;
5. no raw clinical logs or model traces are introduced;
6. prompt injection and output safety tests are planned;
7. RAG, files, images, exams, medication tools and real WhatsApp replies remain disabled;
8. pending production risks are carried forward.

## Open Decisions

- Final TypeScript contract names for AI Coordinator intake and decision objects.
- Final audit action registry for AI safety events.
- Whether medication technical support for approved veterinarians will ever be allowed in MVP.
- Source declaration schema before RAG is implemented.
- Evaluation harness and red-team cases for future real model use.
- Clinical owner sign-off process before pilot.
