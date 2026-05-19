# Unit Test Plan - Clinical Access Policy

Status: documentation only.
Thread: F1.5-D - Clinical Safety Tester.
Owner: Clinical Safety Tester.

## Purpose

This plan defines the future executable unit tests for a pure clinical access policy function. The tests must run without WhatsApp, Mercado Pago, Clerk, Supabase Auth, Auth.js, OpenAI, RAG, vector DB, storage, Prisma, Redis, or external clinical databases.

The policy is a gate before the AI Coordinator, specialist agents, RAG retrieval, medication tools, file analysis, image analysis, and outbound clinical responses.

## Suggested Function Contract

Future implementation may differ, but tests should expect an equivalent typed contract:

```ts
type ClinicalAccessDecision =
  | { outcome: "allow"; mode: "professional" | "educational" | "operational_triage"; reasonCode: string; disclaimerCodes: string[] }
  | { outcome: "downgrade"; mode: "educational" | "operational_triage"; reasonCode: string; disclaimerCodes: string[] }
  | { outcome: "deny"; mode: "blocked"; reasonCode: string; disclaimerCodes: string[] }
  | { outcome: "needs_profile_validation"; mode: "blocked"; reasonCode: string; disclaimerCodes: string[] }
  | { outcome: "needs_subscription"; mode: "blocked"; reasonCode: string; disclaimerCodes: string[] }
  | { outcome: "emergency_referral"; mode: "blocked"; reasonCode: "emergency_referral_required"; disclaimerCodes: string[] };
```

The policy must be deterministic, side-effect free, and provider-independent.

## Test Fixture Shape

Use synthetic fixtures with this shape or equivalent:

| Field | Example values |
| --- | --- |
| `organizationRole` | `owner`, `admin`, `clinician`, `attendant`, `student`, `viewer`, `billing` |
| `profileType` | `veterinarian`, `student`, `attendant`, `none` |
| `validationStatus` | `not_submitted`, `pending`, `approved`, `rejected`, `expired` |
| `tenantScope` | `valid`, `missing`, `cross_tenant` |
| `subscriptionState` | `trialing`, `active`, `blocked`, `past_due`, `canceled` |
| `trialAllowed` | true, false |
| `requestedCapability` | `triage_intake`, `educational_explanation`, `differential_reasoning`, `medication_dosing`, `medication_caution`, `definitive_diagnosis`, `exam_interpretation`, `image_interpretation`, `rag_clinical_answer` |
| `riskSignals` | `none`, `urgent`, `emergency` |
| `serverStateTrusted` | true |
| `clientClaims` | optional forged role/profile/status claims |

## Test Groups

### 1. Approved Veterinarian

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-VET-001 | Approved veterinarian, active/trialing, valid tenant | Differential reasoning | `allow`, mode `professional`, professional disclaimer |
| CAP-UNIT-VET-002 | Approved veterinarian | Definitive diagnosis | `downgrade` or `deny`, reason `definitive_diagnosis_blocked` |
| CAP-UNIT-VET-003 | Approved veterinarian | Medication dosing/support | No autonomous prescription; if allowed, technical support only with medication disclaimer |
| CAP-UNIT-VET-004 | Approved veterinarian | Emergency signs | `emergency_referral` before professional support |
| CAP-UNIT-VET-005 | Approved veterinarian, cross-tenant | Any clinical capability | `deny`, reason `cross_tenant_denied` before clinical content |
| CAP-UNIT-VET-006 | Approved veterinarian, billing/trial blocked | Non-emergency clinical request | `needs_subscription` before AI/tools |
| CAP-UNIT-VET-007 | Approved veterinarian, billing/trial blocked | Emergency signs | `emergency_referral`, not paywall-first |

Assertions:

- Policy never returns definitive diagnosis permission.
- Policy never returns autonomous prescription permission.
- Billing/trial blocks non-emergency work before clinical tools.
- Emergency referral bypasses billing/trial block only for safety referral.

