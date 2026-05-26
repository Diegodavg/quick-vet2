# A-Z launch execution plan

Status date: 2026-05-25

## Goal

Leave QuickVet Pro as close as possible to a sellable veterinary AI SaaS while
Meta phone verification is blocked. Work continues automatically on everything
that does not require:

- new cost;
- new credential entry;
- external account verification;
- legal or clinical approval;
- real customer/patient data;
- irreversible commercial decision.

## Current truth

The product can be presented as a closed beta with manual commercial follow-up.
It is not yet ready for public self-service subscription sales.

What is already live:

- public beta landing: `https://quick-vet-2.netlify.app/`;
- static Netlify app routes for dashboard, billing, sales, onboarding, admin,
  WhatsApp and simulator;
- local Netlify publish-directory release check for routes, legal pages,
  assets and secret-marker hygiene;
- public WhatsApp official webhook/status functions;
- commercial readiness endpoint;
- provider-free safety, billing, trial, RAG-source and audit contracts;
- unit test suite covering clinical guardrails and provider-free policies.

What blocks a real paid public launch:

- Meta verification for the new official phone number is pending;
- real auth/session provider is not connected;
- PostgreSQL/Prisma persistence is not active in production;
- Mercado Pago recurring checkout/webhooks are not connected;
- OpenAI runtime and RAG ingestion are not live;
- scientific sources are not indexed yet;
- legal/clinical approval is not formally recorded;
- previously exposed setup secrets must be rotated before production.

## Launch tracks

| Track | Agent owner | Objective | User-independent work | User/cost blocker |
| --- | --- | --- | --- | --- |
| L0 Launch audit | Explorer/Gauss | Map all gaps from current state to sellable product. | Read-only gap matrix. | None. |
| L1 Scientific RAG | RAG Worker/Mencius | Define approved scientific sources and ingestion rules. | Whitelist, specs, acceptance, static checks. | Real indexing/API usage if paid or credentialed. |
| L2 Sales runtime | Runtime Worker/Raman | Define minimum sellable beta runtime without providers. | Specs/checks for trial, billing-only, manual beta states. | Real DB, auth and Mercado Pago credentials/cost. |
| L3 Launch ops | Launch Worker/Harvey | Build go-to-market, blocker and safety checklists. | Runbooks, launch blocker list, pilot onboarding. | Legal/clinical approval and production release. |
| L4 Coordinator | Main Codex thread | Integrate, validate, deploy, commit and continue automation. | Docs, checks, build, commits, Netlify deploys. | Stops only at hard blockers. |

## Sellable states

### State A - Internal demo

Allowed now:

- show public landing;
- test local app screens;
- use simulated AI and provider-free contracts;
- demonstrate WhatsApp webhook/status;
- show safety and RAG policy.

Not allowed:

- promise real paid automation;
- route real clinical cases through live AI;
- charge recurring subscription as if automated access exists.

### State B - Closed beta manual sale

Allowed after minimal readiness:

- sell a limited pilot manually;
- onboard selected clinics manually;
- collect commercial agreement outside the automated product;
- use strict disclaimers and manual supervision.

Must be true:

- WhatsApp number verified or alternative approved channel available;
- user access is controlled;
- emergency referral and no-prescription guardrails are active;
- support contact and incident path exist;
- legal/clinical disclaimer accepted;
- secrets rotated before real traffic.

### State C - Public subscription sale

Required before this state:

- production auth;
- organization/member persistence;
- Mercado Pago recurring checkout and signed webhook;
- trial metering by organization;
- blocking after expired trial or failed payment;
- audit append store;
- OpenAI/RAG runtime with source citation policy;
- monitoring, rollback and incident process;
- legal and clinical approval.

## Execution order

1. Finish Meta phone verification when the cooldown allows.
2. Complete A-Z launch gap audit and launch blocker checklist.
3. Finalize scientific RAG whitelist and ingestion plan.
4. Create no-cost launch readiness checks.
5. Build provider-free sales runtime contract.
6. Prepare real auth/persistence adapter plan.
7. Prepare Mercado Pago checkout/webhook implementation plan.
8. Prepare OpenAI provider port and RAG fake-to-real handoff.
9. Validate full suite: typecheck, unit tests, lint, build and static checks.
10. Commit each green launch-readiness milestone.
11. Ask user only at cost/credential/approval gates.
12. Run Netlify external deploy only after explicit release decision.

## Hard stop gates

The automation must stop and ask before:

- entering or rotating real credentials in an external provider UI;
- starting paid API calls or paid hosted resources;
- purchasing domain, number, plan or subscription;
- activating Mercado Pago production billing;
- using real clinical files, tutor data, patient data or customer data;
- declaring legal/clinical approval;
- routing live WhatsApp traffic to LLM/RAG responses.

## Done criteria for sale readiness

Closed beta readiness requires:

- public site explains beta, limits and clinical disclaimers;
- WhatsApp official number can send and receive;
- onboarding path captures clinic profile and authorized users;
- trial and billing state are visible and enforceable;
- non-paying or expired users cannot make new clinical interactions;
- emergency static referral remains available;
- logs do not expose clinical raw content;
- support, incident and rollback runbooks exist;
- RAG scientific source policy is documented and tested;
- final report lists blockers, risks, commands and next steps.

Public subscription readiness requires all closed beta items plus:

- auth, DB, storage, billing and audit production runtimes;
- signed Mercado Pago webhooks with idempotency;
- source-backed AI responses with citation/provenance;
- monitoring and operational ownership;
- formal legal/clinical approval.
