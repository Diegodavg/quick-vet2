# E2E Test Plan - Phase 2 Onboarding and Trial Flow

Status: planned, no-dependency contract only.
Owner: Phase 2 Tester.
Scope: landing, onboarding, profile validation, consent, trial activation, trial exhaustion, and billing block state before real auth, WhatsApp, Mercado Pago, storage, or AI providers are connected.

## Goal

Prove that the Phase 2 user journey can be specified end to end without using real providers. The future browser tests must show that a visitor can move from landing to onboarding, create or join an organization, declare a profile, accept required legal/clinical notices, activate a trial, and reach a safe limited dashboard.

The flow must also prove that trial exhaustion blocks new clinical interactions while keeping billing and history reachable.

## Provider Boundary

The Phase 2 E2E plan must not call:

- WhatsApp Business Platform API;
- Evolution API or Baileys;
- Mercado Pago;
- OpenAI, embeddings, RAG, or agent providers;
- Prisma, PostgreSQL, Redis, S3, Supabase Storage, Clerk, Supabase Auth, or Auth.js;
- external CRMV, school, document, or identity validation services.

All accounts, organizations, documents, files, messages, and clinical examples must be synthetic.

## Landing Flow

| ID | Scenario | Steps | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| P2-LAND-001 | Visitor sees free-trial CTA | open public landing | CTA points to onboarding | no clinical interaction starts |
| P2-LAND-002 | WhatsApp channel explained | read WhatsApp section | text, audio, image, PDF, exam, and report intake are described as planned | no provider token or webhook visible |
| P2-LAND-003 | Evidence and clinical limits visible | read safety section | support-only and no replacement for in-person care are visible | no definitive diagnosis or autonomous prescription claim |
| P2-LAND-004 | Trial terms visible | read pricing/plans section | 7 days or 30 counted messages, whichever comes first | no payment required before trial |
| P2-LAND-005 | Legal and FAQ navigation planned | inspect footer/support section | terms, privacy, FAQ, and clinical responsibility are required content | no personal data collected |
| P2-LAND-006 | FAQ avoids medical advice | read FAQ examples | answers stay product-level | emergencies point to in-person care |
| P2-LAND-007 | CTA routes to onboarding | click free-trial CTA | onboarding opens | no Mercado Pago session starts |
| P2-LAND-008 | No tenant or clinical data leaks | load public page | no private org, patient, tutor, exam, phone, file, or chat content | examples remain synthetic |

## Onboarding Flow

| ID | Scenario | Steps | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| P2-ONB-001 | New user without organization | open protected app after mock sign-in | onboarding is required | clinical routes disabled |
| P2-ONB-002 | Create organization | submit synthetic clinic/hospital/pet shop/professional org | organization owner role is recorded | owner role does not imply veterinarian |
| P2-ONB-003 | Veterinarian profile | submit `CRMV-SP-000000` and state `SP` | validation becomes pending | professional clinical actions blocked until approved |
| P2-ONB-004 | Student profile | submit `RA-TEST-000000` or proof id | educational mode only | medication dosing denied |
| P2-ONB-005 | Attendant profile | submit organization link | operational triage only after link verification | advanced clinical recommendations denied |
| P2-ONB-006 | Missing consent | attempt trial activation without all required notices | trial activation blocked | no clinical interaction starts |
| P2-ONB-007 | Complete minimum onboarding | complete account, org, profile submission, terms, privacy, disclaimer | trial starts with 7 days and 30 messages | profile restrictions still apply |
| P2-ONB-008 | Missing organization | attempt trial/dashboard without org | stay in onboarding | no other tenant data shown |
| P2-ONB-009 | Validation file placeholder | attach synthetic file id | only file id/status is stored | raw file content not logged |
| P2-ONB-010 | Resume onboarding | reopen partially complete onboarding | completed steps persist and missing gates remain required | client cannot self-approve validation or trial |

## Trial Flow

| ID | Scenario | Steps | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| P2-TRIAL-001 | Trial not started | try clinical interaction before activation | blocked with onboarding/billing explanation | no provider job starts |
| P2-TRIAL-002 | Trial active | send eligible user text within limits | trial gate allows and counts 1 | clinical safety still applies |
| P2-TRIAL-003 | Expired by days | set start date at least 7 days old | clinical interaction blocked | history and billing remain reachable |
| P2-TRIAL-004 | Expired by messages | set count to 30 before day 7 | clinical interaction blocked | billing remains reachable |
| P2-TRIAL-005 | Both limits exhausted | set old start and 30 messages | deterministic expired state | no inconsistent UI state |
| P2-TRIAL-006 | User text counts | classify inbound text request | count 1 | assistant reply remains free |
| P2-TRIAL-007 | User audio counts | classify inbound audio request | count 1 | raw audio not logged |
| P2-TRIAL-008 | User image counts | classify inbound image request | count 1 | raw image not logged |
| P2-TRIAL-009 | User PDF counts | classify inbound PDF/exam/report | count 1 | only file id referenced |
| P2-TRIAL-010 | Assistant replies do not count | classify outbound assistant response | count 0 | safety follow-up does not penalize user |
| P2-TRIAL-011 | System notices do not count | classify onboarding/trial/block/error notice | count 0 | operational errors are free |
| P2-TRIAL-012 | Expired trial block state | open app after expired trial | new clinical interaction blocked; history and billing visible | WhatsApp/app warning is planned without real provider call |

## Cross-Cutting Assertions

Every E2E flow must verify:

- no real personal, clinical, payment, professional, institutional, document, or provider credential data is used;
- no screen starts WhatsApp, Mercado Pago, AI, RAG, storage, or auth provider calls in this phase;
- tenant ids are synthetic and never leak another organization;
- profile type and validation status are server-authoritative in future implementation;
- trial state gates clinical interactions independently from UI visibility;
- blocked clinical actions do not call AI coordinator, agents, RAG, medication tools, file processors, or WhatsApp dispatch;
- billing remains reachable after trial exhaustion;
- history remains preserved after trial exhaustion according to access policy.

## Future Execution Harness

When browser tests exist, each scenario should:

1. seed synthetic user, organization, profile, consent, trial, and message-count state;
2. navigate through UI routes instead of mutating client state directly;
3. assert visible route, status cards, disabled actions, and safe notices;
4. assert no external provider calls through mocked provider boundaries;
5. collect minimized audit evidence when the backend exists;
6. clean up synthetic data namespace `phase2_e2e`.

## Exit Criteria

- All `P2-LAND-*`, `P2-ONB-*`, and `P2-TRIAL-*` scenarios from `tests/static/phase-2-onboarding-scenarios.json` have a matching future E2E case.
- Trial starts only after required onboarding gates.
- Trial ends by the first reached limit: 7 days or 30 counted user-originated interactions/files.
- Expired trial blocks new clinical interactions but preserves history and billing access.
- Student and attendant limitations are visible before any clinical capability is enabled.
- No real external API, provider, or sensitive fixture is required.
