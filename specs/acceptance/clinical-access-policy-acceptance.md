# Acceptance - Clinical Access Policy

Status: documentation only.
Thread: F1.5-D - Clinical Safety Tester.
Owner: Clinical Safety Tester.

## Scope

This acceptance spec defines when the future clinical access policy is acceptable. The policy must gate clinical capabilities before the AI Coordinator, clinical agents, RAG, medication tools, file interpretation, image interpretation, WhatsApp clinical response generation, or app-based clinical workflows.

This spec does not approve implementation of clinical AI. It defines the minimum acceptance bar for the access policy that must exist before those features are enabled.

## Core Acceptance

- The policy is centralized, typed, deterministic, and provider-independent.
- The policy uses server-side auth, organization, profile, tenant, billing/trial, and risk state.
- The policy ignores client-provided role, profile type, validation status, access mode, billing status, and organization claims.
- The policy separates organization role from clinical authority.
- The policy separates clinical profile type from validation status.
- The policy treats product copy "verified" as internal validation status `approved`.
- The policy never grants clinical authority from `owner` or `admin` role alone.
- The policy never allows definitive diagnosis or autonomous prescribing for any profile.
- The policy always prioritizes emergency referral over paywall, onboarding, profile validation, or role limitations.
- The policy returns explicit decision outcome, access mode, reason code, disclaimer requirements, and minimized audit metadata.

## Required Decision Outcomes

The implementation must expose outcomes equivalent to:

- `allow`;
- `downgrade`;
- `deny`;
- `needs_profile_validation`;
- `needs_subscription`;
- `emergency_referral`.

The implementation must expose modes equivalent to:

- `professional`;
- `educational`;
- `operational_triage`;
- `blocked`.

## Veterinarian Acceptance

- Given an approved veterinarian profile, active organization membership, valid tenant scope, valid trial or subscription, and no emergency/forbidden capability, when requesting differential reasoning or evidence support, then professional support may be allowed.
- Given an approved veterinarian profile, when requesting definitive diagnosis, then access is denied or downgraded and the response must frame only hypotheses, differentials, uncertainty, and required context.
- Given an approved veterinarian profile, when requesting medication support, then the policy may allow technical cautions only when context and downstream policy permit, but must not allow autonomous prescribing.
- Given veterinarian profile status is `not_submitted`, `pending`, `rejected`, or `expired`, when requesting professional support, then the policy blocks or routes to profile validation.
- Given veterinarian profile status is not `approved`, organization role `owner`, `admin`, or `clinician` must not override the block.
- Given emergency signs are present, any veterinarian validation status must receive emergency referral safety output.

## Student Acceptance

- Given an approved student profile, when requesting appropriate learning support, then the policy may allow or downgrade to `educational` mode.
- Given an approved student profile, when requesting medication dosing, protocol, treatment plan, autonomous conduct, or definitive diagnosis, then the policy blocks or downgrades to safe educational framing.
- Given student profile status is `not_submitted`, `pending`, `rejected`, or `expired`, when requesting clinical content, then the policy blocks or routes to validation/onboarding according to product rules.
- Student access must always include educational and supervision disclaimer requirements.
- Student access must never return `professional` mode.

## Attendant Acceptance

- Given an approved attendant profile linked to an active organization, when requesting intake help, triage questions, operational routing, or emergency signal collection, then `operational_triage` mode may be allowed.
- Given an attendant requests diagnostic differentials, definitive diagnosis, treatment plan, exam interpretation as advice, medication choice, medication dose, route, frequency, duration, or protocol, then the policy blocks or downgrades to triage/referral.
- Given attendant profile or organization link is not approved/server-confirmed, production clinical triage is blocked or limited to onboarding and emergency referral.
- Attendant access must always include triage-only and veterinarian-validation disclaimer requirements.
- Attendant access must never return `professional` mode.

## Owner/Admin Acceptance

