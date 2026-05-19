# Local Auth Adapter Acceptance Criteria

## Purpose

Define acceptance criteria for a local/mock auth adapter used before real provider integration. The adapter supports UI and policy development only. It is not a production auth system.

## Functional Acceptance

- The app can render protected layouts with deterministic mock user, organization, role, profile, trial, and subscription states.
- Mock states include at least veterinarian, student, attendant, organization admin, and platform admin fixtures.
- Mock states include pending, approved, rejected, and expired validation/trial gates where relevant.
- Dashboard and admin screens clearly identify local/mock auth readiness without suggesting real access.
- The adapter performs no network calls and does not depend on external auth providers.

## Security Acceptance

- Local/mock auth is disabled in production.
- Production must fail closed if no real provider session exists.
- Local/mock auth cannot be selected by user input in a hosted production environment.
- Mock identities use synthetic ids and synthetic organizations only.
- Mock auth does not unlock WhatsApp, Mercado Pago, file upload, RAG, LLM, storage, billing, or clinical interactions.
- Authorization decisions continue to pass through shared policy functions.
- Organization id is required for organization-scoped states and checks.
- Platform admin fixture is explicit and not the default.

## LGPD and Logging Acceptance

- No clinical text, uploaded file content, phone number, CRMV document, RA document, payment reference, or patient data is present in mock fixtures.
- Logs record only technical state names and fixture ids.
- Logs do not include raw clinical content or sensitive document content.
- Mock data is clearly synthetic in UI and tests.

## Clinical Safety Acceptance

- Veterinarian, student, and attendant mock profiles preserve different access limits.
- Student states show educational limitation expectations.
- Attendant states show triage and escalation limitation expectations.
- No mock state permits autonomous prescribing or definitive diagnosis.
- Any future clinical action remains blocked until compliance, profile validation, trial, and clinical safety gates pass.

## UI Acceptance

- The dashboard displays an auth readiness panel with local/mock status.
- The admin area displays the same local/mock status before member management placeholders.
- The UI states that no real auth, API, database, provider, billing, WhatsApp, or AI call is happening.
- Text is ASCII, concise, and restrained.
- The panel remains static in this phase.

## Test Acceptance

- Unit tests should cover policy outcomes for each mock persona before product features rely on the adapter.
- Integration tests should prove production mode does not fall back to local/mock auth.
- E2E tests should confirm blocked screens remain visibly scaffolded before real provider integration.
- Security tests should fail if mock auth is reachable in production configuration.

## Exit Criteria

This work is complete when the static UI panel exists, dashboard and admin reference it, this acceptance spec exists, and the security review documents limitations and required controls.
