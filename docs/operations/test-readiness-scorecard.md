# Test Readiness Scorecard

## Purpose

This scorecard tracks how close Quick Vet 2 is to real executable tests. It
separates current no-dependency checks from future TypeScript, integration, e2e,
security and clinical safety tests.

## Snapshot

Date: 2026-05-19

Overall readiness: Foundation strong, real test execution not ready yet.

Current blockers:

- Node is not consistently available in the default environment.
- npm, pnpm, yarn and tsc are not available in the default environment.
- No test runner has been installed.
- No Prisma client or migrations have been generated.
- No browser rendering, auth provider, database, WhatsApp, Mercado Pago or IA
  provider is connected.

## Scorecard

| Area | Current evidence | Readiness | Next step |
| --- | --- | --- | --- |
| Foundation checks | `scripts/check-foundation.mjs` and manifest coverage | High for structure | Keep in static suite |
| Source contract checks | `scripts/check-source-contracts.mjs --strict` | Medium-high for markers | Convert pure policies into unit tests |
| Prisma schema readiness | `scripts/check-prisma-schema.mjs` | Medium for planning | Validate with Prisma CLI before migration |
| UI static readiness | `scripts/check-ui-contracts.mjs` | Medium for static shell | Run Next build and browser QA |
| Auth guard static readiness | `scripts/check-auth-guard.mjs` | Medium-high for guard markers | Add unit tests for fail-closed behavior |
| Clinical access static readiness | `scripts/check-clinical-access.mjs` | Medium-high for policy markers | Add unit tests for every scenario |
| Domain scenario runner | Listed in manifest, runner files pending in checkout | Low-medium | Add `check-domain-scenarios` and `run-domain-scenarios` |
| Unit tests | Plans exist, no runner installed | Low | Add Vitest or equivalent after dependency approval |
| Integration tests | Plans exist, no database/provider harness | Low | Add isolated repository and webhook tests |
| E2E tests | Plans exist, app is static | Low | Add Playwright after app build works |
| Clinical safety tests | Cases and acceptance docs exist | Medium for coverage design | Promote emergency and medication cases to executable tests |
| Security/LGPD tests | Checklists and acceptance docs exist | Medium for design | Add log redaction, tenant isolation and auth tests |

## Readiness gates

### Gate 1 - Static confidence

Status: mostly ready, except domain scenario runner pending.

Required before closing F1.6:

- manifest includes every static check;
- domain scenario runner is present or explicitly marked pending;
- no static check claims to replace real tests;
- limitations are documented.

### Gate 2 - Unit test readiness

Status: not ready.

Required next:

- choose and install a test runner;
- configure TypeScript test execution;
- test pure functions first: auth guard, local auth adapter, organization
  policy, profile validation, clinical access policy and trial rules.

### Gate 3 - Integration readiness

Status: not ready.

Required next:

- decide local database strategy;
- validate Prisma schema with the real CLI;
- create repository tests for tenant isolation, audit logs, file metadata,
  trial consumption and billing events;
- keep providers behind adapters.

### Gate 4 - E2E readiness

Status: not ready.

Required next:

- make the app build locally;
- render main routes in a browser;
- verify dashboard, onboarding, billing, WhatsApp setup and admin screens;
- add blocked-trial and emergency-referral flows after real routing exists.

### Gate 5 - Clinical safety readiness

Status: design ready, executable tests pending.

Required next:

- convert emergency triggers into deterministic tests;
- assert no definitive diagnosis;
- assert no autonomous prescription;
- assert different limits for veterinarian, student and attendant;
- assert expired trial still allows emergency referral messaging and billing
  access, but not routine clinical processing.

## Recommendation

Use F1.6 as the final no-dependency bridge. The next implementation phase should
unlock real tests instead of adding more marker-only coverage. The first real
test target should be pure domain logic because it has the highest safety value
and the lowest infrastructure cost.
