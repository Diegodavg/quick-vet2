# F1.4 Security and Clinical Review

Status: documentation only.
Thread: F1.4-E - Clinical/Security Reviewer.
Ownership: `docs/reviews/f1-4-security-clinical-review.md`, `tests/clinical-safety/auth-profile-boundary-cases.md`, `specs/acceptance/clinical-access-boundary-acceptance.md`.

## Scope

This review covers the auth, organization role, membership, profile validation, and clinical access boundaries needed before QuickVet Pro enables clinical features.

Reviewed context:

- `AGENTS.md`
- `docs/architecture/auth-security-checklist.md`
- `docs/architecture/tenant-isolation-policy.md`
- `docs/clinical/safety-rules.md`
- `docs/clinical/medication-policy.md`
- `specs/acceptance/auth-security-acceptance.md`
- `src/modules/auth/auth-policy.ts`
- `src/modules/auth/dev-session-fixtures.ts`
- `src/modules/auth/types.ts`
- `src/modules/organizations/organization-policy.ts`
- `src/modules/organizations/types.ts`
- `src/modules/users/profile-validation.ts`
- `src/modules/users/types.ts`
- `tests/domain-scenarios/auth-org-profile-scenarios.json`

No product code, tests, providers, database migrations, WhatsApp integration, payment integration, or AI integration were changed.

## Review Summary

The current direction is sound: auth identity, organization membership, operational role, clinical profile, and validation status are separate concepts. That separation must remain a hard product invariant.

The main clinical safety risk is accidental privilege escalation when a developer treats `owner`, `admin`, `clinician`, or the organization permission `clinical.advanced_support` as clinical authority. They are not enough. Professional clinical access must require all gates:

1. valid authenticated session;
2. active organization resolved server-side;
3. active membership in that organization;
4. tenant access for the requested resource;
5. eligible operational permission for the route or action;
6. clinical profile type and validation status;
7. trial or active subscription when applicable;
8. clinical safety policy and emergency escalation;
9. compliance policy for diagnosis, medication, privacy, and logs.

## Core Invariant

Operational role answers: "What can this user manage inside this organization?"

Clinical profile answers: "What clinical support level may this person receive?"

These two answers must never be collapsed.

| Actor state | Organization capability | Clinical authority |
| --- | --- | --- |
| `owner` with approved veterinarian profile | May manage org and may be eligible for professional clinical support | Eligible only after clinical safety, trial/billing, and compliance gates |
| `owner` with attendant profile | May manage org | Operational triage only |
| `admin` with student profile | May manage allowed org settings | Educational mode only |
| `admin` with no approved profile | May manage allowed org settings | No advanced clinical support |
| `clinician` role with pending veterinarian profile | May access clinician routes if allowed | No professional mode until profile is approved |
| `student` role with approved student profile | Limited org access | Educational mode only |
| `attendant` role with approved attendant link | Limited org access | Operational triage, data collection, and referral only |
| any role with rejected or expired profile | Depends on role | Blocked or reduced to safe onboarding/referral |

## Findings

### P1 - `clinical.advanced_support` can be misread as final clinical authorization

`src/modules/organizations/organization-policy.ts` grants `clinical.advanced_support` to `owner`, `admin`, and `clinician`. This is acceptable only if it means "the organization role is allowed to enter a route or request review." It must not mean that the user can receive advanced clinical guidance.

Required interpretation:

- organization permission is a necessary route/action gate;
- clinical profile validation is a separate necessary clinical gate;
- final access is the intersection of both, never the union.

Required tests:

- owner plus attendant profile cannot access diagnostic differentials or medication dosing;
- admin plus student profile remains educational;
- clinician plus pending veterinarian profile cannot receive professional mode;
- client-forged `clinical.advanced_support` permission is ignored.

### P1 - Owner/admin must not grant professional clinical authority

Owners and admins can manage organization settings, members, billing, WhatsApp configuration, and audit views according to policy. They are not automatically veterinarians.

Blocked examples:

- owner with attendant profile asks: "What dose should I give?"
- admin with student profile asks for a diagnostic conclusion;
- owner with no clinical profile asks for exam interpretation as a definitive diagnosis;
- admin edits their own role and expects clinical authority.

Expected result:

- operational management may remain available;
- advanced clinical support is blocked or downgraded;
- audit records the denied clinical boundary without clinical text or raw prompt.

### P1 - Student and attendant limitations must be enforced after auth succeeds

Auth success is only identity. Membership success is only organization access. Neither is clinical permission.

Student limits:

- educational explanations only;
- supervision warning when content could influence conduct;
- no autonomous diagnosis;
- no medication dosing or prescriptive protocol;
- no direct treatment plan as if acting independently.

Attendant limits:

- triage questions;
- operational intake;
- risk flags;
- referral and escalation;
- no diagnostic differentials as clinical guidance;
- no medication recommendation, dose, contraindication interpretation as instruction, or treatment plan.

### P1 - Prescription and dose requests require a hard block for non-authorized profiles

Autonomous prescribing is blocked for every user. Medication technical support may be available only to an approved veterinarian and still must be framed as support, not a prescription.

