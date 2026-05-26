# Phase 2 Execution - Landing, Onboarding, Validation and Trial

## Objective

Plan the local implementation of Phase 2 for QuickVet Pro without connecting real APIs or implementing external providers.

Phase 2 prepares:

- commercial landing page;
- onboarding flow;
- profile validation for CRMV, RA/student proof and institutional link;
- free trial rules for 7 days or 30 consumed messages;
- safe gates before WhatsApp, AI, Mercado Pago or production clinical features.

This phase must preserve the product boundary: QuickVet Pro supports veterinary reasoning, triage and evidence consultation, but does not replace in-person veterinary care, does not issue definitive diagnosis and does not prescribe autonomously.

## Non-Goals

Phase 2 must not:

- connect WhatsApp Business Platform API;
- connect Evolution API, Baileys or any real messaging provider;
- configure Mercado Pago;
- process real payments;
- call LLMs, embeddings or vector databases;
- process real clinical files, exams, images or audios;
- implement production CRMV/RA validation against external sources;
- store real sensitive clinical data;
- bypass existing clinical access and audit rules.

## Product Scope

### Landing

The first screen should be a commercial page for clinics, veterinary hospitals, pet shops, veterinarians and students. It should explain:

- what QuickVet Pro is;
- value proposition for WhatsApp-first veterinary support;
- evidence-based AI positioning;
- clinical safety limits;
- trial offer;
- plans and CTA;
- FAQ;
- links to terms, privacy policy and clinical disclaimer.

The landing can use local/static content only. Pricing values can be placeholders until commercial approval.

### Onboarding

The onboarding should guide the user through:

1. account creation or local mock session;
2. organization creation;
3. profile selection;
4. validation evidence submission;
5. acceptance of terms, privacy and clinical responsibility notice;
6. trial activation or pending review state.

Supported profiles:

- veterinarian with CRMV;
- veterinary student with RA, enrollment or institutional proof;
- clinic, hospital or pet shop attendant linked to an organization.

### Validation

Validation in Phase 2 is local and provider-free. It should model statuses and decisions, not perform official verification.

Required statuses:

- `not_started`;
- `pending`;
- `approved`;
- `rejected`;
- `needs_review`;
- `expired`.

Rules:

- veterinarian clinical access requires approved CRMV validation;
- student access requires educational limits and warnings;
- attendant access is restricted to triage, operational orientation and referral;
- unknown or unvalidated users must not access advanced clinical features;
- all validation changes must be auditable without logging raw sensitive documents.

### Trial

The trial ends when the first of these conditions occurs:

- 7 days after activation;
- 30 consumed user-originated interactions.

Phase 2 should keep the established recommendation: count user-originated messages and relevant uploaded files, not assistant responses. This can be revised later by product and billing, but should not change silently.

After trial expiration:

- block new clinical interactions;
- preserve history;
- allow access to subscription/billing screen;
- show clear WhatsApp/app copy for later phases;
- unblock after paid subscription in a future Mercado Pago phase.

## Threads

| Thread | Assigned role | Scope | Output |
| --- | --- | --- | --- |
| F2-A | Architect/Planner | Plan Phase 2, boundaries, acceptance and handoff | This document, feature spec, acceptance spec and report |
| F2-B | Product/UX Builder | Implement landing and onboarding shell with local state only | Future code and UI docs |
| F2-C | Domain Builder | Implement validation and trial pure policies | Future local modules and unit tests |
| F2-D | Tester | Add executable tests for landing gates, onboarding, validation and trial | Future unit/static/runtime tests |
| F2-E | Security Reviewer | Review LGPD, audit minimization, tenant scope and sensitive upload boundaries | Future security review |
| F2-F | Clinical Safety Reviewer | Review profile limits, disclaimers and clinical access gates | Future clinical review |
| F2-G | Reviewer/Integrator | Check build, docs, specs, traceability and readiness for Phase 3 | Future integration report |

## Implementation Order

1. Confirm current local app structure and existing contracts.
2. Implement landing shell with CTA to trial/onboarding.
3. Implement onboarding route with local/mock session boundary.
4. Add organization creation flow using local contracts only.
5. Add profile selection and validation status model.
6. Add trial policy module and UI status.
7. Add dashboard entry state for subscription, usage and next action.
8. Add tests for policies, gates, copy and no-provider boundaries.
9. Run full check, typecheck, lint and build.
10. Produce Phase 2 closeout report and handoff to Phase 3.

## Definition of Done

Phase 2 is done only when:

1. landing page exists and leads to onboarding;
2. onboarding captures organization and profile intent;
3. validation statuses are modeled without external verification;
4. trial policy enforces 7 days or 30 consumed interactions, whichever comes first;
5. unvalidated users and expired trials are blocked from clinical interaction gates;
6. profile-specific access limits are visible in UI and covered by tests;
7. audit events avoid raw clinical content, document contents and secrets;
8. tenant/organization scope is respected by contracts and tests;
9. docs, specs and acceptance criteria are updated;
10. `npm run check`, typecheck, lint and build pass;
11. report lists files changed, commands run, risks and next steps.

## Risks

- CRMV and RA validation can be mistaken for official verification if copy is unclear.
- Trial counters can diverge later between WhatsApp, app and billing if not modeled centrally.
- Landing copy can overpromise clinical capability if disclaimers are weak.
- Upload fields can create LGPD risk if they invite real documents before storage and retention rules exist.
- Attendant access can drift into clinical recommendation unless profile gates are explicit.
- Mock/local auth can leak into production if guarded incorrectly.
- Pricing placeholders can be interpreted as final commercial policy.

## Handoff to Phase 3

Phase 3 should start only after Phase 2 proves the local gates for:

- active organization;
- accepted terms/privacy/clinical disclaimer;
- approved or appropriately limited profile;
- active trial or paid state placeholder;
- tenant-scoped user context;
- audit-safe interaction logging.

Phase 3 can then add WhatsApp provider adapters for receiving text, audio, image and PDF events without needing to redesign onboarding or trial rules.
