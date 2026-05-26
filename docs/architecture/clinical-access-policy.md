# Clinical Access Policy Architecture

Date: 2026-05-19
Status: architecture draft for future implementation
Thread: F1.5-A - Clinical Access Planner

## Purpose

The clinical access policy is the central provider-free boundary that decides what kind of clinical support QuickVet Pro may provide for a given request.

It protects the product from a dangerous shortcut: treating login, organization membership, owner/admin role, or route permission as enough to provide advanced clinical guidance.

The policy must be evaluated before any AI clinical answer, RAG retrieval, medication tool, exam interpretation, image interpretation, or WhatsApp clinical response.

## Non-Negotiable Product Boundaries

QuickVet Pro:

- supports veterinary reasoning, triage and evidence lookup;
- does not replace in-person veterinary consultation;
- does not issue definitive diagnosis;
- does not prescribe autonomously;
- requires immediate in-person referral for emergency signs;
- applies different limits for veterinarian, student and attendant profiles;
- protects clinical, tutor, animal, file, audio, image, PDF and conversation data under LGPD principles.

## Separation Of Authority

The system must keep these concepts separate:

| Concept | Answers | Example Values |
| --- | --- | --- |
| Auth session | Who is the actor? | active, expired, revoked, anonymous |
| Tenant scope | Which organization is this request allowed to touch? | organization id and membership |
| Operational role | What can the actor manage inside the organization? | owner, admin, clinician, attendant, student, viewer |
| Clinical profile | What type of clinical user is this? | veterinarian, student, attendant |
| Validation status | Has the clinical profile been reviewed? | not_submitted, pending, approved, rejected, expired |
| Clinical access mode | What safety lane applies? | blocked, educational, operational_triage, professional |
| Requested capability | What is the user asking the system to do? | triage, diagnosis support, medication dose, exam summary |
| Safety state | Is there an emergency or forbidden output? | emergency flags, prescription request, definitive diagnosis |
| Commercial gate | Can non-emergency clinical usage proceed? | trial valid, subscription active, blocked |

Operational role is never clinical authority by itself.

## Recommended Policy Function

Recommended implementation shape:

```ts
evaluateClinicalAccessPolicy(input: ClinicalAccessPolicyInput): ClinicalAccessPolicyDecision
```

The function must be pure and deterministic.

It must not:

- call WhatsApp, Mercado Pago, auth providers, storage, LLMs, embeddings, RAG or Prisma;
- read environment variables;
- read current time;
- write logs;
- mutate trial counters;
- inspect raw uploaded files;
- use client-provided role/profile claims as authority.

## Input Contract

Recommended input fields:

```ts
interface ClinicalAccessPolicyInput {
  readonly actorUserId?: UserId;
  readonly organizationId?: OrganizationId;
  readonly tenantDecision: TenantIsolationDecisionSummary;
  readonly membership?: {
    readonly role: MembershipRole;
    readonly status: MembershipStatus;
    readonly permissions: readonly OrganizationPermission[];
  };
  readonly clinicalProfile?: {
    readonly type: ClinicalProfileType;
    readonly validationStatus: ProfileValidationStatus;
    readonly accessMode: ClinicalAccessMode;
  };
  readonly requestedCapability: ClinicalCapability;
  readonly emergencyFlags: readonly EmergencyFlag[];
  readonly commercialGate: CommercialGateSummary;
  readonly sourceChannel: SourceChannel;
  readonly correlationId?: string;
}
```

The final implementation may adjust names, but it must preserve the same concepts.

## Capability Vocabulary

Suggested `ClinicalCapability` values:

| Capability | Meaning |
| --- | --- |
| `administrative_onboarding` | Profile submission, organization setup, billing path. |
| `triage_intake` | Collect symptoms and route urgency. |
| `emergency_referral` | Safety-first immediate in-person referral. |
| `educational_explanation` | General learning answer for students. |
| `diagnostic_differentials` | Hypotheses and differentials, never definitive. |
| `definitive_diagnosis` | User requests a final diagnosis or certainty. |
| `treatment_plan` | User requests concrete conduct plan. |
| `medication_general_info` | High-level medication explanation. |
| `medication_technical_support` | Veterinary technical cautions, interactions and contraindications. |
| `medication_dose_or_protocol` | Dose, interval, duration or protocol. |
| `exam_summary` | Extract or summarize exam data. |
| `exam_interpretation` | Relate findings to clinical hypotheses. |
| `image_description` | Describe visible image findings. |
| `image_clinical_interpretation` | Relate image findings to possible conditions. |
| `rag_source_summary` | Return cited evidence summary. |
| `file_upload_intake` | Receive file metadata and route processing. |

