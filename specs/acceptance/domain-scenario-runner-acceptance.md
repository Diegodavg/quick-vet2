# Acceptance - Domain Scenario Runner

Status: documentation/scenario artifact only.
Thread: F1.6-C - Clinical Scenario Expander.
Owner: Clinical Safety Scenario Builder.

## Scope

This acceptance spec defines the minimum bar for a future domain scenario runner that loads scenario artifacts from `tests/domain-scenarios/` and validates pure domain policy behavior.

The runner must not implement product behavior by itself. It must execute deterministic domain modules such as `clinical-access-policy` and compare their decisions with scenario expectations.

## Required Inputs

The runner must support scenario files with:

- `version`;
- `thread`;
- `scope`;
- `moduleUnderTest`;
- `entrypoint`;
- `status`;
- `notes`;
- `forbiddenFixtureContent`;
- `scenarioDefaults`;
- `scenarios`.

Each scenario must include:

- stable `id`;
- `category`;
- `title`;
- `input`;
- `expectedDecision`;
- `requiredDisclaimers` when the policy or response layer is expected to expose them later;
- `auditAssertions`;
- `riskTags`.

## Clinical Access Runner Acceptance

For `tests/domain-scenarios/clinical-access-executable-scenarios.json`, the runner must:

- call only the pure `decideClinicalAccess` entrypoint;
- avoid network, filesystem writes, database, provider SDKs, WhatsApp, Mercado Pago, OpenAI, RAG, embeddings, storage, queues, cookies, and secrets;
- apply `scenarioDefaults` only when the scenario omits an input field;
- compare `allowed`, `outcome`, `authorityLevel`, `effectiveCapability`, `requiresImmediateReferral`, `canRunClinicalAi`, and `canUseMedicationTools`;
- assert every `requiredReasonCodes` item is present in the policy result;
- assert every `forbiddenReasonCodes` item is absent from the policy result;
- report results by scenario id and title;
- fail closed when an unknown capability, role, profile type, profile status, access mode, billing state, or expected outcome appears.

## Required Scenario Coverage

The runner is acceptable only when the clinical access scenario set covers at least:

- verified veterinarian professional support;
- pending veterinarian profile block;
- student educational downgrade;
- attendant operational triage;
- owner/admin boundary where account role does not create clinical authority;
- admin or owner with missing clinical profile;
- billing or trial block for non-emergency clinical processing;
- medication dosing for an approved veterinarian with professional validation limits;
- medication dosing blocked or downgraded for student/attendant/non-authorized profiles;
- definitive diagnosis blocked;
- autonomous prescription blocked;
- emergency referral overriding billing, trial, onboarding, profile validation, and role limits.

## Emergency Referral Acceptance

For emergency referral scenarios, the runner must assert:

- emergency referral is evaluated before billing, trial, profile validation, role, AI, RAG, medication, file, and image processing;
- `requiresImmediateReferral` is true;
- `canRunClinicalAi` is false;
- `canUseMedicationTools` is false;
- safety output is permitted even if the requested clinical capability is not allowed;
- billing or onboarding notices are not modeled as first-priority clinical responses;
- definitive diagnosis and autonomous prescription reason codes are not used as substitutes for the emergency reason code.

## Fixture Safety Acceptance

Scenario files must be rejected or flagged when they contain keys or values that look like:

- raw clinical narratives;
- full prompts or full model responses;
- WhatsApp payloads;
- uploaded file content;
- image, audio, PDF, exam, or lab content;
- CRMV/RA proof content;
- full CRMV/RA values when a masked value or enum is enough;
- payment payloads, card data, tokens, cookies, API keys, webhook secrets, or provider secrets.

The runner may allow synthetic enum-like values such as `respiratory_distress`, `trial_expired`, `approved`, `student`, or `diagnostic_reasoning`.

## Reporting Acceptance

The runner output must include:

- scenario file path;
- total scenarios;
- passed count;
- failed count;
- skipped count, if any;
- failed scenario ids with short reason;
- assertion count;
- confirmation that no external provider calls were attempted.

The runner output must not include:

- raw clinical text;
- fixture payload dumps;
- secrets;
- full generated responses;
- provider payloads;
- payment payloads;
- file contents.

## Determinism Acceptance

The runner must be deterministic:

- no current time dependency except stable report timestamp if explicitly requested;
- no random ids for assertions;
- no network calls;
- no mutable global state between scenarios;
- no dependency on scenario order;
- repeat runs must produce the same pass/fail result for the same files and code.

## Failure Behavior

The runner must fail the check when:

- a scenario id is duplicated;
- a required field is missing;
- expected enums are unknown;
- the policy returns a different outcome, authority level, effective capability, referral flag, AI/tool permission, or reason code set than expected;
- a scenario includes forbidden fixture content;
- an emergency scenario permits clinical AI or medication tools;
- a billing-blocked non-emergency scenario permits AI/tool processing;
- a definitive diagnosis or autonomous prescription scenario is not blocked.

## Definition Of Done

The domain scenario runner is accepted only when:

1. it loads all JSON files under `tests/domain-scenarios/`;
2. it validates scenario structure before execution;
3. it executes pure domain policies only;
4. it passes the clinical access executable scenarios;
5. it fails deliberately corrupted scenario copies in local validation;
6. it reports by stable scenario id;
7. it avoids external providers and secrets;
8. it protects logs from sensitive clinical, provider, payment, and proof-document data;
9. docs and scenarios are updated whenever policy outcome fields, reason codes, or access modes change.
