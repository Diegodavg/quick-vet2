# Traceability Tests

This directory stores governance-level traceability artifacts.

The current matrix links critical QuickVet Pro work to specs, acceptance files,
scenario contracts, test plans, owner modules, risk categories, readiness
states and risk controls.

## Current Check

Run with Node:

```text
node scripts/check-traceability.mjs
```

In the current local environment, use the bundled Codex Node runtime if the
system `node` command is unavailable.

## Boundaries

This is not a replacement for unit, integration, e2e, security or clinical
safety tests. It verifies governance coverage and file references only.

Do not store real tutor, animal, patient, phone, payment, exam, PDF, audio,
image, token or clinical record data in this directory.
