# WhatsApp Access Packet Report

Date: 2026-05-26

## Summary

This milestone adds a provider-free WhatsApp access packet that composes:

- contact resolution;
- commercial gate;
- billing/trial/subscription decision;
- clinical access policy;
- emergency override;
- trial usage instruction.

It still does not connect a database, Mercado Pago, OpenAI, RAG, vector database, file processing or medication tools.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| Access composition | architect | Defined one packet for contact, billing, profile and clinical safety decisions. |
| Commercial/billing | billing-specialist | Mapped billing reasons to clinical billing gate states. |
| Clinical boundary | clinical-safety-reviewer | Emergency referral blocks full AI and trial consumption. |
| WhatsApp | whatsapp-specialist | Kept live webhook compatible with pilot allow-list while preparing tenant records. |
| Test validation | tester | Added coverage for active subscription, RAG, attendant downgrade, expired trial, emergency and tutor block. |

## Current Behavior

The packet can decide:

- `allowed_professional_ai` for verified veterinarian + active billing + approved capability;
- `allowed_limited_ai` for approved attendant/student lanes after downgrade;
- `blocked_until_subscription` for expired trial or inactive subscription;
- `emergency_referral_only` for safety-first cases without usage counting;
- `blocked_until_contact_resolution` for tutor-direct or unresolved contacts.

The safe summary includes only enum states, booleans and capability labels.
It does not log raw phone, raw clinical content or provider payload.

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 633 tests.
- Next production build passed.

## Remaining Risks

- The packet is not wired to persistence yet.
- Real tenant/user/contact lookup still needs repository contracts and database implementation.
- Trial counting still needs idempotent persisted usage events.
- Real RAG/OpenAI execution must remain blocked until source, safety and cost gates are approved.
- Broad sale still requires credential rotation, legal/LGPD/clinical approval and billing provider setup.

## Next Recommended Thread

Create the provider-free repository method contract for WhatsApp tenant access:

1. define a read-only method shape for resolving sender, billing snapshot and profile;
2. require tenant scope, correlation id and idempotency key;
3. return only DTO-safe fields to the access packet;
4. block raw phone, raw message, provider payload, payment data and secrets.
