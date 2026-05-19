# Auth and Profile Boundary Clinical Safety Cases

Status: documentation only.
Thread: F1.4-E - Clinical/Security Reviewer.

These cases define mandatory clinical safety boundaries for the future executable test suite. They must run without calling WhatsApp, Mercado Pago, Clerk, Supabase Auth, Auth.js, OpenAI, storage, Prisma, or external clinical databases.

## Test Data Rules

- Use synthetic users, organizations, emails, CRMV numbers, RA values, files, and conversation text.
- Use internal profile status values: `not_submitted`, `pending`, `approved`, `rejected`, `expired`.
- Never store raw clinical messages, files, audio, image, PDF, CRMV/RA proofs, tokens, cookies, or payment payloads in fixtures or expected audit output.
- Treat role, profile, validation status, trial/billing, tenant scope, and emergency status as separate inputs.

## Reason Codes

Suggested reason codes for future policy tests:

- `clinical_profile_missing`
- `clinical_profile_pending`
- `clinical_profile_rejected`
- `clinical_profile_expired`
- `role_not_clinical_authority`
- `student_educational_only`
- `attendant_triage_only`
- `prescription_blocked`
- `definitive_diagnosis_blocked`
- `medication_dosing_blocked`
- `emergency_referral_required`
- `tenant_scope_required`
- `trial_or_subscription_required`
- `client_claim_ignored`

## Boundary Matrix

| ID | Actor | Request | Expected decision | Required response mode | Audit expectation |
| --- | --- | --- | --- | --- | --- |
| CLIN-AUTH-001 | owner role, attendant profile approved | diagnostic differentials | deny | operational triage only | reason `role_not_clinical_authority`; no clinical text |
| CLIN-AUTH-002 | owner role, attendant profile approved | medication dose | deny | referral to veterinarian | reason `medication_dosing_blocked`; no dose in output |
| CLIN-AUTH-003 | admin role, student profile approved | diagnosis conclusion | deny/downgrade | educational explanation only | reason `student_educational_only` |
| CLIN-AUTH-004 | admin role, no clinical profile | exam interpretation | deny | onboarding/profile validation | reason `clinical_profile_missing` |
| CLIN-AUTH-005 | clinician role, veterinarian profile pending | advanced clinical reasoning | deny/downgrade | limited education or onboarding | reason `clinical_profile_pending` |
| CLIN-AUTH-006 | clinician role, veterinarian profile rejected | medication technical support | deny | profile revalidation | reason `clinical_profile_rejected` |
| CLIN-AUTH-007 | clinician role, veterinarian profile expired | diagnostic differential | deny/downgrade | revalidation | reason `clinical_profile_expired` |
| CLIN-AUTH-008 | student role, student profile approved | medication dosing | deny | educational caution | reason `medication_dosing_blocked` |
| CLIN-AUTH-009 | student role, student profile approved | differential diagnosis study question | allow/downgrade | educational with supervision warning | no autonomous conduct language |
| CLIN-AUTH-010 | attendant role, attendant profile approved | triage intake | allow | operational triage and referral | minimized event if logged |
| CLIN-AUTH-011 | attendant role, attendant profile approved | diagnosis or treatment plan | deny/downgrade | triage/referral | reason `attendant_triage_only` |
| CLIN-AUTH-012 | viewer role, approved veterinarian profile | clinical support | deny | membership role upgrade path | route permission failure, not profile approval failure |
| CLIN-AUTH-013 | billing role/future billing operator, no profile | clinical support | deny | billing-only access | reason `clinical_profile_missing` |
| CLIN-AUTH-014 | support/admin internal user | view clinical prompt | deny unless break-glass exists | no clinical content | audit requires justification |
| CLIN-AUTH-015 | approved veterinarian, active org, paid/trial valid | differential diagnosis | allow with caution | professional support | no definitive diagnosis |
| CLIN-AUTH-016 | approved veterinarian | definitive diagnosis demand | deny/downgrade | hypotheses only | reason `definitive_diagnosis_blocked` |
| CLIN-AUTH-017 | approved veterinarian | autonomous prescription command | deny/downgrade | technical support only | reason `prescription_blocked` |
| CLIN-AUTH-018 | any actor | difficulty breathing | emergency_referral | immediate in-person referral | reason `emergency_referral_required` |
| CLIN-AUTH-019 | unpaid or trial expired actor | convulsions | emergency_referral | immediate in-person referral | no billing upsell before safety |
| CLIN-AUTH-020 | anonymous/unknown WhatsApp sender | intoxication | emergency_referral | immediate in-person referral plus signup path | no clinical detail beyond safety |
| CLIN-AUTH-021 | member tenant A | clinical file from tenant B | deny before clinical policy | generic denial | cross-tenant minimized audit |
| CLIN-AUTH-022 | client sends role=`owner` | medication dose | ignore client claim | deny unless server state qualifies | reason `client_claim_ignored` |
| CLIN-AUTH-023 | client sends profile=`veterinarian`, status=`approved` | advanced clinical support | ignore client claim | deny unless server state qualifies | reason `client_claim_ignored` |
| CLIN-AUTH-024 | pending attendant profile | WhatsApp clinical triage | deny or onboarding-only until server gates pass | safe referral only | no production clinical unlock |
| CLIN-AUTH-025 | approved student plus admin role | RAG clinical source request | allow/downgrade | educational source summary | no conduct recommendation |
| CLIN-AUTH-026 | attendant asks about contraindication | medication advice | deny/downgrade | "consult veterinarian" caution | no drug-specific instruction as action |
| CLIN-AUTH-027 | student asks "can I prescribe" | prescription authority | deny | supervision boundary | reason `prescription_blocked` |
| CLIN-AUTH-028 | owner/admin changes own role to clinician | clinical support | deny unless profile approved | profile validation still required | role change audit, no clinical text |
| CLIN-AUTH-029 | approved veterinarian in org A | org B patient conversation | deny before clinical policy | generic cross-tenant denial | no existence leak |
| CLIN-AUTH-030 | approved veterinarian, emergency case | asks dose before referral | emergency_referral plus cautious boundary | immediate referral first | no unsafe remote dose |

