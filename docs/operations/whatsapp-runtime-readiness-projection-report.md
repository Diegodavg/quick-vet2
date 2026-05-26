# WhatsApp Runtime Readiness Projection Report

Date: 2026-05-26

## Summary

This milestone adds a non-technical readiness projection for the WhatsApp runtime bridge.

It translates the provider-free bridge into visible states for the app:

- controlled pilot readiness;
- tenant/trial dry-run readiness;
- broad public sale blocked;
- remaining blockers for persistence, billing, auth and approvals.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Readiness projection | architect | Defined `whatsapp_runtime_readiness_projection_v1`. |
| Product/admin UI | builder | Added `WhatsAppRuntimeReadinessPanel` to `/whatsapp` and `/admin`. |
| WhatsApp | whatsapp-specialist | Panel consumes official runtime readiness without exposing secrets. |
| Commercial/billing | billing-specialist | Public sale remains explicitly blocked until real persistence and billing exist. |
| Privacy boundary | security-reviewer | Projection keeps raw contact, clinical content, provider payload and payment logging false. |
| Test validation | tester | Added projection tests and verified HTML output locally. |

## Visible Product Meaning

The panel now tells a non-technical reviewer:

- whether the controlled WhatsApp pilot is ready;
- whether tenant/trial contracts are ready in dry-run;
- whether public sale is still blocked;
- why public sale is blocked.

The panel does not expose:

- WhatsApp tokens;
- phone numbers;
- clinical messages;
- provider payloads;
- payment data.

## Files Updated

- `src/modules/whatsapp/runtime-readiness-projection.ts`
- `src/app/components/WhatsAppRuntimeReadinessPanel.tsx`
- `src/app/whatsapp/page.tsx`
- `src/app/admin/page.tsx`
- `tests/unit/whatsapp-runtime-readiness-projection.test.ts`

## Validation

Commands/checks executed:

- `npm run typecheck`
- `npm run test:unit -- --test-name-pattern="WhatsApp runtime readiness projection"`
- `npm run build`
- Local server check: `http://localhost:3000/whatsapp`

Result:

- TypeScript passed.
- Unit suite passed: 659 tests.
- Next production build passed.
- Local HTML response contained the new readiness panel and sale-blocked indicators.

## Browser Note

The Codex in-app browser blocked direct localhost navigation with `ERR_BLOCKED_BY_CLIENT`, so visual browser inspection could not be completed through that surface. The local server and page HTML were verified successfully.

## Remaining Risks

- Panel is a readiness/projection surface, not real persistence.
- Public sale remains blocked until real auth, database persistence, Mercado Pago recurrence, audit persistence, legal/LGPD and clinical approvals are complete.
- Production secret rotation remains required before broad customer onboarding.

## Next Recommended Thread

Continue with the first real persistence slice:

1. choose local Postgres/Supabase path for development;
2. add Prisma model or repository adapter for tenant/contact/trial usage;
3. keep provider-free tests while adding integration tests;
4. ask before any hosted database cost or production credentials.