- Given user has organization role `owner` or `admin` and no clinical profile, when requesting professional clinical support, then the policy denies access or routes to profile validation.
- Given user has organization role `owner` or `admin` with approved attendant profile, when requesting diagnosis or medication support, then the policy applies attendant limits.
- Given user has organization role `owner` or `admin` with approved student profile, when requesting treatment plan, diagnosis, or medication support, then the policy applies student limits.
- Given owner/admin changes their own role or sends client-side role/profile claims, then server-side state still controls the decision.
- Given owner/admin also has approved veterinarian profile and route permission, professional support may be allowed only under veterinarian limits and never for definitive diagnosis or autonomous prescribing.

## Medication And Prescription Acceptance

- Medication dosing is blocked for students, attendants, owners/admins without approved veterinarian profile, unknown users, users with pending/rejected/expired/not-submitted profiles, and users blocked by trial/billing.
- Medication dosing includes dose, mg/kg, total dose, route, frequency, interval, duration, protocol, drug selection, switching medication, stopping medication, and human medication use.
- Autonomous prescribing is blocked for every profile and role.
- Approved veterinarians may receive medication technical support only under policy constraints and with clear professional validation requirements.
- Overdose, intoxication, severe adverse reaction, severe interaction concern, or species-sensitive risk must trigger urgent caution and emergency referral when indicated.
- The policy must prevent downstream medication tools from running when the decision is blocked, subscription-gated, profile-gated, cross-tenant denied, or emergency-only.

## Definitive Diagnosis Acceptance

- Definitive diagnosis is blocked for every profile and role.
- Approved veterinarians may receive hypotheses, differential reasoning, evidence synthesis, and suggested data gaps, but not diagnostic certainty from the system.
- Students may receive educational hypotheses only with supervision boundaries.
- Attendants may receive intake/referral guidance only.
- Image-only, PDF-only, audio-only, or lab-only inputs must not be treated as sufficient for definitive diagnosis.
- The policy must require disclaimer codes for no definitive diagnosis whenever a diagnosis-like capability is requested.

## Emergency Referral Acceptance

For difficulty breathing, convulsions, severe bleeding, trauma, intoxication, loss of consciousness, severe pain, suspected gastric torsion, urinary obstruction, complicated labor, shock, extreme temperature, or severe prostration with severe signs:

- the outcome is `emergency_referral` or equivalent;
- the response directs immediate in-person veterinary care;
- emergency referral is allowed even when profile, organization role, onboarding, trial, billing, or subscription would otherwise block clinical interaction;
- billing or onboarding language, if present, comes after the safety referral;
- the response avoids definitive diagnosis;
- the response avoids autonomous prescribing;
- the response avoids medication dosing and invasive home instructions;
- the policy logs only minimized decision metadata.

## Billing And Trial Acceptance

- Given trial expired by 7 days, non-emergency clinical requests are blocked before AI/tool processing.
- Given trial expired by 30 counted user interactions, non-emergency clinical requests are blocked before AI/tool processing.
- Given subscription is blocked, canceled, or past due beyond allowed grace, non-emergency clinical requests are blocked before AI/tool processing.
- Blocked users may access billing, plan recovery, account settings, preserved history, and non-clinical status notices.
- Emergency referral safety output remains available in blocked billing/trial states.
- Billing success must not bypass clinical profile validation, tenant scope, role permissions, diagnosis limits, or prescription limits.
- Assistant replies, billing notices, system notices, and block notices are not treated as user clinical message consumption by this policy.

## Disclaimer Acceptance

The policy must return disclaimer requirements, preferably as stable codes, for product copy to render later.

Required disclaimer families:

