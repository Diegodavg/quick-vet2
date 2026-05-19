# Local Auth Production Guard Acceptance

Status: proposed for F1.4-B.
Owner: Backend Hardening Builder.
Scope: framework-agnostic guard helpers for blocking `local_dev` auth outside local development and deterministic tests.

## Purpose

The local auth adapter exists only to support development, static UI scaffolds, and deterministic tests before a real provider is integrated. It must never become a silent fallback for production, preview, staging, hosted demos, billing, WhatsApp, files, RAG, AI, or clinical workflows.

## Functional Acceptance

- `src/modules/auth/local-auth-guard.ts` exposes pure helper functions with no framework dependency.
- The helpers accept runtime state through explicit input, not by reading `process.env` or provider SDK state inside business logic.
- `local_dev` is allowed only when:
  - `runtimeEnvironment` maps to development or test; and
  - `allowLocalAuth` is exactly `true`.
- Missing runtime environment fails closed.
- Unknown runtime environment fails closed.
- Production-like runtimes fail closed, including production, prod, staging, stage, preview, and common hosted platform labels.
- The local adapter constructor uses the guard before loading fixtures or resolving default sessions.
- Adapter creation failure is explicit through `LocalAuthProductionGuardError`.
- Guard failures expose stable codes and safe required actions.

## Required Failure Codes

- `local_auth_environment_required`
- `local_auth_explicit_enable_required`
- `local_auth_blocked_in_production_like_environment`
- `local_auth_environment_unknown`

## Security Acceptance

- No real provider integration is introduced.
- No Clerk, Supabase Auth, Auth.js, WhatsApp, Mercado Pago, OpenAI, storage, database, or network call is added.
- No production secret, token, cookie, API key, clinical content, file content, phone number, CRMV/RA proof, payment data, or patient data appears in guard output.
- A request-supplied fixture id cannot bypass the guard.
- A missing real provider in production must not fall back to `local_dev`.
- Hosted preview and staging environments are treated as production-like unless a future ADR defines a separate safe sandbox provider.

## Expected Wiring

Framework bootstrap code may read environment values and pass them as explicit input, for example:

```ts
createLocalAuthAdapter({
  runtimeGuard: {
    runtimeEnvironment: runtimeFromBootstrap,
    allowLocalAuth: allowLocalAuthFromBootstrap,
    source: "local_development_bootstrap",
  },
});
```

Business and domain functions must not import `process.env` to decide whether local auth is safe. That decision must stay at the adapter selection boundary.

## Test Acceptance

- Unit tests cover allowed development runtime with explicit enablement.
- Unit tests cover allowed test runtime with explicit enablement.
- Unit tests cover missing runtime failure.
- Unit tests cover development runtime without explicit enablement failure.
- Unit tests cover production, prod, staging, stage, preview, and hosted labels.
- Unit tests cover unknown runtime failure.
- Unit tests cover `LocalAuthAdapter` construction failing before fixtures can be used in blocked runtimes.
- Unit tests cover request fixture ids not affecting guard decisions.
- Snapshot or contract tests assert stable failure codes, not sensitive free-form payloads.

## Out of Scope

- Real auth provider integration.
- Middleware for a specific framework.
- Reading environment variables inside auth domain functions.
- Database-backed sessions.
- Production login, logout, MFA, invitations, billing access, WhatsApp access, file upload, RAG, or AI access.

## Done Criteria

- Guard helpers exist and are exported from the auth module.
- `LocalAuthAdapterOptions` includes explicit `runtimeGuard` input.
- `LocalAuthAdapter` construction fails closed when the guard denies local auth.
- Acceptance criteria are documented in this file.
- Existing no-provider-integration checks still pass.
