# WhatsApp Runtime Access Bridge Report

Date: 2026-05-26

## Summary

This milestone adds a provider-free WhatsApp runtime access bridge.

The bridge composes safe summaries from:

- official WhatsApp runtime configuration;
- tenant access repository read contract;
- WhatsApp access packet;
- trial usage decision;
- trial usage repository contract.

It exposes whether the controlled pilot path is ready, whether tenant/trial dry-run is ready, and whether broad real-customer readiness is still blocked.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Runtime bridge | architect | Defined `whatsapp_runtime_access_bridge_v1`. |
| WhatsApp status | whatsapp-specialist | Added safe `accessBridge` summary to official status endpoints. |
| Trial/billing | billing-specialist | Kept counted, non-counted and send-disabled states explicit. |
| Privacy boundary | security-reviewer | Ensured output contains only safe summaries and no raw contact, payload, clinical or payment data. |
| Clinical safety | clinical-safety-reviewer | Kept `realCustomerReady` false until full safety, auth, billing and persistence gates exist. |
| Test validation | tester | Added runtime bridge coverage and extended Netlify WhatsApp status tests. |

## Runtime Meaning

The bridge can report:

- `dry_run_ready_counted`: provider config and provider-free tenant/trial contracts are aligned for a counted usage path;
- `dry_run_ready_non_counted`: provider config and contracts are aligned but the interaction should not consume trial allowance;
- `dry_run_ready_send_disabled`: tenant/trial dry-run is ready, but real outbound WhatsApp sending is disabled;
- `blocked_provider_config`: official WhatsApp runtime config is incomplete;
- `blocked_tenant_access_repository`: tenant lookup contract is not ready;
- `blocked_access_packet`: contact, billing, profile or clinical access gate blocks the path;
- `blocked_trial_usage_contract`: trial usage decision is unsafe or incomplete;
- `blocked_trial_usage_repository`: future persistence contract is unsafe or incomplete;
- `blocked_user_approval_required`: the path requires cost, real data, production or credential approval.

The bridge always keeps:

- `realCustomerReady: false`;
- raw contact logging disabled;
- raw clinical content logging disabled;
- raw provider payload logging disabled;
- raw payment logging disabled.

## Status Endpoint Update

The safe bridge summary is now included in:

- `netlify/functions/whatsapp-official-status.ts`;
- `src/app/api/whatsapp/official/status/route.ts`.

This lets the app show the difference between:

- controlled pilot readiness;
- provider configuration readiness;
- tenant/trial dry-run readiness;
- broad sale blockers.

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit -- --test-name-pattern="WhatsApp runtime access bridge"`
- `npm run test:unit -- --test-name-pattern="Netlify WhatsApp official status"`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 656 tests.
- Next production build passed.

## Remaining Risks

- The bridge does not persist tenant, user, trial, usage or billing state.
- Real customer sale still needs real auth, database persistence, Mercado Pago recurrence, audit persistence, legal/LGPD and clinical approval.
- Production secret rotation remains required before broad customer onboarding.
- The live webhook still uses the controlled pilot path, not self-service subscription enforcement.

## Next Recommended Thread

Create an admin/commercial readiness projection that consumes the bridge status:

1. show controlled pilot readiness;
2. show broad-sale blockers;
3. show trial persistence and billing blockers separately;
4. keep all output safe for non-technical review.
