# Salt Readiness Acceptance

Date: 2026-05-20
Status: provider-free acceptance criteria.

## Scope

This acceptance spec covers tenant-scoped hash salt readiness for audit cursor,
WhatsApp, files, RAG clinical, billing and support-ticket references.

## Acceptance Criteria

- Readiness evaluation is provider-free and performs no DB, network, storage,
  queue, provider, LLM, embedding, vector DB or secret-manager call.
- Salt material is accepted as input only for evaluation and is never returned
  in the decision object.
- Provider-free placeholder salts are allowed in development, test or staging
  only when the decision marks them as not production-ready.
- Production denies provider-free, placeholder, contract, test, dummy, fake,
  example or replace/change salt markers.
- Production denies missing salt purpose, salt version or salt material.
- Production denies salt material shorter than the minimum length.
- Production denies unknown, provider-free or missing secret management
  ownership.
- Production denies missing, none or unknown rotation policy.
- Production denies salt material when rotation is due or overdue.
- Production allows only non-placeholder salt material with trusted manager,
  approved rotation policy and no due rotation.
- Runtime integrations remain blocked until a future task wires a reviewed salt
  provider boundary.

## Required Tests

- Provider-free boundary flags stay false for DB, provider, network and secret
  reads.
- Non-production placeholder salt returns `allowed=true` and
  `productionReady=false`.
- Production placeholder salt returns `allowed=false`.
- Missing and short salt material fail closed.
- Unknown manager and missing rotation fail closed.
- Due rotation fails closed.
- Production-ready synthetic salt passes without exposing salt material.

## Non-Goals

- No real secret value.
- No final secret manager selection.
- No provider SDK.
- No endpoint, repository, database, `.env`, storage or deployment config.