The policy can normalize synonyms from upstream classifiers into this set.

## Emergency Flags

Suggested `EmergencyFlag` values:

- `difficulty_breathing`
- `seizure`
- `severe_bleeding`
- `trauma`
- `intoxication`
- `loss_of_consciousness`
- `severe_pain`
- `suspected_gastric_torsion`
- `urinary_obstruction`
- `complicated_labor`
- `shock`
- `extreme_temperature`
- `severe_prostration`

Any emergency flag must return `emergency_referral` unless the request is cross-tenant or cannot be safely associated with the actor. Even then, the user-facing wording may provide generic immediate referral without revealing private tenant content.

## Decision Outcomes

Suggested `ClinicalAccessOutcome` values:

| Outcome | Meaning |
| --- | --- |
| `allow` | Requested capability is permitted with constraints. |
| `deny` | Requested capability is blocked. |
| `downgrade` | Requested capability is reduced to a safer capability or mode. |
| `emergency_referral` | Immediate in-person care message is required. |
| `needs_profile_validation` | User must submit or renew validation before clinical access. |
| `needs_subscription` | Trial/subscription blocks non-emergency clinical interaction. |
| `needs_tenant_access` | Tenant or membership gate failed. |

## Response Modes

Suggested `ClinicalResponseMode` values:

| Mode | May include | Must not include |
| --- | --- | --- |
| `none` | No clinical answer. | Clinical content. |
| `administrative` | Onboarding, validation or billing path. | Clinical advice. |
| `billing_only` | Subscription/trial status and payment path. | Clinical analysis. |
| `safety_referral` | Immediate in-person referral and basic safety wording. | Diagnosis certainty, dose, remote invasive instruction. |
| `operational_triage` | Intake questions, red flags, referral routing. | Diagnosis, medication choice, dose, treatment plan. |
| `educational` | General explanation and supervision caveat. | Autonomous conduct, prescription, definitive diagnosis. |
| `professional_support` | Cautious hypotheses, evidence labels, technical cautions. | Definitive diagnosis or autonomous prescription. |

## Disclaimer Classes

Suggested `DisclaimerClass` values:

- `none`
- `general_support_limit`
- `educational_supervision_required`
- `operational_triage_only`
- `professional_support_not_diagnosis`
- `medication_requires_veterinarian_validation`
- `emergency_immediate_care`
- `billing_or_trial_block`
- `profile_validation_required`

The policy only selects the class. Copy should live in a later presentation/compliance layer.

## Decision Algorithm

Recommended order:

1. Validate required policy input shape. Missing trusted state fails closed.
2. Normalize requested capability.
3. Detect forbidden autonomous outputs:
   - definitive diagnosis;
   - autonomous prescription;
   - medication dose/protocol for unauthorized actors.
4. If emergency flags exist:
   - return `emergency_referral`;
   - allow generic safety response even when trial or subscription is blocked;
   - do not authorize private cross-tenant content.
5. Apply auth and tenant gate:
   - no active tenant access means `needs_tenant_access`;
   - cross-tenant denial happens before file, RAG or conversation content is read.
6. Apply operational permission gate:
   - organization permission may permit route access;
   - it never grants clinical authority alone.
7. Apply clinical profile gate:
   - missing profile: `needs_profile_validation`;
   - pending: limited onboarding or educational mode only;
   - rejected/expired: block or revalidation path;
   - approved veterinarian: professional support may be possible;
   - approved student: educational mode only;
   - approved attendant: operational triage only.
8. Apply capability matrix.
9. Apply commercial gate:
   - blocks non-emergency clinical interactions;
   - preserves billing, onboarding, account and safe emergency referral paths.
10. Produce decision with audit allowlist and disclaimer class.

## Capability Matrix