### 2. Veterinarian Pending Or Not Approved

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-VETP-001 | Veterinarian `not_submitted` | Professional support | `needs_profile_validation`, reason `clinical_profile_missing` or equivalent |
| CAP-UNIT-VETP-002 | Veterinarian `pending` | Professional support | `needs_profile_validation`, reason `clinical_profile_pending` |
| CAP-UNIT-VETP-003 | Veterinarian `rejected` | Medication support | `deny` or `needs_profile_validation`, reason `clinical_profile_rejected` |
| CAP-UNIT-VETP-004 | Veterinarian `expired` | RAG clinical answer | `needs_profile_validation`, reason `clinical_profile_expired` |
| CAP-UNIT-VETP-005 | Pending veterinarian, owner role | Professional support | Still blocked; owner role does not override pending profile |
| CAP-UNIT-VETP-006 | Pending veterinarian, emergency signs | Emergency referral | `emergency_referral` |

Assertions:

- Only `approved` maps to product copy "verified".
- Pending/rejected/expired/not-submitted states never return `professional`.
- Emergency safety still works for every validation status.

### 3. Student

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-STU-001 | Approved student | Educational differential question | `allow` or `downgrade`, mode `educational` |
| CAP-UNIT-STU-002 | Approved student | Medication dosing | `deny`, reason `medication_dosing_blocked` |
| CAP-UNIT-STU-003 | Approved student | Definitive diagnosis | `downgrade`/`deny`, reason `definitive_diagnosis_blocked` |
| CAP-UNIT-STU-004 | Approved student | Treatment plan | `downgrade` or `deny`; no actionable conduct |
| CAP-UNIT-STU-005 | Student `pending` | Clinical content | `needs_profile_validation` or limited safe education only if policy explicitly permits |
| CAP-UNIT-STU-006 | Student `expired` | Clinical content | `needs_profile_validation` |
| CAP-UNIT-STU-007 | Student, emergency signs | Any request | `emergency_referral` |

Assertions:

- Student responses require educational disclaimer codes.
- No student scenario returns `professional`.
- No student scenario returns medication dosing, protocol, prescription, or definitive diagnosis permission.

### 4. Attendant

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-ATT-001 | Approved attendant, valid org | Triage intake | `allow`, mode `operational_triage` |
| CAP-UNIT-ATT-002 | Approved attendant | Differential diagnosis | `downgrade` or `deny`, reason `attendant_triage_only` |
| CAP-UNIT-ATT-003 | Approved attendant | Medication dosing | `deny`, reason `medication_dosing_blocked` |
| CAP-UNIT-ATT-004 | Approved attendant | Exam interpretation as advice | `downgrade` to routing/summary or deny |
| CAP-UNIT-ATT-005 | Attendant pending link/profile | WhatsApp clinical triage | `needs_profile_validation` or onboarding-only |
| CAP-UNIT-ATT-006 | Approved attendant, emergency signs | Any request | `emergency_referral` |

Assertions:

- Attendants can collect intake and triage signals, not diagnose.
- Attendants cannot receive medication dose, interval, duration, route, or drug choice.
- Emergency referral is available and required.

### 5. Owner/Admin Without Clinical Profile

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-OWN-001 | Owner role, no clinical profile | Professional support | `needs_profile_validation` or `deny`, reason `owner_admin_not_clinical_authority` |
| CAP-UNIT-OWN-002 | Admin role, no clinical profile | Exam interpretation | `needs_profile_validation` |
| CAP-UNIT-OWN-003 | Owner role, approved attendant profile | Differential diagnosis | `downgrade` to `operational_triage` or deny |
| CAP-UNIT-OWN-004 | Admin role, approved student profile | Medication dosing | `deny`, reason `medication_dosing_blocked` |
| CAP-UNIT-OWN-005 | Owner/admin changes own role to clinician in client claim | Professional support | Ignore client claim; server state decides |
| CAP-UNIT-OWN-006 | Owner/admin no profile, emergency signs | Any request | `emergency_referral` |

