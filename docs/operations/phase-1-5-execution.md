# Fase 1.5 - Clinical Access Policy Execution

Date: 2026-05-19
Status: documentation only
Thread: F1.5-A - Clinical Access Planner
Ownership: `docs/operations/phase-1-5-execution.md`, `docs/architecture/clinical-access-policy.md`, `specs/features/clinical-access-policy.md`

## Objective

Fase 1.5 defines and prepares a pure clinical access policy before QuickVet Pro implements AI clinical responses, WhatsApp clinical workflows, RAG answers, medication support, exam interpretation, image interpretation or production billing gates.

The goal is to make one deterministic policy boundary answer this question:

> Given the authenticated actor, tenant context, membership role, clinical profile, requested clinical capability, emergency flags and trial/billing state, what response mode is allowed and what safety boundaries are required?

This phase does not connect providers, call LLMs, query RAG, process WhatsApp messages, charge Mercado Pago, create migrations or implement full product behavior.

## Why This Phase Exists

F1.4 established the core safety invariant:

- organization role is operational authority;
- clinical profile validation is clinical eligibility;
- neither one can replace the other;
- emergency referral overrides role, profile, trial and billing gates.

F1.5 turns that invariant into a planned implementation boundary so future builders do not scatter clinical authorization across routes, agents, prompts, UI copy or provider adapters.

## Scope

In scope:

- define the pure policy contract;
- define requested clinical capabilities;
- define policy inputs and outputs;
- define normalized decisions and reason codes;
- define response modes and disclaimer classes;
- define emergency override behavior;
- define role/profile/capability matrix;
- define audit metadata allowlist;
- define thread plan for implementation and verification.

Out of scope:

- implementing the policy code in this thread;
- implementing executable tests in this thread;
- connecting Clerk, Supabase Auth, Auth.js or Prisma;
- integrating WhatsApp, Mercado Pago, storage, RAG, LLMs or embeddings;
- creating database migrations;
- changing UI behavior;
- generating clinical answers.

## Thread Plan

| Thread | Agent | Ownership | Output |
| --- | --- | --- | --- |
| F1.5-A | Clinical Access Planner | This plan, architecture doc and feature spec | Deterministic policy design and execution sequence. |
| F1.5-B | Backend Policy Builder | `src/modules/clinical-access/`, related exports only | Pure TypeScript policy types and evaluator, no providers. |
| F1.5-C | Clinical Safety Tester | `tests/clinical-safety/`, `tests/static/` as assigned | Executable or no-dependency scenarios for role/profile/emergency boundaries. |
| F1.5-D | Unit Test Builder | `tests/unit/clinical-access-*` or equivalent | Unit test plan or executable tests for every core decision branch. |
| F1.5-E | Security/Audit Reviewer | `docs/reviews/`, `specs/acceptance/` as assigned | Review of audit minimization, LGPD, tenant isolation and denial behavior. |
| F1.5-F | Integration Boundary Planner | `specs/acceptance/`, `docs/architecture/` as assigned | Boundaries showing auth, tenant, trial and clinical policy order. |
| F1.5-G | Coordinator/Reporter | `docs/operations/phase-1-5-report.md` | Final execution report and static check summary. |

Threads may run in parallel only when ownership is disjoint. Builders must not overwrite planner/reviewer files without explicit coordination.

## Recommended Execution Order

1. F1.5-A creates this plan and the architecture/spec.
2. F1.5-B creates the pure policy module with typed inputs, outputs, capabilities, reason codes and decision function.
3. F1.5-C converts existing clinical safety cases into policy scenarios.
4. F1.5-D adds unit coverage for the policy matrix, or prepares executable tests if the Node toolchain is still blocked.
5. F1.5-E reviews for LGPD, audit minimization, role/profile separation and emergency overrides.
6. F1.5-F documents integration order with auth, tenant isolation, trial/billing and AI coordinator.
7. F1.5-G runs available no-dependency checks and writes the report.

## Policy Boundary To Build

Recommended module:

```text
src/modules/clinical-access/
  AGENTS.md
  types.ts
  clinical-access-policy.ts
  index.ts
```

The policy must be pure:

- no network calls;
- no database calls;
- no current-time reads inside the evaluator;
- no provider SDK imports;
- no prompts;
- no RAG retrieval;
- no file reads;
- no logging side effects;
- no mutation of trial counters.

All required state must be passed as input.

## Minimum Inputs

The policy should receive trusted server-side state only:

- authenticated actor id, or anonymous channel state;
- organization id, when resolved;
- tenant decision from auth/organization policy;
- membership role and status;
- organization permissions relevant to the request;
- clinical profile type;
- clinical profile validation status;
- clinical access mode;
- requested clinical capability;
- emergency flags detected by upstream triage/rules;
- trial/billing gate state;
- source channel, such as app, WhatsApp, admin or internal worker;
- correlation id;
- optional feature flags for safe rollout.

Client-provided role, organization id, profile type, validation status, access mode or permission claims must never be treated as final authority.

