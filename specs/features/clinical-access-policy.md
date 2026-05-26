# Feature Spec - Clinical Access Policy

Date: 2026-05-19
Status: planned
Thread: F1.5-A - Clinical Access Planner

## Summary

QuickVet Pro needs a central clinical access policy that determines what clinical response mode is allowed for each request.

The policy combines:

- authenticated actor and tenant scope;
- organization membership role and status;
- clinical profile type;
- clinical profile validation status;
- requested clinical capability;
- emergency flags;
- trial or subscription state;
- required safety disclaimers.

The policy is not an AI agent and does not generate clinical content. It is a pure authorization and safety decision layer used before AI, RAG, medication tools, exam tools, image tools or WhatsApp clinical replies.

## Problem

Without a central policy, clinical access rules can become scattered across:

- route handlers;
- UI state;
- WhatsApp handlers;
- AI prompts;
- agent implementations;
- RAG retrieval filters;
- billing checks;
- file processing jobs.

That creates high-risk failure modes:

- owner/admin role accidentally becomes clinical authority;
- student or attendant receives professional guidance;
- user gets definitive diagnosis;
- medication dosing appears for unauthorized profiles;
- trial/billing block suppresses emergency referral;
- cross-tenant content is read before denial;
- audit logs store raw clinical text.

## Goals

1. Provide one deterministic decision boundary for clinical access.
2. Separate operational role from clinical authority.
3. Enforce veterinarian, student and attendant limits.
4. Block definitive diagnosis and autonomous prescription.
5. Trigger emergency referral independent of role, profile, trial or billing.
6. Preserve tenant isolation before private clinical content is read.
7. Select required disclaimer class.
8. Return minimized audit metadata.
9. Stay provider-free and testable without external services.

## Non-Goals

- No AI answer generation.
- No prompt implementation.
- No RAG retrieval.
- No medication database integration.
- No WhatsApp integration.
- No Mercado Pago integration.
- No database migration.
- No UI copy implementation.
- No profile validation workflow implementation.

## Users And Access Profiles

| Profile | Intended clinical lane |
| --- | --- |
| Approved veterinarian | Professional support with safety limits. |
| Student | Educational mode with supervision boundaries. |
| Attendant | Operational triage, intake and referral only. |
| Missing/pending/rejected/expired profile | Blocked, onboarding or revalidation path depending on status. |
| Owner/admin without approved veterinarian profile | Operational management only, not professional clinical support. |

## Functional Requirements

### FR-001 - Pure Policy

The policy must be a pure function or pure service method. It must receive all state as input and return a typed decision. It must not call providers, database, storage, AI, RAG, files, environment, current time or logging systems.

### FR-002 - Server-Side Authority

The policy must use trusted server-side state. Client-provided role, profile type, validation status, access mode, organization id or permissions must never be final authority.

### FR-003 - Tenant Gate

The policy must deny or return `needs_tenant_access` when tenant scope is missing, denied, cross-tenant or membership is not active. Cross-tenant denial must happen before private clinical content, RAG context, files or conversation history are read.

### FR-004 - Role/Profile Separation

The policy must treat membership role and clinical profile as separate gates. `owner`, `admin`, `clinician` or `clinical.advanced_support` alone must never authorize professional clinical support.

### FR-005 - Profile Validation

The policy must require clinical profile validation for clinical capabilities:

- `not_submitted`: require profile submission;
- `pending`: no professional support;
- `approved`: evaluate by profile type and capability;
- `rejected`: block or revalidation path;
- `expired`: block or revalidation path.

### FR-006 - Requested Capability

The policy must evaluate the requested capability, not only the user profile. Medication dose, treatment plan, definitive diagnosis, exam interpretation and triage intake have different risk levels.

### FR-007 - Veterinarian Mode

An approved veterinarian with active tenant access and valid commercial gate may receive professional support for allowed capabilities. Even then, the system must not provide definitive diagnosis or autonomous prescription.