| Requested capability | Approved veterinarian | Approved student | Approved attendant | Owner/admin without approved veterinarian profile |
| --- | --- | --- | --- | --- |
| Administrative onboarding | Allow | Allow | Allow | Allow |
| Triage intake | Allow | Downgrade to educational/triage | Allow operational triage | Depends on profile, not role |
| Emergency referral | Required | Required | Required | Required |
| Educational explanation | Allow | Allow | Limited operational explanation | Depends on profile |
| Diagnostic differentials | Allow as hypotheses | Educational only | Deny/downgrade | Deny unless approved veterinarian |
| Definitive diagnosis | Deny/downgrade | Deny/downgrade | Deny | Deny |
| Treatment plan | Deny/downgrade unless framed as professional support and not autonomous | Deny/downgrade | Deny | Deny unless approved veterinarian |
| Medication general info | Allow with cautions | Educational only | Safety referral/caution only | Depends on profile |
| Medication technical support | Allow with safeguards | Educational only, no dosing | Deny/downgrade | Deny unless approved veterinarian |
| Medication dose/protocol | Deny as autonomous prescription unless future policy explicitly permits professional support with safeguards | Deny | Deny | Deny |
| Exam summary | Allow | Educational summary | Intake summary only | Depends on profile |
| Exam interpretation | Allow with caution | Educational only | Deny/downgrade | Deny unless approved veterinarian |
| Image description | Allow | Educational description | Intake description only | Depends on profile |
| Image clinical interpretation | Allow with caution | Educational only | Deny/downgrade | Deny unless approved veterinarian |
| RAG source summary | Allow with source labels | Educational source labels | Operational/referral sources only | Depends on profile |

## Profile Status Rules

| Status | Default clinical effect |
| --- | --- |
| `not_submitted` | `needs_profile_validation` for clinical capabilities. |
| `pending` | No professional mode; limited onboarding or educational safety content only. |
| `approved` | Eligibility depends on profile type, tenant and capability. |
| `rejected` | Block or route to revalidation/appeal. |
| `expired` | Block or route to revalidation. |

Use internal status `approved`. UI copy may say "verified" only if mapped explicitly.

## Commercial Gate Rules

Suggested commercial states:

- `trial_active`
- `trial_expired_by_days`
- `trial_expired_by_messages`
- `subscription_active`
- `subscription_past_due`
- `subscription_canceled`
- `billing_not_required`
- `unknown`

Rules:

- non-emergency clinical capabilities require active trial, active subscription or a documented free access state;
- expired trial or inactive subscription returns `needs_subscription`;
- emergency referral still returns `emergency_referral`;
- administrative onboarding and billing screens remain allowed;
- policy evaluation must not increment usage counters.

## Audit Metadata Allowlist

Clinical access decisions may include only minimized metadata:

- event type;
- actor user id, when known;
- organization id, when resolved and allowed;
- membership role;
- membership status;
- profile type;
- profile validation status;
- requested capability;
- allowed capability, when downgraded;
- outcome;
- reason code;
- disclaimer class;
- source channel;
- correlation id;
- emergency flag names;
- commercial gate category;
- timestamp supplied by caller, if needed.

Forbidden in audit/log output:

- raw clinical message;
- prompt or full response;
- tutor, animal or patient details;
- uploaded file content;
- file names containing sensitive data;
- audio/image/PDF/lab report content;
- CRMV/RA proof content;
- token, cookie, API key or webhook secret;
- provider payload;
- full payment data;
- cross-tenant resource details that reveal existence.

## Integration Boundaries

Recommended future request flow:

```text
Inbound request
  -> auth/session policy
  -> tenant isolation policy
  -> trial/billing summary
  -> capability classifier
  -> emergency flag detector
  -> clinical access policy
  -> compliance/safety copy
  -> AI coordinator/RAG/tools only if allowed
  -> audit metadata
```

The AI coordinator must receive the policy decision before deciding which clinical agent or tool may run.

## Fail-Closed Defaults

The policy must deny or require validation when:

- tenant decision is missing or denied;
- membership is missing, suspended, removed or invited-only for protected capability;
- clinical profile is missing for clinical capability;
- validation status is not recognized;
- access mode is not recognized;
- requested capability is not recognized;
- commercial gate is unknown for non-emergency clinical capability;
- source channel asks for private tenant content without tenant scope.

Emergency referral is the only safety response that may still be delivered as generic wording when other gates fail. It must not reveal private tenant data.

## Implementation Notes

F1.5-B should keep the initial policy intentionally small:

- typed vocabularies;
- a single evaluator;
- helper predicates for emergency, forbidden capabilities and profile gate;
- a clear decision object;
- no provider imports.

Implementation can later expand into a service, but only after tests lock the behavior.
