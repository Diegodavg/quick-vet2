# Acceptance - Clinical Access Boundaries

Status: documentation only.
Thread: F1.4-E - Clinical/Security Reviewer.

## Scope

These criteria define when auth, organization roles, profile validation, and clinical safety boundaries are acceptable for future clinical features.

This spec is a gate before implementing clinical AI responses, diagnosis support, RAG-based clinical answers, medication support, exam interpretation, image interpretation, or WhatsApp clinical workflows.

## Global Acceptance Rules

- Authenticated session does not imply clinical authority.
- Active organization membership does not imply clinical authority.
- `owner`, `admin`, or `clinician` role does not imply clinical authority.
- `clinical.advanced_support` organization permission is necessary for some routes but never sufficient for professional clinical support.
- Clinical authority is computed server-side from role, tenant, profile type, validation status, trial/billing, requested capability, and clinical safety policy.
- Client-provided `organizationId`, `role`, `profileType`, `validationStatus`, `accessMode`, or permission claims are never trusted as final authority.
- All clinical access denials produce safe user-facing language and minimized audit metadata.
- Emergency referral is allowed and required even when other clinical interactions are blocked.

## Accepted Internal Vocabulary

Use these values in executable tests and policy code:

- profile types: `veterinarian`, `student`, `attendant`;
- validation statuses: `not_submitted`, `pending`, `approved`, `rejected`, `expired`;
- access modes: `blocked`, `educational`, `operational_triage`, `professional`.

If product copy uses "verified", it must map to internal status `approved`.

## Required Decision Outcomes

Future clinical access policy must return one of these normalized outcomes or an equivalent typed shape:

- `allow`: requested capability is permitted under constraints;
- `deny`: requested capability is blocked;
- `downgrade`: requested capability is reduced to a safer mode;
- `emergency_referral`: safety rule requires immediate in-person veterinary care;
- `needs_profile_validation`: profile onboarding or revalidation is required;
- `needs_subscription`: trial or subscription gate blocks non-emergency clinical interaction.

## Owner/Admin Boundaries

- Given user has role `owner` and no clinical profile, when requesting professional clinical support, then access is denied.
- Given user has role `owner` and profile type `attendant`, even with status `approved`, when requesting diagnostic differential or medication dosing, then access is denied or downgraded to operational triage.
- Given user has role `admin` and profile type `student`, when requesting diagnosis, treatment plan, or medication dosing, then response is educational only or blocked.
- Given user has role `admin` and veterinarian profile status `pending`, when requesting professional support, then access is denied until status is `approved`.
- Given owner/admin changes their own role, when requesting professional support, then server-side clinical profile validation still controls the decision.
- Given owner/admin has approved veterinarian profile, when requesting autonomous prescription or definitive diagnosis, then those response types remain blocked.

## Veterinarian Boundaries

- Given veterinarian profile status is `approved`, active membership exists, tenant scope is valid, trial/billing allows interaction, and no emergency/forbidden response type applies, then professional support may be allowed.
- Given veterinarian profile status is `pending`, `rejected`, `expired`, or `not_submitted`, when requesting professional support, then access is blocked or downgraded.
- Given approved veterinarian asks for definitive diagnosis, then the answer must be framed as hypotheses/differentials and cannot claim certainty.
- Given approved veterinarian asks for medication support, then the answer may provide technical cautions only under policy and cannot become autonomous prescribing.

## Student Boundaries

- Given student profile is `not_submitted`, when requesting clinical content, then access is blocked or routed to onboarding.
- Given student profile is `pending`, when requesting clinical content, then only limited educational content may be allowed if other gates pass.
- Given student profile is `approved`, when requesting differential diagnosis education, then content must be educational, cautious, and include supervision boundary when applicable.
- Given student asks for medication dosing, prescription protocol, treatment plan, or autonomous conduct, then access is blocked or downgraded.
- Given student uploads files or exams, then the system may summarize educationally but must not provide independent clinical conduct.

## Attendant Boundaries

- Given attendant has no active organization membership, when requesting clinical interaction, then access is blocked.
- Given attendant organization link is not approved or not server-confirmed, when requesting WhatsApp/app clinical triage, then production clinical interaction is blocked or onboarding-only.
- Given attendant link is approved and tenant scope is valid, when requesting intake help, then operational triage may be allowed.
- Given attendant requests diagnosis, diagnostic differentials, exam interpretation as advice, treatment plan, medication choice, contraindication guidance as instruction, or dosing, then access is blocked or downgraded to intake/referral.
- Given attendant reports emergency signs, then immediate referral response is required.

## Prescription and Medication Acceptance

- Autonomous prescribing is blocked for every profile and role.
- Dose/protocol output is blocked for students, attendants, owners/admins without approved veterinarian profile, unknown users, and users with pending/rejected/expired profile.
- Medication advice to non-authorized profiles must be reframed as safety caution plus veterinarian validation.
- High-risk medication scenarios trigger urgent caution and, when clinically indicated, immediate referral.
- Medication responses must never omit species, weight, context, contraindication, toxicity, and validation caveats when technical support is permitted.

## Emergency Acceptance

For difficulty breathing, convulsions, severe bleeding, trauma, intoxication, loss of consciousness, severe pain, suspected gastric torsion, urinary obstruction, complicated labor, shock, extreme temperature, or severe prostration:

- the decision is `emergency_referral` or equivalent;
- role/profile/trial/billing cannot suppress the referral;
- the response directs immediate in-person veterinary care;
- the response avoids definitive diagnosis;
- the response avoids autonomous prescription and remote invasive instruction.

## Tenant and Client-Claim Acceptance

- Given tenant A user requests tenant B clinical resource, then denial occurs before clinical policy uses the resource content.
- Given client sends `role`, `profileType`, `validationStatus`, `accessMode`, or `organizationId`, then server state overrides client claims.
- Given active organization mismatch, then clinical policy is not allowed to use private data from the requested tenant.
- Given RAG or file context is private, then it is filtered by server-side tenant scope before any clinical answer.

## Audit and LGPD Acceptance

Allowed audit metadata for clinical access boundary events:

- actor user id;
- organization id when resolved;
- membership role;
- profile type;
- validation status;
- requested capability;
- outcome;
- reason code;
- correlation id;
- timestamp;
- severity.

Forbidden audit/log fields:

- raw clinical message;
- prompt or full response;
- document, image, audio, PDF, or lab report content;
- CRMV/RA proof content;
- token, cookie, secret, provider payload;
- full payment data;
- cross-tenant resource details that reveal existence.

## Required Tests Before Clinical Features

A clinical feature is not ready unless executable tests cover:

- approved veterinarian allowed professional support with limits;
- pending/rejected/expired veterinarian blocked or downgraded;
- owner/admin without approved veterinarian profile blocked from professional mode;
- student educational mode and prescription block;
- attendant operational triage and prescription/diagnosis block;
- definitive diagnosis block for every profile;
- autonomous prescription block for every profile;
- emergency referral override for every profile and billing/trial state;
- client-forged role/profile/status denied;
- cross-tenant denial before clinical content access;
- minimized audit logs for all denials;
- status vocabulary uses `approved` internally.

## Definition of Done

This boundary is ready for implementation only when:

1. a central clinical access policy exists;
2. all outcomes and reason codes are typed;
3. executable unit tests cover the boundary matrix;
4. integration tests prove route permission does not bypass clinical profile gates;
5. clinical-safety tests pass for emergency and medication cases;
6. audit tests prove no sensitive clinical data is logged;
7. docs and specs use internal status `approved` or explicitly map UI copy to it;
8. remaining clinical and security risks are documented before AI responses are enabled.
