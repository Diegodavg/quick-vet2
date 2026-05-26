# WhatsApp Trial Usage Contract Report

Date: 2026-05-26

## Summary

This milestone adds a provider-free contract for planning WhatsApp trial usage events before any database persistence is implemented.

The contract decides whether a WhatsApp interaction should consume the 30-message trial allowance, which persistence instruction a future repository must follow, and which audit-safe metadata can be logged. It does not call Prisma, PostgreSQL, Redis, Mercado Pago, Meta, OpenAI, RAG, storage or any external provider.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Trial usage policy | architect | Defined `whatsapp_trial_usage_contract_v1`. |
| Commercial/billing | billing-specialist | Counted only approved user-initiated clinical or operational interactions. |
| WhatsApp delivery | whatsapp-specialist | Ignored duplicate provider deliveries before counter updates. |
| Privacy boundary | security-reviewer | Blocked raw provider payload and raw clinical text before usage planning. |
| Clinical safety | clinical-safety-reviewer | Kept emergency-only referral messages outside trial consumption. |
| Test validation | tester | Added executable coverage for counted usage, free usage, duplicates and blockers. |

## Contract Behavior

The contract counts:

- inbound user text;
- inbound user audio;
- inbound user image;
- inbound user PDF or file;
- user-initiated assistant actions;
- only when contact, billing and clinical access gates already allow trial usage.

The contract does not count:

- assistant replies;
- billing notices;
- provider status updates;
- duplicate provider deliveries;
- unsupported or blocked notices;
- emergency-only safety referrals.

Counted usage requires:

- server-resolved organization scope;
- server-resolved trial account;
- server-resolved actor user;
- idempotency key hash;
- safe provider message hash when available;
- no raw clinical content;
- no raw provider payload.

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit -- --test-name-pattern="WhatsApp trial usage contract"`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 643 tests.
- Next production build passed.

## Remaining Risks

- Real usage persistence is still not implemented.
- Atomic counter update and idempotency must be enforced in the future repository layer.
- Trial usage is not yet tied to a production database account.
- Production salt/secret rotation remains required before broad real customer data.
- Mercado Pago subscription state still needs real provider integration before open sale.

## Next Recommended Thread

Implement the provider-free trial usage repository contract:

1. define an idempotent write method for counted usage events;
2. require the trial usage contract decision before any write;
3. require atomic counter and event persistence in the future implementation;
4. keep raw clinical content, raw provider payload, payment data and secrets out of the usage record.
