# Local Auth Adapter Security Review

## Scope

This review covers the planned local/mock auth adapter for Phase 1.2. The adapter exists only to let the team render protected screens and exercise access states before Clerk, Supabase Auth, Auth.js, or another real provider is connected.

The adapter must not authenticate real users, authorize clinical actions, unlock paid features, validate professional documents, access production data, or call external services.

## Intended Use

- Render dashboard, admin, onboarding, billing, and other protected layouts with deterministic mock states.
- Simulate a small set of personas: veterinarian, student, attendant, organization admin, and platform admin.
- Exercise UI states for pending validation, approved validation, trial active, trial expired, and subscription required.
- Feed unit tests for pure access policy logic without real sessions or provider SDKs.

## Non-Goals

- No real login.
- No trusted session.
- No real cookies, JWTs, refresh tokens, OAuth callbacks, magic links, or password handling.
- No production tenant access.
- No WhatsApp, Mercado Pago, file, RAG, LLM, vector DB, or storage access.
- No clinical interaction unlock.

## Security Position

The local adapter is a development scaffold, not a security boundary. Any value produced by it must be treated as untrusted outside local development and test fixtures.

Production behavior must fail closed when a real auth provider is missing, misconfigured, unavailable, or returns an invalid session. A missing provider must never silently fall back to local/mock auth.

## Required Controls

- Gate local/mock auth behind an explicit development or test environment flag.
- Block local/mock auth in production builds and hosted environments.
- Keep mock users and mock organizations clearly synthetic.
- Never load real clinical records, files, conversations, invoices, payment data, or patient documents through the local adapter.
- Keep authorization rules in shared policy functions so the adapter cannot bypass them.
- Log only technical state transitions, not clinical content or uploaded document details.
- Make every screen that uses mock data visibly label the state as scaffold, mock, or development only.

## Access Model Expectations

The adapter may represent these fields:

- user id;
- organization id;
- organization role;
- clinical profile type;
- profile validation status;
- trial status;
- subscription gate status.

The adapter must not represent provider secrets, real document identifiers, real phone numbers, real patient details, real message bodies, or real payment references.

## Tenant Isolation Expectations

Even in mock mode, every test persona must carry a single active organization id. UI and policy checks should use that organization id consistently to avoid teaching the codebase unsafe cross-tenant habits.

Mock platform admin states must remain separate from organization admin states. Platform admin simulation must require explicit fixture selection and must not be the default.

## Clinical Safety Expectations

Mock auth must not unlock clinical reasoning flows. Any future clinical screen must still pass through role, profile validation, trial, compliance, and clinical safety policy checks.

Students and attendants must remain visibly limited in mock states. The local adapter must not normalize everyone into a generic authorized user.

## Key Risks

| Risk | Impact | Required Mitigation |
| --- | --- | --- |
| Mock auth reaches production | Untrusted users may access protected screens | Build-time and runtime production block |
| Mock role bypasses policy | Clinical or admin actions may be exposed | Centralized access policy tests |
| Mock data looks real | Users may confuse scaffold with active system | Visible UI labels and synthetic data |
| Cross-tenant habit leaks into code | Future tenant isolation bugs | Require organization id in fixtures |
| Logs capture sensitive input | LGPD and clinical privacy risk | No raw clinical text, files, phone numbers, or document content in logs |

## Review Outcome

The local adapter is acceptable only as a temporary development and test helper if it remains isolated, visibly mocked, and blocked from production. It must be replaced by a real provider adapter before any real onboarding, WhatsApp, billing, file upload, AI, or clinical workflow is enabled.
