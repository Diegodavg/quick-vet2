# Test Execution Handoff

Date: 2026-05-19

## Purpose

This handoff tells future tester agents how to move QuickVet Pro from static foundation checks to executable tests without connecting real providers or using sensitive data.

The immediate focus is auth, organizations, profile validation, and production guard behavior for the local auth adapter.

## Current Test Baseline

The project currently has three layers of verification:

1. Documentation and acceptance specs.
2. Static no-dependency scripts.
3. Roadmaps for future executable tests.

Known static checks:

| Script | Purpose |
| --- | --- |
| `scripts/check-foundation.mjs` | Confirms foundation files and governance structure exist. |
| `scripts/check-source-contracts.mjs --strict` | Confirms auth, organizations, users, fixtures, test scenarios, and provider boundaries exist. |
| `scripts/check-prisma-schema.mjs` | Confirms Prisma planning schema respects expected structural rules. |
| `scripts/check-ui-contracts.mjs` | Confirms static frontend shell avoids real provider calls and contains required UX signals. |

Known roadmaps:

| File | Future Test Area |
| --- | --- |
| `tests/unit/auth-adapter-executable-roadmap.md` | Local auth adapter, auth policy, fixture integrity, fail-closed behavior. |
| `tests/unit/auth-organization-policy.test-plan.md` | Auth and organization policy behavior. |
| `tests/unit/profile-validation.test-plan.md` | Veterinarian, student, and attendant profile validation. |
| `tests/integration/auth-organization-boundaries.test-plan.md` | Multi-tenant boundaries and membership isolation. |
| `tests/integration/prisma-validation-roadmap.md` | Future Prisma schema validation and migration readiness. |
| `tests/e2e/phase-1-1-auth-org-flow.test-plan.md` | Future auth, organization, onboarding, and dashboard flow. |

## Preflight Before Executable Tests

Before adding or running executable tests, confirm:

1. Node.js LTS 20 or newer is available.
2. `npm` is available.
3. Dependencies have been installed from `package.json`.
4. No real provider secrets are present in tracked files.
5. Test commands do not require network access.
6. Test fixtures are synthetic and visibly fake.
7. No test imports Clerk, Supabase Auth, Auth.js, Prisma client, WhatsApp, Mercado Pago, OpenAI, storage, or production database clients unless that thread explicitly owns that integration.

Recommended preflight commands:

```powershell
node --version
npm --version
npm install
npm run check
npm run typecheck
npm run lint
npm run build
```

If any command is unavailable, stop and record the blocker. Do not report simulated success.

## First Executable Test Queue

Build the first executable tests in this order:

| Priority | Test Area | Required Coverage |
| --- | --- | --- |
| 1 | Adapter selection guard | `local_dev` allowed only in development/test; production fails closed; no fallback from real provider to mock. |
| 2 | Fixture integrity | Unique session ids, user ids, organization ids, membership ids; no real-looking sensitive evidence. |
| 3 | Auth policy | Missing, anonymous, expired, revoked, malformed, no-organization, inactive membership, and access-denied states. |
| 4 | Organization policy | Owner/admin/member/viewer permissions; suspended or removed memberships; target organization mismatch. |
| 5 | Profile validation | Veterinarian, student, attendant, pending, rejected, expired, and not-submitted states. |
| 6 | Role/profile separation | Operational owner/admin cannot bypass clinical profile limits. |
| 7 | Sensitive output | Errors, audit candidates, and logs exclude tokens, cookies, email, phone, CRMV/RA evidence, clinical text, files, audio, image, PDF, and payment data. |
| 8 | Tenant isolation | Membership in organization A never authorizes organization B. |

## Suggested Test File Shape

Future tester agents may create files such as:

```text
tests/unit/auth-provider-selection.test.ts
tests/unit/local-auth-adapter.test.ts
tests/unit/auth-policy.test.ts
tests/unit/organization-policy.test.ts
tests/unit/profile-validation.test.ts
tests/unit/dev-fixtures-integrity.test.ts
```

Use pure functions and deterministic fixtures first. Avoid framework-heavy tests until the domain contracts are stable.

## Production Guard Test Requirements

At minimum, executable tests must prove:

1. `NODE_ENV=production` rejects `local_dev`.
2. A hosted environment flag rejects `local_dev` even if `NODE_ENV` is misconfigured.
3. Missing provider configuration in production returns an unrecoverable configuration failure.
4. A request header, query value, cookie, body field, or client option cannot select `local_dev`.
5. A failed real-provider lookup does not call the local adapter.
6. Test/development mode requires explicit opt-in for local fixtures.
7. Error messages are generic while structured reason codes remain available for routing.
8. Logs contain event ids and reason codes, not sensitive payloads.

## Environment Blockers

If `node` returns access denied:

1. Do not run checks.
2. Record the exact command and error in the phase report.
3. Continue only documentation or source review work.

If `npm` is missing:

1. Do not create a new package manager setup unless the thread owns tooling.
2. Record that executable tests are blocked.
3. Use existing static plans and checks as the handoff.

If dependencies fail to install:

1. Capture the package manager error summary.
2. Do not bypass by installing real provider SDKs separately.
3. Open a tooling remediation thread.

## No-Provider Rule

Tests in Fase 1.4 must not call or require:

- Clerk;
- Supabase Auth;
- Auth.js;
- WhatsApp Business Platform;
- Evolution API or Baileys;
- Mercado Pago;
- OpenAI or other LLM providers;
- real S3/Supabase Storage;
- production PostgreSQL;
- real clinical documents, images, audio, PDFs, tutors, animals, CRMV, RA, billing data, or phone numbers.

## Done Criteria For Tester Thread

A tester thread is complete when it reports:

1. Files created or changed.
2. Commands run.
3. Exact pass/fail results.
4. Runtime blockers, if any.
5. Any risks that remain before Clerk integration.
6. Confirmation that no real provider, credential, patient data, clinical text, file, or payment data was used.
