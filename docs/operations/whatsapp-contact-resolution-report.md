# WhatsApp Contact Resolution Report

Date: 2026-05-26

## Summary

This milestone adds a provider-free WhatsApp contact resolution contract.
It prepares the path from "message arrived from a phone" to "this sender belongs to an authorized organization/user/profile" without adding database, CRMV provider, Mercado Pago or OpenAI calls.

The contract is intentionally fail-closed: if the sender is unknown, ambiguous, inactive, tutor-direct or unsupported, the system does not open clinical AI.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Contact resolution | whatsapp-specialist | Added `whatsapp_contact_resolution_v1`. |
| Tenant boundary | security-reviewer | Ambiguous tenant/user matches fail closed to avoid cross-tenant leakage. |
| Profile boundary | clinical-safety-reviewer | Tutor-direct contacts stay blocked; pending profiles stay limited. |
| Commercial gate integration | billing-specialist | Commercial gate can use resolved contacts instead of pilot allow-list when persistence exists. |
| Test validation | tester | Added executable coverage for authorized, pending, tutor, inactive and ambiguous contacts. |

## Current Behavior

The resolver can:

- normalize a WhatsApp sender for matching without returning the raw phone;
- resolve active organization and active membership;
- project membership role and clinical profile into the future clinical access gate;
- block tutor-direct usage;
- block inactive organizations or memberships;
- fail closed when the same phone maps to multiple tenants or users;
- keep safe summaries limited to counts, booleans and enum states.

The live Netlify webhook still uses the pilot allow-list until a real repository/database is connected.
The new commercial gate already accepts a resolved contact decision, so the switch from allow-list to tenant records is now designed.

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 627 tests.
- Next production build passed.

## Remaining Risks

- No persistent contact repository exists yet.
- No real auth/session/user onboarding record is queried by the webhook yet.
- No CRMV/RA/provider validation is connected yet.
- Contact records in tests are synthetic and do not represent real client data.
- Broad sale still requires credential rotation, real billing persistence, legal/LGPD/clinical approval and first-client operational review.

## Next Recommended Thread

Implement provider-free tenant billing snapshot composition:

1. combine contact resolution, profile state and billing/trial state into one WhatsApp access packet;
2. define the future repository method contract;
3. keep raw phone, message text, provider payload and payment data out of logs;
4. add tests for active trial, expired trial, active subscription and past-due subscription.
