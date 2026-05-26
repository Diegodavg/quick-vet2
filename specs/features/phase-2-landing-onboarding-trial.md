# Feature Spec - Phase 2 Landing, Onboarding, Validation and Trial

## Goal

Implement the first local product experience for QuickVet Pro:

- commercial landing page;
- onboarding for user and organization;
- profile validation model;
- trial activation and usage state.

The implementation must stay local and must not integrate real WhatsApp, payment, CRMV, RA, storage, database, LLM or RAG providers.

## Users

### Veterinarian

Needs CRMV validation before full clinical resources are unlocked.

Allowed after approval:

- clinical triage support;
- differential reasoning support;
- evidence-based explanations;
- medication information with professional responsibility and safety checks.

Not allowed:

- autonomous definitive diagnosis by the system;
- autonomous prescription by the system;
- bypass of emergency referral rules.

### Veterinary Student

Needs RA, enrollment or institutional proof.

Allowed:

- educational explanations;
- supervised-style reasoning;
- triage learning;
- evidence summaries with educational warnings.

Not allowed:

- advanced clinical recommendation without validation;
- prescription-like output;
- definitive diagnosis framing.

### Attendant

Needs institutional link to a registered clinic, hospital or pet shop.

Allowed:

- triage intake;
- operational guidance;
- collecting missing information;
- immediate referral guidance.

Not allowed:

- advanced clinical diagnosis;
- medication conduct;
- prescription-like guidance.

## Landing Requirements

The landing page must include:

- clear headline;
- value proposition for veterinary teams using WhatsApp;
- explanation of the assistant;
- benefits for clinics, hospitals, pet shops, veterinarians and students;
- section about WhatsApp-first support;
- section about evidence-based AI;
- section about safety and clinical limits;
- pricing/trial area with placeholder values if needed;
- CTA to start free trial;
- FAQ;
- links or placeholders for terms, privacy and clinical disclaimer.

The landing must not claim:

- definitive diagnosis;
- autonomous prescription;
- replacement of in-person veterinary care;
- guaranteed outcome;
- official CRMV validation before the provider exists.

## Onboarding Requirements

The onboarding flow must capture:

- user identity from local/mock auth boundary;
- organization name and type;
- profile type;
- validation evidence metadata;
- terms acceptance;
- privacy acceptance;
- clinical responsibility notice acceptance;
- trial activation request.

The onboarding must expose a clear state for:

- missing organization;
- missing profile;
- pending validation;
- limited access;
- active trial;
- expired trial;
- ready for subscription.

## Validation Requirements

Validation must be represented by a local domain model.

Required fields:

- profile type;
- validation type;
- status;
- submitted at;
- reviewed at;
- reviewer id placeholder;
- rejection reason code;
- expiration date when applicable;
- audit event id.

Validation types:

- `crmv`;
- `student_ra`;
- `student_institutional_proof`;
- `organization_link`;
- `manual_review`.

Validation statuses:

- `not_started`;
- `pending`;
- `approved`;
- `rejected`;
- `needs_review`;
- `expired`.

Sensitive document contents must not be logged. Until storage is implemented, only synthetic metadata or placeholder file descriptors may be used.

## Trial Requirements

Trial starts only when minimum onboarding requirements are complete.

Minimum requirements:

- active user context;
- organization exists;
- profile selected;
- terms accepted;
- privacy accepted;
- clinical disclaimer accepted.

Trial limits:

- 7 days after activation;
- 30 consumed user-originated interactions;
- expire on whichever limit happens first.

Count as trial consumption:

- user text message;
- user audio event;
- user image event;
- user PDF/document event;
- relevant user-originated assistant interaction.

Do not count initially:

- assistant responses;
- system notices;
- billing notices;
- duplicate delivery retries;
- failed provider events that are not processed.

After expiration:

- block new clinical interactions;
- preserve history;
- allow subscription screen;
- show upgrade state;
- keep audit trail.

## Local Architecture

Phase 2 should prefer pure local contracts before providers:

- `src/modules/onboarding`;
- `src/modules/organizations`;
- `src/modules/users`;
- `src/modules/billing` for trial state only;
- `src/modules/audit`;
- existing clinical access policy module.

No provider should be imported directly into domain policies.

## Events

Expected future events:

- `landing_cta_clicked`;
- `onboarding_started`;
- `organization_created`;
- `profile_selected`;
- `validation_submitted`;
- `validation_status_changed`;
- `terms_accepted`;
- `privacy_accepted`;
- `clinical_disclaimer_accepted`;
- `trial_started`;
- `trial_message_consumed`;
- `trial_expired_by_days`;
- `trial_expired_by_messages`;
- `trial_block_applied`;

Events must avoid raw clinical data, document contents and secrets.

## Test Expectations

Phase 2 implementation should add tests for:

- landing CTA paths;
- onboarding step requirements;
- validation status transitions;
- profile-based access limits;
- trial start eligibility;
- trial expiration by days;
- trial expiration by messages;
- no assistant response consumption;
- audit minimization;
- tenant/organization scope.

## Handoff to Phase 3

Phase 3 WhatsApp ingestion can start after Phase 2 provides stable gates for:

- organization;
- user profile;
- validation status;
- trial status;
- consent and disclaimer;
- tenant scope;
- audit-safe events.
