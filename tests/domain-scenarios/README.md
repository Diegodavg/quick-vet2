# Domain Scenarios

This directory stores scenario JSON files for plain Node contract validation.

The F1.6-B runner validates scenario shape and coverage. It does not import
TypeScript source, execute production policy, call providers, connect to a
database, or claim that domain behavior is implemented.

## Scripts

- `node scripts/run-domain-scenarios.mjs`
- `node scripts/check-domain-scenarios.mjs`

## Covered suites

- `tests/static/clinical-access-scenarios.json`
- `tests/domain-scenarios/auth-org-profile-scenarios.json`
- `tests/domain-scenarios/clinical-access-executable-scenarios.json`
- `tests/domain-scenarios/auth-guard-executable-scenarios.json`
- `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`

## Contract expectations

- Required scenario IDs must be present.
- Scenario IDs must be unique.
- Each scenario must include a title, actor, risk tags, and expected decision
  data.
- Clinical access scenarios must include `expected.reasonCodes` and
  `expected.noExternalProviders=true`.
- Auth/org/profile scenarios may use `expectedDecision.reasonCodes` when
  available, or `expectedDecision.reason` that can be normalized into a reason
  code.
- Auth/org/profile scenarios must keep the suite-level no-external-provider
  note explicit because these scenarios are design contracts, not provider
  tests.

## Boundaries

These scripts are intentionally weaker than real unit or integration tests.
They exist to keep JSON scenario contracts consistent until the project has a
working package install, TypeScript runner, and test framework.