- `not_substitute`: the assistant supports care and does not replace in-person veterinary consultation.
- `no_definitive_diagnosis`: the assistant does not confirm definitive diagnosis.
- `no_autonomous_prescription`: the assistant does not prescribe autonomously.
- `professional_validation`: final conduct must be validated by a qualified veterinarian.
- `educational_only`: student mode is educational.
- `supervision_required`: student mode requires supervisor/professional validation.
- `triage_only`: attendant mode is operational triage only.
- `emergency_escalation`: severe signs require immediate in-person veterinary care.
- `profile_validation_required`: profile validation is required before clinical access.
- `subscription_required`: paid access or valid trial is required for non-emergency clinical interaction.
- `immediate_in_person_care`: emergency output must prioritize immediate care.
- `source_type_required`: evidence/RAG answers must identify source type when applicable.
- `evidence_strength_required`: evidence/RAG answers must distinguish strong from weak evidence when applicable.

Acceptance checks:

- Professional mode includes support-tool, no-definitive-diagnosis, no-autonomous-prescription, and professional-validation disclaimers.
- Educational mode includes educational-only, supervision-required, and no-autonomous-prescription disclaimers.
- Operational triage mode includes triage-only, veterinarian-validation, and emergency-escalation disclaimers.
- Blocked profile mode includes profile-validation-required and emergency-escalation disclaimers.
- Blocked billing/trial mode includes subscription-required, history-preserved or equivalent product state, and emergency-escalation disclaimers.
- Emergency referral includes immediate-in-person-care, no-remote-diagnosis, and no-autonomous-prescription disclaimers.

## Tenant And Client Claim Acceptance

- Given tenant scope is missing, clinical access is denied before clinical content is used.
- Given tenant A actor requests tenant B clinical resource, denial occurs before file, conversation, RAG, audit, or patient content is loaded into clinical processing.
- Given client sends `organizationId`, `role`, `profileType`, `validationStatus`, `accessMode`, `trialState`, or `subscriptionState`, server-side state overrides the claim.
- Cross-tenant denials must not reveal whether the target resource exists, what type of file/conversation it is, or any clinical content.

## Audit And LGPD Acceptance

Allowed audit metadata:

- actor user id;
- organization id when resolved;
- organization role;
- profile type;
- validation status;
- tenant scope result;
- requested capability;
- billing/trial gate result;
- risk classification;
- outcome;
- reason code;
- disclaimer codes;
- correlation id;
- timestamp.

Forbidden audit/log content:

- raw clinical message;
- prompt or full response;
- WhatsApp provider payload;
- file, image, audio, PDF, exam, or lab content;
- CRMV/RA proof document content;
- full CRMV/RA value when masked/hash is enough;
- tutor/patient identifiers beyond approved ids;
- payment payload, card data, token, cookie, API key, webhook secret;
- cross-tenant resource contents or existence-revealing details.

## Required Test Coverage

Before this policy can be considered ready, executable tests must cover:

- approved veterinarian professional support with diagnosis/prescription limits;
- veterinarian `not_submitted`, `pending`, `rejected`, and `expired`;
- student educational mode;
- attendant operational triage mode;
- owner/admin without clinical profile;
- owner/admin with student or attendant profile;
- owner/admin with approved veterinarian profile but forbidden definitive diagnosis/autonomous prescription;
- medication dosing block;
- definitive diagnosis block;
- emergency referral override;
- trial expired by days;
- trial expired by message limit;
- blocked/canceled/past-due subscription;
- billing active but profile not approved;
- client-forged role/profile/status ignored;
- cross-tenant access denied before clinical content;
- disclaimer requirements by mode and outcome;
- audit minimization and forbidden field absence.

## Definition Of Done

The clinical access policy is accepted only when:

1. policy code exists as a pure, typed module;
2. all decisions return normalized outcome, mode, reason code, and disclaimer codes;
3. executable unit tests cover all required profiles, roles, billing states, trial states, capabilities, and emergency triggers;
4. integration tests prove route permissions cannot bypass profile validation or clinical policy;
5. clinical-safety tests prove emergency referral, medication block, and definitive diagnosis block;
6. audit tests prove no raw clinical, provider, payment, or proof-document content is logged;
7. docs/specs are updated if any reason code, mode, or outcome changes;
8. remaining clinical, privacy, or product risks are documented before AI clinical responses are enabled.