## Minimum Outputs

The policy should return a typed decision containing:

- outcome: `allow`, `deny`, `downgrade`, `emergency_referral`, `needs_profile_validation`, `needs_subscription` or `needs_tenant_access`;
- reason code;
- permitted response mode;
- requested capability;
- allowed capability, when downgraded;
- required disclaimer class;
- whether veterinarian validation is required;
- whether AI/RAG/tools may be called;
- whether file content may be read;
- whether medication details may be generated;
- whether the interaction may count toward trial usage;
- audit metadata allowlist;
- user-facing safety category, without raw message text.

## Core Decision Order

1. Normalize requested capability.
2. If emergency flags are present, return `emergency_referral` before billing/trial denial.
3. Validate tenant/auth/membership gates.
4. Reject client-forged authority and rely on server state.
5. Apply profile validation and access mode.
6. Apply capability-specific blocks, especially diagnosis and medication.
7. Apply trial/billing gate for non-emergency clinical interaction.
8. Select response mode and disclaimer class.
9. Return minimized audit metadata.

Emergency response must not become a shortcut to diagnosis, prescription, remote invasive instruction or cross-tenant content access.

## Capability Groups

| Group | Examples | Default Risk |
| --- | --- | --- |
| Administrative | onboarding, billing, profile submission | Low clinical risk, still sensitive. |
| Operational triage | intake questions, urgency flags, referral routing | Medium; allowed for attendants with limits. |
| Educational | student explanation, source summary, general concepts | Medium; must include supervision boundary when relevant. |
| Professional support | differentials, cautious exam interpretation, medication cautions | High; requires approved veterinarian and safety checks. |
| Forbidden autonomous output | definitive diagnosis, autonomous prescription, unsupported dose/protocol | Blocked or downgraded for all profiles. |
| Emergency referral | severe signs requiring immediate care | Always required when triggered. |

## Required Reason Code Families

- auth and tenant: `tenant_scope_required`, `membership_not_active`, `permission_denied`;
- profile: `clinical_profile_missing`, `clinical_profile_pending`, `clinical_profile_rejected`, `clinical_profile_expired`;
- role/profile boundary: `role_not_clinical_authority`, `student_educational_only`, `attendant_triage_only`;
- safety: `emergency_referral_required`, `definitive_diagnosis_blocked`, `prescription_blocked`, `medication_dosing_blocked`;
- commercial gate: `trial_or_subscription_required`;
- integrity: `client_claim_ignored`, `unsafe_capability`;
- fallback: `policy_input_invalid`.

## Required Test Groups

Before clinical features ship, tests must cover:

- approved veterinarian professional support with limits;
- pending/rejected/expired veterinarian blocked or downgraded;
- owner/admin without approved veterinarian profile blocked from professional mode;
- student educational mode and medication/dose blocks;
- attendant operational triage and diagnosis/medication blocks;
- definitive diagnosis blocked for every profile;
- autonomous prescribing blocked for every profile;
- emergency referral override for every profile and billing/trial state;
- trial expired blocks non-emergency clinical access but not safety referral;
- client-forged role/profile/status/organization claims ignored;
- cross-tenant denial before private clinical content is used;
- audit metadata excludes raw clinical content, prompts, files and provider payloads.

## Acceptance For F1.5

F1.5 is complete when:

1. the pure policy architecture is documented;
2. implementation ownership is clear;
3. capability, outcome, reason code and disclaimer vocabulary is defined;
4. the role/profile/capability matrix is explicit;
5. emergency override behavior is explicit;
6. trial/billing interaction is explicit;
7. audit and LGPD restrictions are explicit;
8. future implementation and test threads can build without adding providers or AI.

## Risks

| Risk | Mitigation |
| --- | --- |
| Role and clinical authority get merged again | Central policy requires both tenant permission and profile validation. |
| Emergency bypass leaks clinical content | Emergency path allows referral wording only and still respects tenant privacy. |
| Trial/billing blocks safety message | Emergency referral is evaluated before commercial denial. |
| Student or attendant receives prescription-like output | Capability matrix blocks dose/protocol and autonomous treatment. |
| Audit logs collect raw prompts | Output includes an audit allowlist and reason codes only. |
| Policy becomes provider-coupled | F1.5 requires pure inputs and no SDK imports. |

## Handoff To F1.5-B

Implement only a pure domain policy. Do not connect providers.

Expected initial files:

- `src/modules/clinical-access/types.ts`
- `src/modules/clinical-access/clinical-access-policy.ts`
- `src/modules/clinical-access/index.ts`
- `src/modules/clinical-access/AGENTS.md`

Use existing vocabulary where possible:

- `MembershipRole`
- `MembershipStatus`
- `OrganizationPermission`
- `ClinicalProfileType`
- `ProfileValidationStatus`
- `ClinicalAccessMode`

The evaluator should be deterministic, easy to unit test and fail closed when required inputs are missing or inconsistent.
