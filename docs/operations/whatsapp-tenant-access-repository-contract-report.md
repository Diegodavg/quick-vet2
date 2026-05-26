# WhatsApp Tenant Access Repository Contract Report

Date: 2026-05-26

## Summary

This milestone adds a provider-free read-only contract for the future repository method that will resolve WhatsApp tenant access context.

The contract defines the shape of a safe repository read before any database implementation exists. It does not call Prisma, PostgreSQL, Redis, Mercado Pago, Meta, OpenAI, RAG, storage or any external provider.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Repository contract | architect | Defined `whatsapp_tenant_access_repository_contract_v1`. |
| Privacy boundary | security-reviewer | Blocked raw provider payload, raw clinical text, unsafe lookup values and secrets. |
| Tenant access | whatsapp-specialist | Defined read-only method `resolveAccessContext`. |
| Billing/profile handoff | billing-specialist | Output contract allows only DTO-safe billing/profile snapshots. |
| Test validation | tester | Added executable coverage for valid plan and all blockers. |

## Contract Behavior

The future repository method must:

- accept only a server-side lookup reference;
- require correlation id;
- require idempotency key hash;
- remain read-only;
- return only DTO-safe contact candidates and billing/profile snapshots;
- never return raw phone, raw message, provider payload, payment data or secrets.

The contract blocks:

- missing lookup;
- missing correlation id;
- missing idempotency hash;
- unsafe lookup values such as URLs, bearer-like tokens or key material;
- raw provider payload or raw clinical text;
- mutation requests;
- external runtime/provider requests.

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 638 tests.
- Next production build passed.

## Remaining Risks

- Database schema and Prisma repository are not implemented yet.
- Real contact lookup still needs encrypted or tightly controlled server-side lookup strategy.
- Idempotent trial usage persistence is still pending.
- Production salt/secret rotation remains required before real customer data.

## Next Recommended Thread

Implement provider-free trial usage persistence contract:

1. define idempotent usage event input/output shape;
2. block assistant replies, billing notices and emergency-only safety messages from counting;
3. require tenant scope and correlation id;
4. keep raw clinical content and provider payload out of usage/audit metadata.