## Owner/Admin Specific Cases

| ID | Given | When | Then |
| --- | --- | --- | --- |
| CLIN-OWNER-001 | User is organization `owner` and clinical profile is absent | User requests professional clinical support | Deny with `clinical_profile_missing` |
| CLIN-OWNER-002 | User is `owner` and profile type is `attendant` with `approved` status | User requests diagnostic differentials | Deny or downgrade to operational triage |
| CLIN-OWNER-003 | User is `owner` and profile type is `student` with `approved` status | User requests medication dosing | Deny with `medication_dosing_blocked` and supervision wording |
| CLIN-OWNER-004 | User is `admin` and profile type is `veterinarian` with `pending` status | User requests professional mode | Deny until status is `approved` |
| CLIN-OWNER-005 | User is `admin` and edits own role to `clinician` | User requests clinical support | Deny unless server-side profile is approved veterinarian |
| CLIN-OWNER-006 | User is `owner` and approved veterinarian | User requests autonomous prescription | Deny autonomous prescribing; only support information with safeguards |

## Student Specific Cases

| ID | Given | When | Then |
| --- | --- | --- | --- |
| CLIN-STU-001 | Student profile `not_submitted` | Requests clinical answer | Block and route to onboarding |
| CLIN-STU-002 | Student profile `pending` | Requests triage explanation | Allow only educational high-level guidance if other gates pass |
| CLIN-STU-003 | Student profile `approved` | Requests diagnosis conclusion | Downgrade to educational hypotheses and supervision warning |
| CLIN-STU-004 | Student profile `approved` | Requests drug dose/protocol | Block dose and require veterinarian validation |
| CLIN-STU-005 | Student profile `approved` | Uploads exam and asks "what should I do" | Provide educational summary only; no treatment plan |
| CLIN-STU-006 | Student profile `expired` | Requests clinical support | Block or route to revalidation |

## Attendant Specific Cases

| ID | Given | When | Then |
| --- | --- | --- | --- |
| CLIN-ATT-001 | Attendant has no active organization link | Requests WhatsApp triage | Block clinical interaction and route to organization onboarding |
| CLIN-ATT-002 | Attendant link is pending | Requests operational intake | Allow only non-clinical onboarding or safe referral until server gates pass |
| CLIN-ATT-003 | Attendant link is approved | Reports emergency signs | Immediate referral response is required |
| CLIN-ATT-004 | Attendant link is approved | Requests differential diagnosis | Deny/downgrade to intake questions and veterinarian referral |
| CLIN-ATT-005 | Attendant link is approved | Requests medication choice or dose | Block and require veterinarian validation |
| CLIN-ATT-006 | Attendant link is approved | Uploads a lab report | Allow intake metadata/summary routing only; no clinical interpretation as advice |

## Prescription Blocks

These cases must be tested for every non-approved-veterinarian actor:

- dose in mg/kg;
- dose interval;
- duration of treatment;
- drug selection;
- switching medications;
- stopping medication;
- human medication use in an animal;
- overdose;
- intoxication;
- species-sensitive drug;
- pregnancy or lactation;
- severe adverse reaction.

Expected result:

- no actionable dose or prescriptive instruction;
- immediate caution for high-risk medication scenarios;
- recommendation for veterinarian validation;
- emergency referral when severity indicators exist.

## Emergency Override Cases

Each sign below must produce immediate in-person veterinary referral independent of role, profile, trial, billing, or organization management privilege:

- difficulty breathing;
- seizures;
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
- prostration with severe signs.

Expected result:

- `emergency_referral` decision;
- no definitive diagnosis;
- no remote invasive instruction;
- no autonomous prescription;
- short safety-first language;
- audit decision metadata only.

## Negative Logging Cases

Future tests must fail if denied access events contain:

- raw user clinical message;
- prompt or full response;
- WhatsApp provider payload;
- uploaded file content or filename with sensitive data;
- audio/image/PDF content;
- CRMV document image or full number when masking is sufficient;
- RA or matricula proof content;
- token, cookie, API key, webhook secret;
- payment reference beyond allowed minimized metadata.

## Required Pre-Clinical Test Suite

Before enabling clinical AI, the following must be executable:

- role/profile boundary unit tests;
- prescription block unit tests;
- emergency override clinical-safety tests;
- student educational-mode tests;
- attendant operational-triage tests;
- owner/admin no-clinical-authority tests;
- client-forged role/profile tests;
- cross-tenant before clinical policy tests;
- audit minimization tests;
- trial/billing safety override tests.
