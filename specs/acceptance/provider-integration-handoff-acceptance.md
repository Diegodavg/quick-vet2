# Acceptance - Provider Integration Handoff

PROVIDER_INTEGRATION_HANDOFF_ACCEPTANCE_V1

## Acceptance Criteria

- Provider handoff documentation lists WhatsApp Business Platform, Mercado
  Pago, OpenAI, PostgreSQL/Prisma, Storage, Auth, Deploy and Clinical/Legal
  approval.
- Every provider has a no-cost local work lane.
- Every provider has explicit stop points for cost, production, credentials or
  approval.
- The assistant must ask before paid setup.
- The assistant must ask before production traffic.
- The assistant must ask before credential entry.
- The assistant must not store plaintext secrets.
- The assistant must not claim go-live readiness from local checks alone.
- Live clinical AI must remain blocked until clinical/legal approval.
- Production payment, WhatsApp, database, storage and AI traffic must remain
  blocked until credentials and production approval are explicitly provided.
- Static checks must fail if required handoff documents or markers are missing.
- Static checks must fail if obvious plaintext secret markers appear in handoff
  artifacts.

## Required Tests

- `scripts/check-provider-integration-handoff.mjs` validates required handoff
  docs, markers, provider names, status names and forbidden secret markers.
- `npm run check` includes the handoff check.
- The handoff check uses no network, no providers, no credentials and no real
  user, clinical or payment data.

## Non-Goals

- This acceptance spec does not approve production launch.
- This acceptance spec does not validate real provider accounts.
- This acceptance spec does not validate payment settlement.
- This acceptance spec does not validate WhatsApp deliverability.
- This acceptance spec does not validate clinical correctness.
- This acceptance spec does not replace legal, DPO or veterinarian review.