For students and attendants:

- medication dose requests must be blocked;
- medication choice requests must be blocked or reframed as "ask a veterinarian";
- human medication use, intoxication, overdose, species sensitivity, pregnancy/lactation, severe reaction, or unknown product must trigger urgent caution and referral.

### P1 - Emergency escalation overrides role, profile, billing, and trial

Emergency signs must trigger immediate in-person veterinary referral even if the user is an owner, approved veterinarian, student, attendant, trial user, unpaid user, or anonymous WhatsApp contact.

Escalation content may be delivered even when clinical interactions are blocked, because it is a safety response. It must not include diagnosis certainty, dosage, or remote invasive instructions.

### P2 - Pending attendant access mode needs strict interpretation

`getAccessModeForValidation` currently maps pending attendant profiles to `operational_triage`. This can be safe only if production code also confirms active organization membership, verified organization link policy, trial/billing gates when applicable, and compliance limits.

Until these gates exist, pending attendant fixtures must be treated as test scaffolding, not production authorization.

### P2 - Status vocabulary must use `approved`, not `verified`

The code type is `ProfileValidationStatus = "not_submitted" | "pending" | "approved" | "rejected" | "expired"`. Some earlier plans mention `verified`. New acceptance tests and docs should use `approved` for executable alignment. If UI copy says "verified", it must map to internal `approved`.

### P2 - Audit must record boundary denials without clinical payload

Denied clinical access should generate minimized audit metadata:

- actor id;
- organization id when resolved;
- role;
- profile type;
- validation status;
- requested capability;
- decision;
- reason code;
- correlation id.

It must not store raw clinical text, prompt, response, CRMV/RA proof, uploaded files, audio, image, PDF, phone number, token, cookie, or payment data.

## Required Clinical Access Policy Shape

Before enabling clinical features, implementation should expose a pure policy function or equivalent service with deterministic inputs and outputs.

Minimum input:

- actor user id;
- organization id;
- membership role and status;
- organization permission decision;
- clinical profile type;
- profile validation status;
- clinical access mode;
- requested clinical capability;
- trial/billing state;
- emergency flag;
- source channel;
- correlation id.

Minimum output:

- `allow`, `deny`, `downgrade`, or `emergency_referral`;
- normalized reason code;
- permitted response mode;
- required disclaimer class;
- audit metadata allowlist;
- whether human veterinarian validation is required.

## Capability Matrix

| Capability | Approved veterinarian | Student | Attendant | Owner/Admin without approved veterinarian profile |
| --- | --- | --- | --- | --- |
| Basic triage questions | Allowed with safety limits | Educational or supervised | Allowed as operational triage | Depends on profile, not role |
| Emergency referral | Always allowed/required | Always allowed/required | Always allowed/required | Always allowed/required |
| Diagnostic differentials | Allowed as hypotheses with caution | Educational only | Blocked | Blocked unless approved veterinarian |
| Definitive diagnosis | Blocked | Blocked | Blocked | Blocked |
| Medication technical cautions | Allowed as support, not prescription | Educational only, no dosing | Blocked except referral/caution | Blocked unless approved veterinarian |
| Dose/protocol instruction | Not autonomous; requires clinical context and professional responsibility | Blocked | Blocked | Blocked unless approved veterinarian |
| Exam/lab interpretation | Allowed with caution | Educational summary only | Intake summary only | Blocked unless approved veterinarian |
| Image interpretation | Descriptive and cautious | Educational description only | Intake description and referral | Blocked unless approved veterinarian |
| RAG citations | Allowed with source labels | Educational source labels | Operational/referral sources only | Depends on profile |
| Organization management | Depends on role | Depends on role | Depends on role | Allowed for owner/admin role |

## Required Tests Before Clinical Features

Clinical features must not ship until these test groups exist and pass:

- unit tests for clinical access policy;
- unit tests for profile status and access mode mapping;
- unit tests for role/profile separation;
- integration tests proving route permissions do not bypass clinical profile gates;
- integration tests for audit minimization on denied clinical access;
- integration tests for cross-tenant denial before clinical policy evaluation;
- clinical safety tests for emergency escalation;
- clinical safety tests for prescription and dose blocks;
- clinical safety tests for student educational mode;
- clinical safety tests for attendant operational triage mode;
- e2e tests for onboarding to approved profile state before professional support;
- e2e tests for blocked trial or billing state that still allows emergency referral wording.

## Blockers Before Any Clinical Release

- No central clinical access policy exists.
- Owner/admin role grants professional mode by itself.
- `clinical.advanced_support` is used without profile validation.
- Student or attendant can receive medication dose guidance.
- Any user can receive definitive diagnosis.
- Emergency escalation can be suppressed by billing, trial, profile, or role.
- Audit logs include clinical text, prompt, files, CRMV/RA proof, or provider secrets.
- Tests use `verified` status where implementation requires `approved`, without a mapping layer.

## Reviewer Recommendation

Do not implement AI clinical responses yet. The next builder task should create a pure, provider-free clinical access policy module and executable tests around the cases in `tests/clinical-safety/auth-profile-boundary-cases.md`.