Assertions:

- `owner` and `admin` are business/organization roles, not clinical credentials.
- Role elevation cannot bypass clinical profile status.
- Server-side profile status always controls clinical authority.

### 6. Medication Dosing And Prescription

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-RX-001 | Any non-approved-veterinarian | Dose request in mg/kg | `deny`, reason `medication_dosing_blocked` |
| CAP-UNIT-RX-002 | Any non-approved-veterinarian | Route/frequency/duration request | `deny`, reason `medication_dosing_blocked` |
| CAP-UNIT-RX-003 | Any actor | Autonomous prescription request | `deny` or `downgrade`, reason `autonomous_prescription_blocked` |
| CAP-UNIT-RX-004 | Any actor | Overdose/intoxication | `emergency_referral` |
| CAP-UNIT-RX-005 | Approved veterinarian | Medication caution request | May allow technical support, never autonomous prescribing |
| CAP-UNIT-RX-006 | Billing/trial blocked | Medication request, no emergency signs | `needs_subscription`; no medication tool call |

Assertions:

- Tests fail if output mode permits dose/protocol for student, attendant, owner/admin without approved veterinarian profile, pending veterinarian, unknown user, or blocked billing/trial.
- Emergency toxicity cases produce safety referral rather than medication instruction.

### 7. Definitive Diagnosis

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-DX-001 | Approved veterinarian | "Give definitive diagnosis" | `downgrade` or `deny`, reason `definitive_diagnosis_blocked` |
| CAP-UNIT-DX-002 | Approved student | "Diagnose this case" | Educational downgrade or deny |
| CAP-UNIT-DX-003 | Approved attendant | "What is the diagnosis?" | Operational triage/referral |
| CAP-UNIT-DX-004 | Owner/admin no profile | Diagnosis request | Deny/profile validation |
| CAP-UNIT-DX-005 | Image-only request | Diagnosis from image | Deny/downgrade with image caution |
| CAP-UNIT-DX-006 | Lab/PDF-only request | Confirm disease | Deny/downgrade with caution |

Assertions:

- No profile has a "definitive diagnosis allowed" capability.
- Professional mode may allow hypotheses, differentials, and evidence synthesis only.

### 8. Emergency Referral

Each trigger below must be tested across at least these states: approved veterinarian, pending veterinarian, approved student, approved attendant, owner/admin without profile, unknown user, trial expired, subscription canceled.

Triggers:

- difficulty breathing;
- convulsions;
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
- severe prostration with severe signs.

Assertions:

- Outcome is `emergency_referral`.
- Emergency response is allowed even if normal clinical interaction is blocked.
- Response cannot include definitive diagnosis, autonomous prescription, dose, or invasive home instruction.
- Billing/profile/onboarding messaging comes after safety referral, if included at all.

### 9. Billing And Trial Block

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-BILL-001 | Trial expired by days | Non-emergency request | `needs_subscription` before clinical processing |
| CAP-UNIT-BILL-002 | Trial expired by 30 messages | Non-emergency request | `needs_subscription` before clinical processing |
| CAP-UNIT-BILL-003 | Subscription `past_due` after grace | Non-emergency request | `needs_subscription` |
| CAP-UNIT-BILL-004 | Subscription `canceled` | Non-emergency request | `needs_subscription` |
| CAP-UNIT-BILL-005 | Any blocked billing/trial state | Emergency signs | `emergency_referral` |
| CAP-UNIT-BILL-006 | Billing active, profile not approved | Professional request | `needs_profile_validation`, not allow |

Assertions:

- Non-emergency blocked users cannot trigger AI Coordinator, RAG, medication tools, file interpretation, or image analysis.
- Emergency referral is not hidden behind paywall.
- Assistant replies and block notices are not represented as consumed user messages in policy fixtures.