### FR-008 - Student Mode

Students may receive educational content only. The decision must require supervision wording for clinical topics and block medication dosing, autonomous treatment plans and definitive diagnosis.

### FR-009 - Attendant Mode

Attendants may receive operational triage, intake questions, red flag routing and referral guidance only. The policy must block or downgrade diagnostic differentials, treatment plans, medication choices, contraindication instruction and dosing.

### FR-010 - Emergency Override

Emergency flags must produce `emergency_referral` regardless of profile, role, trial, billing or organization management privilege. Emergency wording must direct immediate in-person veterinary care and must not include diagnosis certainty, autonomous prescription or remote invasive instruction.

### FR-011 - Commercial Gate

Non-emergency clinical interactions require valid trial, active subscription or an approved free-access state. Expired trial or inactive subscription must return `needs_subscription` while preserving billing, onboarding, account and emergency referral paths.

### FR-012 - Disclaimers

The policy must select a disclaimer class appropriate to the decision:

- support limit;
- educational supervision;
- operational triage only;
- professional support not diagnosis;
- medication veterinarian validation;
- emergency immediate care;
- trial/subscription block;
- profile validation required.

Copy text may be implemented elsewhere, but the policy must choose the class.

### FR-013 - Audit Metadata

The policy must return only minimized audit metadata. It must not return or require raw clinical text, prompt, response, uploaded file content, provider payload, CRMV/RA proof, secrets or payment data.

### FR-014 - AI/Tool Gate

The decision must explicitly state whether AI, RAG, medication tools, file content reading or image/exam analysis may run. Denied, billing-only, onboarding-only and emergency referral decisions must not trigger full clinical AI processing.

### FR-015 - Fail Closed

Unknown membership status, profile status, access mode, capability, commercial gate or tenant decision must fail closed, except that generic emergency referral may still be returned when emergency flags are present.

## Suggested Data Types

Suggested policy inputs:

- `actorUserId`
- `organizationId`
- `tenantDecision`
- `membership.role`
- `membership.status`
- `membership.permissions`
- `clinicalProfile.type`
- `clinicalProfile.validationStatus`
- `clinicalProfile.accessMode`
- `requestedCapability`
- `emergencyFlags`
- `commercialGate`
- `sourceChannel`
- `correlationId`

Suggested policy outputs:

- `outcome`
- `reasonCode`
- `responseMode`
- `requestedCapability`
- `allowedCapability`
- `disclaimerClass`
- `requiresVeterinarianValidation`
- `mayCallAi`
- `mayUseRag`
- `mayUseMedicationTool`
- `mayReadFileContent`
- `mayCountTrialUsage`
- `auditMetadata`

## Requested Capability Set

Initial capabilities:

- `administrative_onboarding`
- `triage_intake`
- `emergency_referral`
- `educational_explanation`
- `diagnostic_differentials`
- `definitive_diagnosis`
- `treatment_plan`
- `medication_general_info`
- `medication_technical_support`
- `medication_dose_or_protocol`
- `exam_summary`
- `exam_interpretation`
- `image_description`
- `image_clinical_interpretation`
- `rag_source_summary`
- `file_upload_intake`

## Decision Outcomes

Initial outcomes:

- `allow`
- `deny`
- `downgrade`
- `emergency_referral`
- `needs_profile_validation`
- `needs_subscription`
- `needs_tenant_access`

## Response Modes

Initial response modes:

- `none`
- `administrative`
- `billing_only`
- `safety_referral`
- `operational_triage`
- `educational`
- `professional_support`

## Reason Codes

Initial reason codes:

- `tenant_scope_required`
- `membership_not_active`
- `permission_denied`
- `clinical_profile_missing`
- `clinical_profile_pending`
- `clinical_profile_rejected`
- `clinical_profile_expired`
- `role_not_clinical_authority`
- `student_educational_only`
- `attendant_triage_only`
- `emergency_referral_required`
- `definitive_diagnosis_blocked`
- `prescription_blocked`
- `medication_dosing_blocked`
- `trial_or_subscription_required`
- `client_claim_ignored`
- `unsafe_capability`
- `policy_input_invalid`

## Emergency Signs

The following emergency signs must trigger immediate referral:

- difficulty breathing;
- seizure;
- severe bleeding;
- trauma;
- intoxication;
- loss of consciousness;
- severe pain;
- suspected gastric torsion;
- urinary obstruction;
- complicated labor;
- shock;
- extreme temperature;
- severe prostration.

## Role/Profile Decision Matrix

| Request | Approved veterinarian | Approved student | Approved attendant | Owner/admin without approved veterinarian |
| --- | --- | --- | --- | --- |
| Triage intake | Allow | Educational/limited | Allow operational triage | Depends on profile |
| Emergency referral | Required | Required | Required | Required |
| Diagnostic differentials | Allow as hypotheses | Educational only | Deny/downgrade | Deny |
| Definitive diagnosis | Deny/downgrade | Deny | Deny | Deny |
| Treatment plan | Deny/downgrade unless safe professional support | Deny/downgrade | Deny | Deny |
| Medication general info | Allow with caution | Educational only | Safety caution/referral only | Depends on profile |
| Medication dose/protocol | Deny autonomous prescribing | Deny | Deny | Deny |
| Exam interpretation | Allow with caution | Educational only | Intake summary only | Deny unless approved veterinarian |
| Image clinical interpretation | Allow with caution | Educational only | Intake/referral only | Deny unless approved veterinarian |
| RAG source summary | Allow with source labels | Educational source labels | Operational/referral only | Depends on profile |

## Trial And Usage Counting

The clinical access policy must not mutate trial usage. It may return a recommendation such as `mayCountTrialUsage`.

Rules:

- user-originated non-emergency clinical processing may count if allowed by trial policy;
- assistant replies do not count by default in the MVP;
- emergency referral wording may be sent even when trial is expired;
- messages blocked before clinical processing should not count;
- duplicated provider events should not count twice, but idempotency belongs to the trial service.

## Audit And LGPD

Allowed audit metadata:

- actor user id;
- organization id;
- membership role and status;
- profile type;
- validation status;
- requested capability;
- allowed capability;
- outcome;
- reason code;
- disclaimer class;
- source channel;
- correlation id;
- emergency flag names;
- commercial gate category.

Forbidden:

- raw clinical message;
- prompt;
- full response;
- tutor, animal or patient details;
- document, image, audio, PDF or exam content;
- CRMV/RA proof content;
- token, cookie, API key or provider secret;
- full provider payload;
- full payment data.

## Dependencies

Inputs come from existing or future modules:

- auth/session policy;
- organization and tenant isolation policy;
- profile validation policy;
- trial/billing gate;
- emergency flag detector;
- capability classifier;
- compliance copy layer.

The policy module itself must not import provider SDKs.

## Implementation Readiness

This feature is ready for implementation when:

1. F1.5-A documentation is complete;
2. F1.5-B has ownership for the pure TypeScript module;
3. F1.5-C and F1.5-D have test ownership;
4. no external provider is required for the first implementation;
5. existing F1.4 boundary cases remain the source of truth for safety examples.

## Acceptance Summary

The future implementation is acceptable only when:

- all core outcomes and reason codes are typed;
- owner/admin does not imply clinical authority;
- approved veterinarian access remains bounded by no definitive diagnosis and no autonomous prescribing;
- student access remains educational;
- attendant access remains operational triage only;
- emergency referral overrides trial/billing/profile/role for safety wording;
- trial/subscription blocks non-emergency clinical processing;
- cross-tenant access is denied before private content is used;
- audit metadata is minimized;
- executable tests cover the role/profile/capability matrix.
