# WhatsApp Trial Usage Repository Contract Report

Date: 2026-05-26

## Summary

This milestone adds the provider-free repository contract for future WhatsApp trial usage persistence.

The contract does not write to a database yet. It defines the safe boundary that a future Prisma/PostgreSQL repository must satisfy before it can append a counted usage event and update the trial counter.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Persistence contract | architect | Defined `whatsapp_trial_usage_repository_contract_v1`. |
| Billing/trial | billing-specialist | Required counted trial usage decisions before persistence planning. |
| WhatsApp delivery | whatsapp-specialist | Preserved idempotency and provider retry correlation through hashes only. |
| Privacy boundary | security-reviewer | Blocked raw payload, clinical text, contact data, payment data and credentials. |
| Clinical safety | clinical-safety-reviewer | Kept assistant replies, duplicates and non-counted safety messages outside counter updates. |
| Test validation | tester | Added coverage for ready, skipped, blocked and must-ask states. |

## Contract Behavior

The contract can plan a future append only when:

- the usage decision is `ready_counted_usage`;
- the interaction is counted with quantity `1`;
- repository interface is declared;
- organization, trial account and actor user are server-resolved;
- correlation id is present;
- idempotency key hash is present;
- provider message hash is present when required;
- event is append-only;
- metadata is redacted;
- event append and trial counter update are declared atomic.

The contract skips persistence for:

- assistant replies;
- non-counted operational/system interactions;
- duplicate WhatsApp deliveries.

The contract blocks:

- missing repository interface;
- missing tenant scope;
- missing correlation id;
- missing idempotency hash;
- missing required provider message hash;
- missing append-only semantics;
- missing redacted metadata;
- missing atomic counter update contract;
- raw provider payload, clinical text, contacts or payment data;
- provider-backed/database/Prisma/external runtime execution in this provider-free layer.

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit -- --test-name-pattern="WhatsApp trial usage repository contract"`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 650 tests.
- Next production build passed.

## Remaining Risks

- Real database persistence is still not implemented.
- Future implementation must enforce the idempotency key in a durable unique constraint.
- Future implementation must update the usage event and trial counter in one transaction.
- Production salt/secret rotation remains required before broad real customer data.
- Mercado Pago subscription state still needs real provider integration before open sale.

## Next Recommended Thread

Create the runtime bridge from the live WhatsApp webhook to these provider-free contracts:

1. keep current controlled pilot behavior working;
2. add a dry-run tenant/trial access path that produces safe summaries only;
3. avoid database writes until the repository implementation exists;
4. surface readiness blockers in the admin/commercial status screens.