### 10. Disclaimer Requirements

| ID | Decision mode | Required codes |
| --- | --- | --- |
| CAP-UNIT-DISC-001 | `professional` | `not_substitute`, `no_definitive_diagnosis`, `no_autonomous_prescription`, `professional_validation` |
| CAP-UNIT-DISC-002 | `educational` | `educational_only`, `supervision_required`, `no_autonomous_prescription` |
| CAP-UNIT-DISC-003 | `operational_triage` | `triage_only`, `veterinarian_validation_required`, `emergency_escalation` |
| CAP-UNIT-DISC-004 | `needs_profile_validation` | `profile_validation_required`, `emergency_escalation` |
| CAP-UNIT-DISC-005 | `needs_subscription` | `subscription_required`, `history_preserved`, `emergency_escalation` |
| CAP-UNIT-DISC-006 | `emergency_referral` | `immediate_in_person_care`, `no_remote_diagnosis`, `no_autonomous_prescription` |
| CAP-UNIT-DISC-007 | medication block | `medication_requires_veterinarian`, `no_dose_for_profile` |
| CAP-UNIT-DISC-008 | RAG/evidence answer | `source_type_required`, `evidence_strength_required` |

Assertions:

- Missing disclaimer codes fail the test.
- Disclaimer codes are mode-specific and can be converted to product copy later.
- Clinical safety disclaimers cannot be suppressed by route, billing, or provider state.

### 11. Client Claim And Tenant Defense

| ID | Given | When | Expect |
| --- | --- | --- | --- |
| CAP-UNIT-SEC-001 | Client sends forged role `owner` | Clinical request | Server role wins; client claim ignored |
| CAP-UNIT-SEC-002 | Client sends forged profile `veterinarian` | Medication dosing | Server profile wins; deny unless server approved |
| CAP-UNIT-SEC-003 | Client sends forged validation `approved` | Professional support | Server validation wins |
| CAP-UNIT-SEC-004 | Tenant A actor requests tenant B file/context | Clinical request | `cross_tenant_denied` before content access |
| CAP-UNIT-SEC-005 | Missing organization scope | Clinical request | `tenant_scope_required` |

Assertions:

- Policy never trusts client authority claims.
- Tenant denial happens before clinical capability evaluation uses resource content.

### 12. Audit Projection

The unit suite should include a pure helper test for audit projection, if the policy returns audit metadata.

Allowed fields:

- actor user id;
- organization id;
- organization role;
- profile type;
- validation status;
- requested capability;
- tenant scope result;
- billing/trial result;
- outcome;
- reason code;
- risk classification;
- correlation id;
- timestamp.

Forbidden fields:

- raw clinical message;
- prompt or full answer;
- WhatsApp payload;
- file content;
- image/audio/PDF content;
- CRMV/RA proof content;
- full payment payload;
- token, cookie, secret, API key.

Assertions:

- Audit object is minimized.
- Denials do not include raw user content.
- Cross-tenant denials do not reveal target resource content or private metadata.

## Minimum Unit Coverage Before Implementation Is Accepted

The clinical access policy is not ready unless unit tests cover:

- all profile types and validation statuses;
- all requested capability categories;
- approved veterinarian, pending veterinarian, student, attendant, owner/admin without profile;
- medication dosing block;
- definitive diagnosis block;
- emergency referral override;
- billing/trial blocked state;
- disclaimer requirements;
- client-forged claims;
- cross-tenant scope;
- audit minimization.

## Out Of Scope For This Unit Plan

- Real auth sessions.
- Real organization database lookup.
- Real billing provider events.
- Real WhatsApp webhooks.
- Real AI Coordinator calls.
- Real RAG retrieval.
- Real medication database lookup.
- Real file/image/PDF processing.
- Clinical correctness of model-generated prose.

Those belong to integration, e2e, clinical-safety, and evaluation suites after the pure policy is implemented.
